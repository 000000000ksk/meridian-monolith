package com.meridian.monolith

import android.content.ComponentName
import android.content.Context
import android.graphics.Bitmap
import android.media.MediaMetadata
import android.media.session.MediaController
import android.media.session.MediaSession
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState
import android.service.notification.NotificationListenerService

data class TrackSnapshot(
    val title: String,
    val artist: String,
    val packageName: String,
    val isPlaying: Boolean,
    val artBitmap: Bitmap?,
    val artUri: String?
)

object MediaBridgeBus {
    @Volatile
    var latest: TrackSnapshot? = null

    @Volatile
    var activeController: MediaController? = null

    @Volatile
    var onTrackUpdate: ((TrackSnapshot) -> Unit)? = null

    private val musicPackages = listOf(
        "spotify",
        "youtube.music",
        "apple.android.music",
        "soundcloud",
        "amazon.mp3",
        "tidal",
        "deezer",
        "line.music",
        "awa",
        "bandcamp",
        "poweramp",
        "musicolet",
        "blackplayer",
        "neutron",
        "foobar2000"
    )

    fun isDedicatedMusicApp(pkg: String?): Boolean {
        if (pkg.isNullOrBlank()) return false
        val lower = pkg.lowercase()
        return musicPackages.any { lower.contains(it) }
    }

    fun scoreController(ctrl: MediaController, stickyToken: MediaSession.Token?): Int {
        var score = 0
        val st = ctrl.playbackState?.state
        val isPlaying = st == PlaybackState.STATE_PLAYING || st == PlaybackState.STATE_BUFFERING
        if (isPlaying) score += 1000
        if (isDedicatedMusicApp(ctrl.packageName)) score += 200
        val meta = ctrl.metadata
        val title = meta?.getString(MediaMetadata.METADATA_KEY_TITLE)
            ?: meta?.getString(MediaMetadata.METADATA_KEY_DISPLAY_TITLE)
            ?: ""
        if (title.isNotBlank()) score += 50
        val hasArt = meta?.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART) != null ||
            meta?.getBitmap(MediaMetadata.METADATA_KEY_ART) != null ||
            !meta?.getString(MediaMetadata.METADATA_KEY_ALBUM_ART_URI).isNullOrBlank() ||
            !meta?.getString(MediaMetadata.METADATA_KEY_ART_URI).isNullOrBlank()
        if (hasArt) score += 30
        if (stickyToken != null && ctrl.sessionToken == stickyToken) score += 25
        return score
    }

    fun pickBestController(
        controllers: List<MediaController>,
        stickyToken: MediaSession.Token? = activeController?.sessionToken
    ): MediaController? {
        if (controllers.isEmpty()) return null
        return controllers.maxByOrNull { scoreController(it, stickyToken) }
    }

    fun snapshotFrom(controller: MediaController): TrackSnapshot? {
        val meta = controller.metadata
        val title = meta?.getString(MediaMetadata.METADATA_KEY_TITLE)
            ?: meta?.getString(MediaMetadata.METADATA_KEY_DISPLAY_TITLE)
            ?: ""
        val artist = meta?.getString(MediaMetadata.METADATA_KEY_ARTIST)
            ?: meta?.getString(MediaMetadata.METADATA_KEY_ALBUM_ARTIST)
            ?: ""
        val bmp = meta?.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART)
            ?: meta?.getBitmap(MediaMetadata.METADATA_KEY_ART)
            ?: meta?.getBitmap(MediaMetadata.METADATA_KEY_DISPLAY_ICON)
        val uri = meta?.getString(MediaMetadata.METADATA_KEY_ALBUM_ART_URI)
            ?: meta?.getString(MediaMetadata.METADATA_KEY_ART_URI)
            ?: meta?.getString(MediaMetadata.METADATA_KEY_DISPLAY_ICON_URI)
        val st = controller.playbackState?.state
        val playing = st == PlaybackState.STATE_PLAYING || st == PlaybackState.STATE_BUFFERING

        // Ignore transient empty metadata frames during track transitions
        if (title.isBlank() && bmp == null && uri.isNullOrBlank()) return null

        return TrackSnapshot(
            title = title,
            artist = artist,
            packageName = controller.packageName ?: "",
            isPlaying = playing,
            artBitmap = bmp,
            artUri = uri
        )
    }

    fun publish(snapshot: TrackSnapshot) {
        latest = snapshot
        onTrackUpdate?.invoke(snapshot)
    }

    fun togglePlayPause(): Boolean {
        val ctrl = activeController ?: return false
        val st = ctrl.playbackState?.state
        return try {
            if (st == PlaybackState.STATE_PLAYING || st == PlaybackState.STATE_BUFFERING) {
                ctrl.transportControls.pause()
            } else {
                ctrl.transportControls.play()
            }
            true
        } catch (_: Throwable) {
            false
        }
    }

    fun skipNext(): Boolean {
        val ctrl = activeController ?: return false
        return try {
            ctrl.transportControls.skipToNext()
            true
        } catch (_: Throwable) {
            false
        }
    }

    fun skipPrevious(): Boolean {
        val ctrl = activeController ?: return false
        return try {
            ctrl.transportControls.skipToPrevious()
            true
        } catch (_: Throwable) {
            false
        }
    }
}

class MeridianNotificationListener : NotificationListenerService() {

    private var sessionManager: MediaSessionManager? = null
    private val tracked = LinkedHashMap<MediaSession.Token, Pair<MediaController, MediaController.Callback>>()

    private val sessionsChangedListener =
        MediaSessionManager.OnActiveSessionsChangedListener { controllers ->
            syncControllers(controllers ?: emptyList())
        }

    override fun onListenerConnected() {
        super.onListenerConnected()
        attachSessionManager()
    }

    override fun onDestroy() {
        clearTrackedControllers()
        try {
            sessionManager?.removeOnActiveSessionsChangedListener(sessionsChangedListener)
        } catch (_: Throwable) {
        }
        super.onDestroy()
    }

    private fun attachSessionManager() {
        val mgr = getSystemService(Context.MEDIA_SESSION_SERVICE) as? MediaSessionManager ?: return
        sessionManager = mgr
        val comp = ComponentName(this, MeridianNotificationListener::class.java)
        try {
            mgr.addOnActiveSessionsChangedListener(sessionsChangedListener, comp)
            syncControllers(mgr.getActiveSessions(comp))
        } catch (_: SecurityException) {
            // Notification access not yet granted
        }
    }

    @Synchronized
    private fun syncControllers(controllers: List<MediaController>) {
        val incomingTokens = controllers.map { it.sessionToken }.toSet()

        val removed = tracked.keys.filter { it !in incomingTokens }
        for (tok in removed) {
            val entry = tracked.remove(tok)
            if (entry != null) {
                try {
                    entry.first.unregisterCallback(entry.second)
                } catch (_: Throwable) {
                }
            }
        }

        for (ctrl in controllers) {
            val tok = ctrl.sessionToken
            if (tok !in tracked) {
                val cb = object : MediaController.Callback() {
                    override fun onMetadataChanged(metadata: MediaMetadata?) {
                        evaluateAndPublishBest()
                    }

                    override fun onPlaybackStateChanged(state: PlaybackState?) {
                        evaluateAndPublishBest()
                    }
                }
                try {
                    ctrl.registerCallback(cb)
                    tracked[tok] = Pair(ctrl, cb)
                } catch (_: Throwable) {
                }
            }
        }

        evaluateAndPublishBest()
    }

    @Synchronized
    private fun clearTrackedControllers() {
        for ((_, pair) in tracked) {
            try {
                pair.first.unregisterCallback(pair.second)
            } catch (_: Throwable) {
            }
        }
        tracked.clear()
        MediaBridgeBus.activeController = null
    }

    @Synchronized
    private fun evaluateAndPublishBest() {
        val activeList = tracked.values.map { it.first }
        if (activeList.isEmpty()) {
            MediaBridgeBus.activeController = null
            return
        }
        val best = MediaBridgeBus.pickBestController(activeList) ?: return
        MediaBridgeBus.activeController = best
        val snap = MediaBridgeBus.snapshotFrom(best) ?: return
        MediaBridgeBus.publish(snap)
    }
}
