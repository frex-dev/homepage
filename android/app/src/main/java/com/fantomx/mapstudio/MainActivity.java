package com.fantomx.mapstudio;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.*;
import android.widget.Toast;
import androidx.webkit.WebViewAssetLoader;
import java.io.*;
import java.util.Map;
import java.util.UUID;

public class MainActivity extends Activity {
    private static final String HOST = "fantomx.pages.dev";
    private static final String HOME = "https://" + HOST + "/map-studio/index.html";
    private static final int PICK = 10, SAVE = 11;
    private static final long MAX_EXPORT = 128L * 1024 * 1024;
    private WebView web;
    private ValueCallback<Uri[]> picker;
    private File exportFile;
    private OutputStream exportStream;
    private String exportId, exportName, exportMime;
    private long exportSize;
    private boolean saving;

    @Override public void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        web.setBackgroundColor(0xff0b0f16);
        setContentView(web);
        immersive();
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true); // Android document picker uploads
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        WebView.setWebContentsDebuggingEnabled(false);
        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
            .setDomain(HOST)
            .addPathHandler("/map-studio/", new WebViewAssetLoader.AssetsPathHandler(this))
            .build();
        web.addJavascriptInterface(new Bridge(), "MMCNative");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                Uri u = req.getUrl();
                if ("https".equals(u.getScheme()) && HOST.equals(u.getHost()) && (u.getPort() == -1 || u.getPort() == 443)) {
                    String p = u.getPath();
                    if (p != null && p.startsWith("/map-studio/")) {
                        WebResourceResponse r = loader.shouldInterceptRequest(u);
                        return r != null ? r : blocked();
                    }
                    if ("/api/developer".equals(p) && !req.isForMainFrame()) return null;
                }
                if ("data".equals(u.getScheme()) || "blob".equals(u.getScheme()) || "about".equals(u.getScheme())) return null;
                return blocked();
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (!r.isForMainFrame()) return true;
                Uri u = r.getUrl();
                if (HOME.equals(u.toString()) && r.getMethod().equals("GET")) return false;
                if (r.hasGesture() && ("https".equals(u.getScheme()) || "mailto".equals(u.getScheme()))) openExternal(u);
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (picker != null) picker.onReceiveValue(null);
                picker = cb;
                try { startActivityForResult(params.createIntent(), PICK); }
                catch (Exception e) { picker.onReceiveValue(null); picker = null; message("No file picker available"); }
                return true;
            }
        });
        web.loadUrl(HOME);
    }
    private WebResourceResponse blocked() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", java.util.Collections.singletonMap("Cache-Control", "no-store"), new ByteArrayInputStream(new byte[0]));
    }
    private void openExternal(Uri uri) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); }
        catch (Exception e) { message("No browser available"); }
    }
    private void message(String text) { runOnUiThread(() -> Toast.makeText(this, text, Toast.LENGTH_SHORT).show()); }
    private void immersive() {
        if (android.os.Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }
    @Override public void onWindowFocusChanged(boolean focus) { super.onWindowFocusChanged(focus); if (focus) immersive(); }
    @Override protected void onPause() { super.onPause(); web.onPause(); CookieManager.getInstance().flush(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); immersive(); }

    private final class Bridge {
        @JavascriptInterface public boolean openPremiumLogin(String challenge) {
            if (challenge == null || !challenge.matches("[A-Za-z0-9_-]{43}")) return false;
            runOnUiThread(() -> openExternal(Uri.parse("https://" + HOST + "/api/developer?action=app_login&challenge=" + challenge)));
            return true;
        }
        @JavascriptInterface public String beginExport(String name, String mime) {
            synchronized (MainActivity.this) {
                if (saving || exportStream != null) return "";
                try {
                    exportName = name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_");
                    if (exportName.length() > 180) exportName = exportName.substring(0, 180);
                    if (exportName.trim().isEmpty()) exportName = "map";
                    exportMime = mime != null && mime.matches("[a-zA-Z0-9.+-]+/[a-zA-Z0-9.+-]+") ? mime : "application/octet-stream";
                    exportFile = File.createTempFile("map-export-", ".tmp", getCacheDir());
                    exportStream = new BufferedOutputStream(new FileOutputStream(exportFile));
                    exportSize = 0;
                    exportId = UUID.randomUUID().toString();
                    return exportId;
                } catch (Exception e) { clearExport(); return ""; }
            }
        }
        @JavascriptInterface public boolean appendExport(String id, String encoded) {
            synchronized (MainActivity.this) {
                if (id == null || !id.equals(exportId) || exportStream == null || encoded == null || encoded.length() > 400000) return false;
                try {
                    byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
                    if (exportSize + bytes.length > MAX_EXPORT) throw new IOException("Too large");
                    exportStream.write(bytes); exportSize += bytes.length;
                    return true;
                } catch (Exception e) { clearExport(); return false; }
            }
        }
        @JavascriptInterface public void abortExport(String id) {
            synchronized (MainActivity.this) { if (!saving && id != null && id.equals(exportId)) clearExport(); }
        }
        @JavascriptInterface public boolean finishExport(String id) {
            synchronized (MainActivity.this) {
                if (id == null || !id.equals(exportId) || exportStream == null) return false;
                try { exportStream.close(); exportStream = null; saving = true; }
                catch (IOException e) { clearExport(); return false; }
                runOnUiThread(() -> {
                    try {
                        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                            .setType(exportMime).putExtra(Intent.EXTRA_TITLE, exportName);
                        startActivityForResult(i, SAVE);
                    } catch (Exception e) { exportResult(id, false); clearExport(); message("Unable to open save dialog"); }
                });
                return true;
            }
        }
    }
    private synchronized void clearExport() {
        if (exportStream != null) try { exportStream.close(); } catch (IOException ignored) {}
        if (exportFile != null) exportFile.delete();
        exportStream = null; exportFile = null; exportId = null; saving = false;
    }
    private void exportResult(String id, boolean success) {
        if (id == null) return;
        runOnUiThread(() -> {
            if (!isDestroyed() && web != null)
                web.evaluateJavascript("window.__mmcExportResult(" + org.json.JSONObject.quote(id) + "," + success + ")", null);
        });
    }
    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code == PICK && picker != null) {
            picker.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data)); picker = null;
        }
        if (code == SAVE) {
            if (result != RESULT_OK || data == null || data.getData() == null) { exportResult(exportId, false); clearExport(); return; }
            Uri dest = data.getData();
            File source = exportFile;
            String id = exportId;
            new Thread(() -> {
                try (InputStream in = new FileInputStream(source); OutputStream out = getContentResolver().openOutputStream(dest, "w")) {
                    if (out == null) throw new IOException("No output stream");
                    byte[] buf = new byte[65536]; int n;
                    while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
                    out.flush(); message("Map exported"); exportResult(id, true);
                } catch (Exception e) { message("Export failed — try again"); exportResult(id, false); }
                finally { clearExport(); }
            }).start();
        }
    }
    @Override public void onBackPressed() {
        new AlertDialog.Builder(this).setTitle("Close MMC Map Studio?")
            .setMessage("Save your map before exiting.")
            .setNegativeButton("Keep editing", null).setPositiveButton("Exit", (d, w) -> finish()).show();
    }
    @Override protected void onDestroy() {
        if (picker != null) picker.onReceiveValue(null);
        if (!saving) clearExport();
        if (web != null) { web.removeJavascriptInterface("MMCNative"); web.destroy(); }
        super.onDestroy();
    }
}
