package com.meridian.monolith

import android.Manifest
import android.annotation.SuppressLint
import android.app.AlertDialog
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.session.MediaSessionManager
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.util.Base64
import android.view.View
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.net.URL
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private var visualizerBridge: AudioVisualizerBridge? = null
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var pageReady = false
    private var lastTrackKey = ""
    private var promptedNotificationOnce = false
    private val ioExecutor = Executors.newSingleThreadExecutor()
    private val fftEvalInFlight = AtomicBoolean(false)

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val cb = filePathCallback
        filePathCallback = null
        if (cb == null) return@registerForActivityResult
        val uris = WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data)
        cb.onReceiveValue(uris)
    }

    private val audioPermLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) startAudioVisualizer()
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        WindowCompat.setDecorFitsSystemWindows(window, false)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        hideSystemBars()

        webView = WebView(this).apply {
            setBackgroundColor(0xFF030304.toInt())
            overScrollMode = View.OVER_SCROLL_NEVER
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                mediaPlaybackRequiresUserGesture = false
                allowFileAccess = true
                allowContentAccess = true
                setSupportZoom(false)
                builtInZoomControls = false
                displayZoomControls = false
                cacheMode = WebSettings.LOAD_DEFAULT
            }
            addJavascriptInterface(MeridianAndroidBridge(), "MeridianAndroid")
            webViewClient = object : WebViewClient() {
                override fun onPageFinished(view: WebView?, url: String?) {
                    pageReady = true
                    syncCurrentMediaState()
                }
            }
            webChromeClient = object : WebChromeClient() {
                override fun onShowFileChooser(
                    view: WebView?,
                    callback: ValueCallback<Array<Uri>>?,
                    params: FileChooserParams?
                ): Boolean {
                    filePathCallback?.onReceiveValue(null)
                    filePathCallback = callback
                    return try {
                        val intent = params?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = "*/*"
                        }
                        fileChooserLauncher.launch(intent)
                        true
                    } catch (_: Throwable) {
                        filePathCallback = null
                        false
                    }
                }

                override fun onPermissionRequest(request: PermissionRequest?) {
                    request?.grant(request.resources)
                }
            }
        }

        setContentView(webView)
        webView.loadUrl("file:///android_asset/index.html")

        MediaBridgeBus.onTrackUpdate = { snapshot ->
            runOnUiThread { pushTrackToWeb(snapshot) }
        }
    }

    override fun onResume() {
        super.onResume()
        hideSystemBars()
        ensurePermissionsAndSync()
    }

    override fun onPause() {
        visualizerBridge?.stop()
        fftEvalInFlight.set(false)
        super.onPause()
    }

    override fun onDestroy() {
        MediaBridgeBus.onTrackUpdate = null
        visualizerBridge?.stop()
        ioExecutor.shutdownNow()
        webView.destroy()
        super.onDestroy()
    }

    private fun hideSystemBars() {
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.systemBarsBehavior =
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        controller.hide(WindowInsetsCompat.Type.statusBars() or WindowInsetsCompat.Type.navigationBars())
    }

    private fun isNotificationAccessEnabled(): Boolean {
        val enabled = Settings.Secure.getString(contentResolver, "enabled_notification_listeners") ?: return false
        return enabled.contains(packageName)
    }

    private fun ensurePermissionsAndSync() {
        val hasAudio = ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) ==
            PackageManager.PERMISSION_GRANTED
        if (hasAudio) {
            startAudioVisualizer()
        } else {
            audioPermLauncher.launch(Manifest.permission.RECORD_AUDIO)
        }

        if (isNotificationAccessEnabled()) {
            pollActiveSessionNow()
        } else if (!promptedNotificationOnce) {
            promptedNotificationOnce = true
            AlertDialog.Builder(this)
                .setTitle("メディア連携の許可")
                .setMessage("Spotify や YouTube Music のジャケット・曲名を自動同期するため、「通知へのアクセス」で MERIDIAN MONOLITH を許可してください。")
                .setPositiveButton("設定を開く") { _, _ ->
                    startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
                }
                .setNegativeButton("あとで", null)
                .show()
        }
    }

    private fun startAudioVisualizer() {
        if (visualizerBridge == null) {
            visualizerBridge = AudioVisualizerBridge { bass, mid, treble, onset, pitch, vocal, sustain, tonality, attackSlope, reverbTail, pluck, kickHit, snareHit ->
                if (!pageReady) return@AudioVisualizerBridge
                // Drop stale frames if WebView JS thread is still busy -> zero multi-second queue buildup
                if (!fftEvalInFlight.compareAndSet(false, true)) return@AudioVisualizerBridge
                val js = "window.MERIDIAN_NATIVE_BRIDGE && window.MERIDIAN_NATIVE_BRIDGE.setFft(" +
                    "%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f)".format(
                        bass, mid, treble, onset, pitch, vocal, sustain, tonality, attackSlope, reverbTail, pluck, kickHit, snareHit
                    )
                runOnUiThread {
                    if (!isFinishing && !isDestroyed) {
                        webView.evaluateJavascript(js) { fftEvalInFlight.set(false) }
                    } else {
                        fftEvalInFlight.set(false)
                    }
                }
            }
        }
        visualizerBridge?.start()
    }

    private fun pollActiveSessionNow() {
        val mgr = getSystemService(Context.MEDIA_SESSION_SERVICE) as? MediaSessionManager ?: return
        val comp = ComponentName(this, MeridianNotificationListener::class.java)
        try {
            val sessions = mgr.getActiveSessions(comp)
            val best = MediaBridgeBus.pickBestController(sessions) ?: return
            MediaBridgeBus.activeController = best
            val snap = MediaBridgeBus.snapshotFrom(best) ?: return
            MediaBridgeBus.publish(snap)
        } catch (_: Throwable) {
        }
    }

    private fun syncCurrentMediaState() {
        MediaBridgeBus.latest?.let { pushTrackToWeb(it) }
    }

    private fun pushTrackToWeb(snapshot: TrackSnapshot) {
        if (!pageReady) return
        val appLabel = when {
            snapshot.packageName.contains("spotify", true) -> "Spotify"
            snapshot.packageName.contains("youtube.music", true) -> "YouTube Music"
            snapshot.packageName.contains("apple.android.music", true) -> "Apple Music"
            else -> "Media"
        }

        val metaJson = JSONObject().apply {
            put("title", snapshot.title)
            put("artist", snapshot.artist)
        }.toString()

        webView.evaluateJavascript(
            "window.MERIDIAN_NATIVE_BRIDGE && (" +
                "window.MERIDIAN_NATIVE_BRIDGE.setNativeConnected(true, ${JSONObject.quote(appLabel)})," +
                "window.MERIDIAN_NATIVE_BRIDGE.setTrackMeta($metaJson)," +
                "window.MERIDIAN_NATIVE_BRIDGE.setPlaybackState(${snapshot.isPlaying}))",
            null
        )

        val trackKey = "${snapshot.title}|${snapshot.artist}|${snapshot.artUri ?: ""}|${snapshot.artBitmap != null}"
        if (trackKey == lastTrackKey) return
        lastTrackKey = trackKey

        if (snapshot.artBitmap != null) {
            encodeAndSendBitmap(snapshot.artBitmap, snapshot.artist.ifBlank { snapshot.title })
        } else if (!snapshot.artUri.isNullOrBlank()) {
            loadArtworkUriAsync(snapshot.artUri, snapshot.artist.ifBlank { snapshot.title })
        }
    }

    private fun encodeAndSendBitmap(bitmap: Bitmap, label: String) {
        ioExecutor.execute {
            try {
                val maxDim = 1024
                val scale = minOf(1f, maxDim.toFloat() / maxOf(bitmap.width, bitmap.height).coerceAtLeast(1))
                val scaled = if (scale < 1f) {
                    Bitmap.createScaledBitmap(
                        bitmap,
                        (bitmap.width * scale).toInt().coerceAtLeast(16),
                        (bitmap.height * scale).toInt().coerceAtLeast(16),
                        true
                    )
                } else bitmap
                val baos = ByteArrayOutputStream()
                scaled.compress(Bitmap.CompressFormat.JPEG, 92, baos)
                val b64 = Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP)
                val dataUrl = "data:image/jpeg;base64,$b64"
                val js = "window.MERIDIAN_NATIVE_BRIDGE && window.MERIDIAN_NATIVE_BRIDGE.setArtworkDataUrl(" +
                    "${JSONObject.quote(dataUrl)}, ${JSONObject.quote(label)})"
                runOnUiThread {
                    if (!isFinishing && !isDestroyed) webView.evaluateJavascript(js, null)
                }
            } catch (_: Throwable) {
            }
        }
    }

    private fun loadArtworkUriAsync(uriStr: String, label: String) {
        ioExecutor.execute {
            try {
                val bmp = if (uriStr.startsWith("http://") || uriStr.startsWith("https://")) {
                    URL(uriStr).openStream().use { BitmapFactory.decodeStream(it) }
                } else {
                    contentResolver.openInputStream(Uri.parse(uriStr))?.use { BitmapFactory.decodeStream(it) }
                }
                if (bmp != null) encodeAndSendBitmap(bmp, label)
            } catch (_: Throwable) {
            }
        }
    }

    inner class MeridianAndroidBridge {
        @JavascriptInterface
        fun togglePlayPause() {
            runOnUiThread { MediaBridgeBus.togglePlayPause() }
        }

        @JavascriptInterface
        fun skipNext() {
            runOnUiThread { MediaBridgeBus.skipNext() }
        }

        @JavascriptInterface
        fun skipPrevious() {
            runOnUiThread { MediaBridgeBus.skipPrevious() }
        }

        @JavascriptInterface
        fun openPermissions() {
            runOnUiThread {
                startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
            }
        }

        @JavascriptInterface
        fun isNativeApp(): Boolean = true
    }
}
