package com.meridian.monolith

import android.content.ComponentName
import android.content.Context
import android.graphics.Bitmap
import android.media.MediaMetadata
import android.media.session.MediaController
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
}

class MeridianNotificationListener : NotificationListenerService() {

    private var sessionManager: MediaSessionManager? = null
    private var currentController: MediaController? = null

    private val controllerCallback = object : MediaController.Callback() {
        override fun onMetadataChanged(metadata: MediaMetadata?) {
            pushFromController(currentController)
        }

        override fun onPlaybackStateChanged(state: PlaybackState?) {
            pushFromController(currentController)
        }
    }

    private val sessionsChangedListener =
        MediaSessionManager.OnActiveSessionsChangedListener { controllers ->
            bindBestController(controllers ?: emptyList())
        }

    override fun onListenerConnected() {
        super.onListenerConnected()
        attachSessionManager()
    }

    override fun onDestroy() {
        detachCurrentController()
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
            bindBestController(mgr.getActiveSessions(comp))
        } catch (_: SecurityException) {
            // Notification access not yet granted
        }
    }

    private fun bindBestController(controllers: List<MediaController>) {
        if (controllers.isEmpty()) {
            detachCurrentController()
            return
        }
        val preferred = controllers.firstOrNull {
            it.playbackState?.state == PlaybackState.STATE_PLAYING
        } ?: controllers.first()

        if (currentController?.sessionToken == preferred.sessionToken) {
            pushFromController(currentController)
            return
        }

        detachCurrentController()
        currentController = preferred
        MediaBridgeBus.activeController = preferred
        try {
            preferred.registerCallback(controllerCallback)
        } catch (_: Throwable) {
        }
        pushFromController(preferred)
    }

    private fun detachCurrentController() {
        try {
            currentController?.unregisterCallback(controllerCallback)
        } catch (_: Throwable) {
        }
        currentController = null
        MediaBridgeBus.activeController = null
    }

    private fun pushFromController(controller: MediaController?) {
        controller ?: return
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
        val playing = controller.playbackState?.state == PlaybackState.STATE_PLAYING

        MediaBridgeBus.publish(
            TrackSnapshot(
                title = title,
                artist = artist,
                packageName = controller.packageName ?: "",
                isPlaying = playing,
                artBitmap = bmp,
                artUri = uri
            )
        )
    }
}
