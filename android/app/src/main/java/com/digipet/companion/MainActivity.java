package com.digipet.companion;

import android.app.DownloadManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;
import android.webkit.DownloadListener;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private OnBackPressedCallback digipetBackCallback;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // In Capacitor, register custom plugins before super.onCreate to ensure registration
        registerPlugin(OverlayPlugin.class);
        registerPlugin(AppUpdatePlugin.class);
        super.onCreate(savedInstanceState);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        getWindow().getDecorView().setBackgroundColor(Color.parseColor("#020617"));
        WindowInsetsControllerCompat insetsController =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (insetsController != null) {
            insetsController.setAppearanceLightStatusBars(false);
            insetsController.setAppearanceLightNavigationBars(false);
        }
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.setBackgroundColor(Color.parseColor("#020617"));
            WebSettings settings = webView.getSettings();
            if (settings != null) {
                settings.setMediaPlaybackRequiresUserGesture(false);
            }
            webView.setDownloadListener(new DownloadListener() {
                @Override
                public void onDownloadStart(
                    final String url,
                    String userAgent,
                    String contentDisposition,
                    String mimetype,
                    long contentLength
                ) {
                    if (url == null || url.isEmpty()) return;
                    final Context appCtx = getApplicationContext();
                    final String guessedName = URLUtil.guessFileName(
                        url,
                        contentDisposition,
                        (mimetype == null || mimetype.isEmpty()) ? "image/png" : mimetype
                    );
                    final String safeFilename = guessedName.toLowerCase().endsWith(".png")
                        ? guessedName
                        : (guessedName.replaceAll("[^a-zA-Z0-9._-]", "-") + ".png");

                    if (url.startsWith("data:")) {
                        new Thread(new Runnable() {
                            @Override
                            public void run() {
                                try {
                                    int comma = url.indexOf(',');
                                    if (comma < 0) return;
                                    byte[] bytes = Base64.decode(url.substring(comma + 1).trim(), Base64.DEFAULT);
                                    if (bytes == null || bytes.length == 0) return;
                                    String result = OverlayPlugin.writePngBytesToDevice(appCtx, bytes, safeFilename);
                                    int sep = result.indexOf('|');
                                    final String loc = sep >= 0 ? result.substring(sep + 1) : ("Pictures/DigiPet/" + safeFilename);
                                    new Handler(Looper.getMainLooper()).post(new Runnable() {
                                        @Override
                                        public void run() {
                                            Toast.makeText(appCtx, "Saved PNG: " + loc, Toast.LENGTH_SHORT).show();
                                        }
                                    });
                                } catch (final Exception e) {
                                    new Handler(Looper.getMainLooper()).post(new Runnable() {
                                        @Override
                                        public void run() {
                                            Toast.makeText(appCtx, "PNG save failed: " + e.getMessage(), Toast.LENGTH_SHORT).show();
                                        }
                                    });
                                }
                            }
                        }).start();
                    } else if (url.startsWith("http://") || url.startsWith("https://")) {
                        try {
                            DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
                            req.setMimeType((mimetype == null || mimetype.isEmpty()) ? "image/png" : mimetype);
                            req.setTitle(safeFilename);
                            req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                            req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, safeFilename);
                            DownloadManager dm = (DownloadManager) appCtx.getSystemService(Context.DOWNLOAD_SERVICE);
                            if (dm != null) {
                                dm.enqueue(req);
                                Toast.makeText(appCtx, "Downloading " + safeFilename + "...", Toast.LENGTH_SHORT).show();
                            }
                        } catch (Exception e) {
                            Toast.makeText(appCtx, "Download failed: " + e.getMessage(), Toast.LENGTH_SHORT).show();
                        }
                    }
                }
            });
        }
        digipetBackCallback = new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() == null || getBridge().getWebView() == null) {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                    setEnabled(true);
                    return;
                }
                final WebView webView = getBridge().getWebView();
                webView.evaluateJavascript(
                    "(function(){try{return window.__digipetHandleBackButton?window.__digipetHandleBackButton():false;}catch(e){return false;}})()",
                    new ValueCallback<String>() {
                        @Override
                        public void onReceiveValue(String value) {
                            if ("true".equals(value)) {
                                return;
                            }
                            runOnUiThread(new Runnable() {
                                @Override
                                public void run() {
                                    digipetBackCallback.setEnabled(false);
                                    getOnBackPressedDispatcher().onBackPressed();
                                    digipetBackCallback.setEnabled(true);
                                }
                            });
                        }
                    }
                );
            }
        };
        getOnBackPressedDispatcher().addCallback(this, digipetBackCallback);
        handleAuthDeepLink(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleAuthDeepLink(intent);
    }

    private void handleAuthDeepLink(Intent intent) {
        if (intent == null) return;
        Uri data = intent.getData();
        if (data != null
            && "com.digipet.companion".equalsIgnoreCase(data.getScheme())
            && "auth-callback".equalsIgnoreCase(data.getHost())) {
            AppUpdatePlugin.notifyAuthCallback(data.toString());
        }
    }
}
