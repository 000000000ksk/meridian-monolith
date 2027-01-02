package com.meridian.monolith

import android.Manifest
import android.annotation.SuppressLint
import android.app.AlertDialog
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.ActivityInfo
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.os.Build
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.AudioDeviceCallback
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.media.session.MediaSessionManager
import android.os.Handler
import android.os.Looper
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
import java.io.File
import java.net.HttpURLConnection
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
    private var audioDeviceCallback: AudioDeviceCallback? = null
    private var lastBluetoothRoute: Boolean? = null
    private val mainHandler = Handler(Looper.getMainLooper())
    private val mediaPollRunnable = object : Runnable {
        override fun run() {
            if (!isFinishing && !isDestroyed && pageReady && isNotificationAccessEnabled()) {
                pollActiveSessionNow()
            }
            mainHandler.postDelayed(this, 1600L)
        }
    }

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val cb = filePathCallback
        filePathCallback = null
        if (cb == null) return@registerForActivityResult
        var uris = WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data)
        // Phase 3.39: HyperOS / MIUI Photo Picker fallback when URI is returned via clipData or direct data
        if ((uris == null || uris.isEmpty()) && result.resultCode == RESULT_OK && result.data != null) {
            val d = result.data!!
            val single = d.data
            if (single != null) {
                uris = arrayOf(single)
            } else if (d.clipData != null && d.clipData!!.itemCount > 0) {
                val list = mutableListOf<Uri>()
                for (i in 0 until d.clipData!!.itemCount) {
                    d.clipData!!.getItemAt(i)?.uri?.let { list.add(it) }
                }
                if (list.isNotEmpty()) uris = list.toTypedArray()
            }
        }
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
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            window.attributes = window.attributes.apply {
                layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }
        }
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
                    pushAudioRouteToWeb(force = true)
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
                        val intent = (params?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = "*/*"
                        }).apply {
                            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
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

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        hideSystemBars()
        if (pageReady && !isFinishing && !isDestroyed) {
            webView.postDelayed({
                if (!isFinishing && !isDestroyed) {
                    webView.evaluateJavascript("typeof resizeCanvas === 'function' && resizeCanvas()", null)
                }
            }, 90)
        }
    }

    override fun onResume() {
        super.onResume()
        hideSystemBars()
        ensurePermissionsAndSync()
        registerAudioRouteMonitor()
        mainHandler.removeCallbacks(mediaPollRunnable)
        mainHandler.postDelayed(mediaPollRunnable, 1200L)
    }

    override fun onPause() {
        mainHandler.removeCallbacks(mediaPollRunnable)
        unregisterAudioRouteMonitor()
        visualizerBridge?.stop()
        fftEvalInFlight.set(false)
        super.onPause()
    }

    private fun schedulePostSkipPolls() {
        val delays = longArrayOf(300L, 900L, 1800L)
        for (d in delays) {
            mainHandler.postDelayed({
                if (!isFinishing && !isDestroyed && pageReady && isNotificationAccessEnabled()) {
                    pollActiveSessionNow()
                }
            }, d)
        }
    }

    private fun bitmapFingerprint(bmp: Bitmap?): String {
        if (bmp == null || bmp.isRecycled || bmp.width <= 0 || bmp.height <= 0) return "none"
        return try {
            val w = bmp.width
            val h = bmp.height
            val p1 = bmp.getPixel(w / 2, h / 2)
            val p2 = bmp.getPixel(w / 4, h / 4)
            val p3 = bmp.getPixel((w * 3) / 4, (h * 3) / 4)
            val p4 = bmp.getPixel(w / 4, (h * 3) / 4)
            val p5 = bmp.getPixel((w * 3) / 4, h / 4)
            "${w}x${h}:${p1 xor (p2 shl 1) xor (p3 ushr 1) xor p4 xor p5}"
        } catch (_: Throwable) {
            "${bmp.width}x${bmp.height}"
        }
    }

    private fun isBluetoothOutputActive(): Boolean {
        val am = getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return false
        val outs = am.getDevices(AudioManager.GET_DEVICES_OUTPUTS)
        for (d in outs) {
            val t = d.type
            if (t == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP ||
                t == AudioDeviceInfo.TYPE_BLUETOOTH_SCO ||
                t == 26 || // TYPE_BLE_HEADSET (API 31+)
                t == 27    // TYPE_BLE_SPEAKER (API 31+)
            ) {
                return true
            }
        }
        return false
    }

    private fun pushAudioRouteToWeb(force: Boolean = false) {
        if (!pageReady) return
        val bt = isBluetoothOutputActive()
        if (!force && lastBluetoothRoute == bt) return
        lastBluetoothRoute = bt
        val js = "window.MERIDIAN_NATIVE_BRIDGE && window.MERIDIAN_NATIVE_BRIDGE.setAudioOutputRoute($bt)"
        runOnUiThread {
            if (!isFinishing && !isDestroyed) webView.evaluateJavascript(js, null)
        }
    }

    private fun registerAudioRouteMonitor() {
        val am = getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return
        if (audioDeviceCallback == null) {
            audioDeviceCallback = object : AudioDeviceCallback() {
                override fun onAudioDevicesAdded(addedDevices: Array<out AudioDeviceInfo>?) {
                    pushAudioRouteToWeb()
                }
                override fun onAudioDevicesRemoved(removedDevices: Array<out AudioDeviceInfo>?) {
                    pushAudioRouteToWeb()
                }
            }
            am.registerAudioDeviceCallback(audioDeviceCallback, Handler(Looper.getMainLooper()))
        }
        pushAudioRouteToWeb(force = true)
    }

    private fun unregisterAudioRouteMonitor() {
        val cb = audioDeviceCallback ?: return
        val am = getSystemService(Context.AUDIO_SERVICE) as? AudioManager
        try { am?.unregisterAudioDeviceCallback(cb) } catch (_: Throwable) {}
        audioDeviceCallback = null
    }

    override fun onDestroy() {
        mainHandler.removeCallbacksAndMessages(null)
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
            visualizerBridge = AudioVisualizerBridge { bass, mid, treble, onset, pitch, vocal, sustain, tonality, attackSlope, reverbTail, pluck, kickHit, snareHit, lowBass, crest, zcr, rolloff, chromaFlux, harmonicTension ->
                if (!pageReady) return@AudioVisualizerBridge
                // Drop stale frames if WebView JS thread is still busy -> zero multi-second queue buildup
                if (!fftEvalInFlight.compareAndSet(false, true)) return@AudioVisualizerBridge
                val js = "window.MERIDIAN_NATIVE_BRIDGE && window.MERIDIAN_NATIVE_BRIDGE.setFft(" +
                    "%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f)".format(
                        bass, mid, treble, onset, pitch, vocal, sustain, tonality, attackSlope, reverbTail, pluck, kickHit, snareHit, lowBass, crest, zcr, rolloff, chromaFlux, harmonicTension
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

        val bmpSig = bitmapFingerprint(snapshot.artBitmap)
        val trackKey = "${snapshot.title}|${snapshot.artist}|${snapshot.artUri ?: ""}|$bmpSig"
        if (trackKey == lastTrackKey) return
        lastTrackKey = trackKey

        val label = snapshot.artist.ifBlank { snapshot.title }
        val localMaxDim = snapshot.artBitmap?.let { maxOf(it.width, it.height) } ?: 0
        if (snapshot.artBitmap != null) {
            encodeAndSendBitmap(snapshot.artBitmap, label)
        }
        // Phase 3.30: Direct-source artwork ONLY (zero external keyword search).
        // Prefer official MediaMetadata artUri directly from the active player session when higher-res or when bitmap is absent.
        if (!snapshot.artUri.isNullOrBlank()) {
            loadArtworkUriAsync(trackKey, snapshot.artUri, label, localMaxDim)
        }
    }

    private fun encodeAndSendBitmap(bitmap: Bitmap, label: String) {
        ioExecutor.execute {
            try {
                val maxDim = 2048
                val scale = minOf(1f, maxDim.toFloat() / maxOf(bitmap.width, bitmap.height).coerceAtLeast(1))
                val scaled = if (scale < 1f) {
                    Bitmap.createScaledBitmap(
                        bitmap,
                        (bitmap.width * scale).toInt().coerceAtLeast(16),
                        (bitmap.height * scale).toInt().coerceAtLeast(16),
                        true
                    )
                } else bitmap
                // Phase 3.30: Lossless PNG transfer to eliminate JPEG re-compression artifacts on direct covers
                // (with automatic JPEG 98 fallback only if raw PNG exceeds 2.2 MB IPC budget)
                val pngBaos = ByteArrayOutputStream()
                scaled.compress(Bitmap.CompressFormat.PNG, 100, pngBaos)
                val dataUrl = if (pngBaos.size() <= 2_200_000) {
                    val b64 = Base64.encodeToString(pngBaos.toByteArray(), Base64.NO_WRAP)
                    "data:image/png;base64,$b64"
                } else {
                    val jpgBaos = ByteArrayOutputStream()
                    scaled.compress(Bitmap.CompressFormat.JPEG, 98, jpgBaos)
                    val b64 = Base64.encodeToString(jpgBaos.toByteArray(), Base64.NO_WRAP)
                    "data:image/jpeg;base64,$b64"
                }
                val js = "window.MERIDIAN_NATIVE_BRIDGE && window.MERIDIAN_NATIVE_BRIDGE.setArtworkDataUrl(" +
                    "${JSONObject.quote(dataUrl)}, ${JSONObject.quote(label)})"
                runOnUiThread {
                    if (!isFinishing && !isDestroyed) webView.evaluateJavascript(js, null)
                }
            } catch (_: Throwable) {
            }
        }
    }

    private fun loadArtworkUriAsync(expectedKey: String, uriStr: String, label: String, currentMaxDim: Int) {
        ioExecutor.execute {
            try {
                val bmp = if (uriStr.startsWith("http://") || uriStr.startsWith("https://")) {
                    val conn = (URL(uriStr).openConnection() as HttpURLConnection).apply {
                        connectTimeout = 3500
                        readTimeout = 4000
                        requestMethod = "GET"
                    }
                    try {
                        conn.inputStream.use { BitmapFactory.decodeStream(it) }
                    } finally {
                        conn.disconnect()
                    }
                } else {
                    contentResolver.openInputStream(Uri.parse(uriStr))?.use { BitmapFactory.decodeStream(it) }
                }
                if (bmp != null && expectedKey == lastTrackKey) {
                    val uriMaxDim = maxOf(bmp.width, bmp.height)
                    if (currentMaxDim == 0 || uriMaxDim > currentMaxDim) {
                        encodeAndSendBitmap(bmp, label)
                    }
                }
            } catch (_: Throwable) {
            }
        }
    }

    inner class MeridianAndroidBridge {
        @JavascriptInterface
        fun togglePlayPause() {
            runOnUiThread {
                MediaBridgeBus.togglePlayPause()
                schedulePostSkipPolls()
            }
        }

        @JavascriptInterface
        fun skipNext() {
            runOnUiThread {
                MediaBridgeBus.skipNext()
                schedulePostSkipPolls()
            }
        }

        @JavascriptInterface
        fun skipPrevious() {
            runOnUiThread {
                MediaBridgeBus.skipPrevious()
                schedulePostSkipPolls()
            }
        }

        @JavascriptInterface
        fun openPermissions() {
            runOnUiThread {
                startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
            }
        }

        @JavascriptInterface
        fun setScreenOrientation(mode: String) {
            runOnUiThread {
                requestedOrientation = when (mode.lowercase()) {
                    "portrait" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT
                    "landscape" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                    else -> ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR
                }
            }
        }

        @JavascriptInterface
        fun saveLocalSpecimen(dataUrl: String, name: String) {
            ioExecutor.execute {
                try {
                    val comma = dataUrl.indexOf(',')
                    if (comma <= 0) return@execute
                    val header = dataUrl.substring(0, comma)
                    val b64 = dataUrl.substring(comma + 1)
                    val mime = Regex("data:([^;]+)").find(header)?.groupValues?.getOrNull(1) ?: "image/png"
                    val bytes = Base64.decode(b64, Base64.DEFAULT)
                    val tmpBin = File(filesDir, "monolith_specimen.bin.tmp")
                    val dstBin = File(filesDir, "monolith_specimen.bin")
                    tmpBin.writeBytes(bytes)
                    tmpBin.renameTo(dstBin)
                    val meta = JSONObject().apply {
                        put("name", name.ifBlank { "Specimen" })
                        put("mime", mime)
                    }.toString()
                    File(filesDir, "monolith_specimen_meta.json").writeText(meta, Charsets.UTF_8)
                } catch (_: Throwable) {
                }
            }
        }

        @JavascriptInterface
        fun loadLocalSpecimen(): String {
            return try {
                val binFile = File(filesDir, "monolith_specimen.bin")
                if (!binFile.exists() || binFile.length() <= 0L) return ""
                val metaFile = File(filesDir, "monolith_specimen_meta.json")
                var name = "Specimen"
                var mime = "image/png"
                if (metaFile.exists()) {
                    val j = JSONObject(metaFile.readText(Charsets.UTF_8))
                    name = j.optString("name", "Specimen")
                    mime = j.optString("mime", "image/png")
                }
                val b64 = Base64.encodeToString(binFile.readBytes(), Base64.NO_WRAP)
                JSONObject().apply {
                    put("name", name)
                    put("dataUrl", "data:$mime;base64,$b64")
                }.toString()
            } catch (_: Throwable) {
                ""
            }
        }

        @JavascriptInterface
        fun saveLocalPrefs(json: String) {
            ioExecutor.execute {
                try {
                    File(filesDir, "monolith_prefs.json").writeText(json, Charsets.UTF_8)
                } catch (_: Throwable) {
                }
            }
        }

        @JavascriptInterface
        fun loadLocalPrefs(): String {
            return try {
                val f = File(filesDir, "monolith_prefs.json")
                if (f.exists()) f.readText(Charsets.UTF_8) else ""
            } catch (_: Throwable) {
                ""
            }
        }

        @JavascriptInterface
        fun isNativeApp(): Boolean = true
    }
}
