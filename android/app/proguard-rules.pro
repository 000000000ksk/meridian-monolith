# Keep JS bridge methods
-keepclassmembers class com.meridian.monolith.MainActivity$MeridianAndroidBridge {
    @android.webkit.JavascriptInterface <methods>;
}
