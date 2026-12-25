package ro.fediverse.ubiqua;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.webkit.*;
import android.widget.FrameLayout;

/** Aplicația web într-un WebView; „Alt player” deschide playerul VLC din aplicație. */
public class MainActivity extends Activity {
  private static final String HOST = "ubiqua.fediverse.ro";
  private WebView web;
  private FrameLayout root;
  private View full;
  private ValueCallback<Uri[]> chooser;

  private GeolocationPermissions.Callback geo;
  private String geoOrigin;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    root = new FrameLayout(this);
    root.setFitsSystemWindows(true);
    web = new WebView(this);
    root.addView(web);
    setContentView(root);
    web.requestFocus();
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setUserAgentString(s.getUserAgentString() + " UbiquaApp/1" + (getPackageManager().hasSystemFeature(PackageManager.FEATURE_LEANBACK) ? " UbiquaTV" : ""));
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if ("https".equals(u.getScheme()) && HOST.equals(u.getHost())) return false;
        if (!r.isForMainFrame()) return false;
        // numai pagina noastră poate cere redare
        String page = v.getUrl();
        if (page == null || !page.startsWith("https://" + HOST + "/")) return true;
        try {
          if ("intent".equals(u.getScheme())) {
            Intent i = Intent.parseUri(u.toString(), Intent.URI_INTENT_SCHEME);
            play(i.getDataString(), i.getStringExtra("title"));
          } else if ("ubiqua".equals(u.getScheme())) {
            play(u.getQueryParameter("u"), null);
          } else if (r.hasGesture()) {
            startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE));
          }
        } catch (Exception ignored) { }
        return true;
      }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
        if (!HOST.equals(Uri.parse(origin).getHost())) { cb.invoke(origin, false, false); return; }
        geo = cb; geoOrigin = origin;
        requestPermissions(new String[]{"android.permission.ACCESS_FINE_LOCATION", "android.permission.ACCESS_COARSE_LOCATION"}, 2);
      }
      @Override public void onShowCustomView(View v, CustomViewCallback cb) {
        full = v; root.addView(v); web.setVisibility(View.GONE);
      }
      @Override public void onHideCustomView() {
        if (full == null) return;
        root.removeView(full); full = null; web.setVisibility(View.VISIBLE);
      }
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (chooser != null) chooser.onReceiveValue(null);
        chooser = cb;
        try {
          startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), 1);
        } catch (Exception e) { chooser = null; return false; }
        return true;
      }
    });
    web.loadUrl("https://" + HOST + "/");
  }

  private void play(String url, String title) {
    if (url == null || !url.matches("(?i)(https?|rtsp|rtmp|rtp|udp|mms)://.+")) return;
    web.evaluateJavascript("document.querySelectorAll('video,audio').forEach(m=>m.pause())", null);
    startActivity(new Intent(this, PlayerActivity.class).putExtra("url", url).putExtra("title", title));
  }

  @Override protected void onActivityResult(int req, int res, Intent data) {
    if (req != 1 || chooser == null) return;
    chooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
    chooser = null;
  }

  @Override public void onRequestPermissionsResult(int req, String[] names, int[] results) {
    if (req != 2 || geo == null) return;
    boolean ok = false;
    for (int r : results) ok |= r == PackageManager.PERMISSION_GRANTED;
    geo.invoke(geoOrigin, ok, false);
    geo = null;
  }

  @Override protected void onPause() { web.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { root.removeAllViews(); web.destroy(); super.onDestroy(); }

  /* CH+/CH− nu ajung singure în pagină */
  @Override public boolean dispatchKeyEvent(KeyEvent e) {
    int k = e.getKeyCode() == KeyEvent.KEYCODE_CHANNEL_UP ? 427 : e.getKeyCode() == KeyEvent.KEYCODE_CHANNEL_DOWN ? 428 : 0;
    if (k == 0) return super.dispatchKeyEvent(e);
    if (e.getAction() == KeyEvent.ACTION_DOWN) web.evaluateJavascript("window.ubqKey&&ubqKey(" + k + ")", null);
    return true;
  }

  @Override public void onBackPressed() {
    // întâi închide lista sau modul de zapping din pagină
    web.evaluateJavascript("!!(window.ubqBack&&ubqBack())", used -> {
      if ("true".equals(used)) return;
      if (full != null) web.evaluateJavascript("document.exitFullscreen&&document.exitFullscreen()", null);
      else if (web.canGoBack()) web.goBack();
      else finish();
    });
  }
}
