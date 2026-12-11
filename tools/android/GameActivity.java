package com.tfarod.game;

import android.app.Activity;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.TextView;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.Locale;

public final class GameActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START_PAGE = "https://" + HOST + "/index.html";
    private WebView game;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        try {
            game = new WebView(this);
        } catch (RuntimeException exception) {
            TextView message = new TextView(this);
            message.setText("无法启动游戏。请确认设备已启用并更新 Android System WebView。");
            message.setGravity(android.view.Gravity.CENTER);
            setContentView(message);
            return;
        }
        game.setBackgroundColor(0xff171d1b);
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportMultipleWindows(false);
        settings.setUseWideViewPort(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        game.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !isLocal(request.getUrl());
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if ("data".equals(url.getScheme())) return null;
                if (!isLocal(url) || !"GET".equals(request.getMethod())) return missing();
                String path = url.getPath();
                if (path == null || path.indexOf('\\') >= 0) return missing();
                for (String part : url.getPathSegments()) {
                    if (".".equals(part) || "..".equals(part)) return missing();
                }
                String asset = path.equals("/") ? "index.html" : path.substring(1);
                String mime = mimeType(asset);
                String encoding = mime.startsWith("text/") || mime.equals("application/json")
                        || mime.equals("application/javascript") ? "UTF-8" : null;
                try {
                    return new WebResourceResponse(mime, encoding, getAssets().open("web/" + asset));
                } catch (IOException exception) {
                    return missing();
                }
            }
        });
        setContentView(game);
        if (state == null || game.restoreState(state) == null) game.loadUrl(START_PAGE);
    }

    private static boolean isLocal(Uri url) {
        return "https".equals(url.getScheme()) && HOST.equals(url.getAuthority());
    }

    private static WebResourceResponse missing() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private static String mimeType(String path) {
        int dot = path.lastIndexOf('.');
        String extension = dot < 0 ? "" : path.substring(dot + 1).toLowerCase(Locale.ROOT);
        switch (extension) {
            case "html": return "text/html";
            case "css": return "text/css";
            case "js": return "application/javascript";
            case "json": return "application/json";
            case "png": return "image/png";
            case "jpg":
            case "jpeg": return "image/jpeg";
            case "gif": return "image/gif";
            case "webp": return "image/webp";
            case "svg": return "image/svg+xml";
            case "woff2": return "font/woff2";
            case "wav": return "audio/wav";
            case "mp4": return "video/mp4";
            case "md": return "text/plain";
            default: return "application/octet-stream";
        }
    }

    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (!focused) return;
        if (Build.VERSION.SDK_INT >= 30 && getWindow().getInsetsController() != null) {
            WindowInsetsController controller = getWindow().getInsetsController();
            controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            controller.hide(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (game != null) game.onResume();
    }

    @Override
    protected void onPause() {
        if (game != null) game.onPause();
        super.onPause();
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        if (game != null) game.saveState(state);
        super.onSaveInstanceState(state);
    }

    @Override
    protected void onDestroy() {
        if (game != null) {
            if (game.getParent() instanceof android.view.ViewGroup) {
                ((android.view.ViewGroup) game.getParent()).removeView(game);
            }
            game.destroy();
            game = null;
        }
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (game == null) {
            super.onBackPressed();
            return;
        }
        game.evaluateJavascript("(() => {"
                + "const dialog = document.querySelector('dialog[open]');"
                + "if (dialog) { dialog.close(); return true; }"
                + "const map = document.getElementById('adventure-map-button');"
                + "if (map?.getAttribute('aria-expanded') === 'true') { map.click(); return true; }"
                + "return false; })()", result -> {
            if ("true".equals(result) || game == null) return;
            if (game.canGoBack()) game.goBack();
            else finish();
        });
    }
}
