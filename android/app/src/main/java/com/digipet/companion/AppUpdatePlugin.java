package com.digipet.companion;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.PlaybackParams;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.util.Base64;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.lang.ref.WeakReference;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@CapacitorPlugin(
    name = "AppUpdatePlugin",
    permissions = {
        @Permission(
            alias = "microphone",
            strings = { Manifest.permission.RECORD_AUDIO }
        )
    }
)
public class AppUpdatePlugin extends Plugin {
    private static final String DEFAULT_HOST = "https://ais-dev-hwfiiqh77iufzd3mdqoptd-750449911930.asia-northeast1.run.app";

    private static volatile String pendingAuthCallbackUrl = null;
    private static WeakReference<AppUpdatePlugin> activeInstance = null;

    private volatile File pendingApkFile = null;
    private volatile boolean waitingForInstallPermission = false;

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private MediaPlayer activeMediaPlayer = null;
    private File activeAudioTempFile = null;
    private PluginCall activeAudioCall = null;
    private Runnable activeAudioTimeoutRunnable = null;

    private TextToSpeech nativeTts = null;
    private volatile boolean ttsInitializing = false;
    private volatile boolean ttsReady = false;
    private volatile boolean ttsFailed = false;
    private final List<Runnable> pendingTtsWaiters = new ArrayList<>();
    private volatile String activeTtsUtteranceId = null;
    private PluginCall activeTtsCall = null;
    private Runnable activeTtsTimeoutRunnable = null;
    private volatile long audioEpoch = 0L;

    private SpeechRecognizer activeSpeechRecognizer = null;
    private volatile long speechEpoch = 0L;
    private volatile boolean speechClosingByCaller = false;
    private volatile String lastPartialTranscript = "";

    @Override
    public void load() {
        super.load();
        activeInstance = new WeakReference<>(this);
    }

    private void destroySpeechRecognizerInternal() {
        if (activeSpeechRecognizer != null) {
            try {
                activeSpeechRecognizer.cancel();
            } catch (Exception ignored) {}
            try {
                activeSpeechRecognizer.destroy();
            } catch (Exception ignored) {}
            activeSpeechRecognizer = null;
        }
    }

    @Override
    protected void handleOnDestroy() {
        super.handleOnDestroy();
        speechEpoch++;
        destroySpeechRecognizerInternal();
        stopNativeAudioInternal();
        if (nativeTts != null) {
            try {
                nativeTts.stop();
                nativeTts.shutdown();
            } catch (Exception ignored) {}
            nativeTts = null;
        }
        ttsReady = false;
        ttsInitializing = false;
    }

    public static void notifyAuthCallback(String url) {
        if (url == null || url.isEmpty()) return;
        pendingAuthCallbackUrl = url;
        AppUpdatePlugin instance = activeInstance != null ? activeInstance.get() : null;
        if (instance != null) {
            new Handler(Looper.getMainLooper()).post(() -> {
                JSObject ret = new JSObject();
                ret.put("url", url);
                instance.notifyListeners("authCallback", ret);
            });
        }
    }

    private static String rewriteLocalhost(String rawUrl) {
        if (rawUrl == null) return DEFAULT_HOST;
        if (rawUrl.contains("localhost") || rawUrl.contains("127.0.0.1")) {
            return rawUrl
                .replace("https://localhost", DEFAULT_HOST)
                .replace("http://localhost", DEFAULT_HOST)
                .replace("https://127.0.0.1", DEFAULT_HOST)
                .replace("http://127.0.0.1", DEFAULT_HOST);
        }
        return rawUrl;
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        if (waitingForInstallPermission && pendingApkFile != null && pendingApkFile.exists()) {
            Context ctx = getContext();
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || ctx.getPackageManager().canRequestPackageInstalls()) {
                waitingForInstallPermission = false;
                File apkToInstall = pendingApkFile;
                pendingApkFile = null;
                try {
                    launchApkInstaller(apkToInstall);
                } catch (Exception ignored) {}
            }
        }
    }

    private void launchApkInstaller(File apkFile) throws Exception {
        Context ctx = getContext();
        Uri contentUri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", apkFile);
        Intent installIntent = new Intent(Intent.ACTION_VIEW);
        installIntent.setDataAndType(contentUri, "application/vnd.android.package-archive");
        installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        installIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);

        if (getActivity() != null) {
            getActivity().startActivity(installIntent);
        } else {
            ctx.startActivity(installIntent);
        }
    }

    private static String sanitizeFileName(String rawName) {
        String name = (rawName == null || rawName.trim().isEmpty()) ? "digipet-latest.apk" : rawName.trim();
        name = name.replaceAll("[^a-zA-Z0-9._-]", "_");
        if (!name.toLowerCase().endsWith(".apk")) {
            name = name + ".apk";
        }
        return name;
    }

    @PluginMethod
    public void getAppInfo(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        try {
            PackageInfo pInfo = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0);
            long versionCode = 1;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                versionCode = pInfo.getLongVersionCode();
            } else {
                versionCode = pInfo.versionCode;
            }
            ret.put("versionName", pInfo.versionName != null ? pInfo.versionName : "1.2.4");
            ret.put("versionCode", versionCode);
            ret.put("packageName", ctx.getPackageName());
            ret.put("isNative", true);
            call.resolve(ret);
        } catch (Exception e) {
            ret.put("versionName", "1.2.4");
            ret.put("versionCode", 124);
            ret.put("packageName", ctx.getPackageName());
            ret.put("isNative", true);
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void fetchManifest(PluginCall call) {
        String manifestUrl = call.getString("url");
        if (manifestUrl == null || manifestUrl.isEmpty()) {
            manifestUrl = DEFAULT_HOST + "/api/app-version";
        }
        manifestUrl = rewriteLocalhost(manifestUrl);

        final String targetUrl = manifestUrl;
        new Thread(() -> {
            try {
                URL url = new URL(targetUrl);
                HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("GET");
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(15000);
                conn.setInstanceFollowRedirects(true);
                conn.connect();

                int code = conn.getResponseCode();
                if (code >= 400) {
                    final int errCode = code;
                    final String msg = conn.getResponseMessage();
                    conn.disconnect();
                    new Handler(Looper.getMainLooper()).post(() -> {
                        call.reject("HTTP " + errCode + ": " + msg);
                    });
                    return;
                }

                java.io.BufferedReader reader = new java.io.BufferedReader(new java.io.InputStreamReader(conn.getInputStream()));
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = reader.readLine()) != null) {
                    sb.append(line);
                }
                reader.close();
                conn.disconnect();

                final String result = sb.toString();
                new Handler(Looper.getMainLooper()).post(() -> {
                    JSObject ret = new JSObject();
                    ret.put("data", result);
                    call.resolve(ret);
                });
            } catch (Exception e) {
                new Handler(Looper.getMainLooper()).post(() -> {
                    call.reject("Native connection error: " + e.getMessage());
                });
            }
        }).start();
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String rawUrl = call.getString("url");
        if (rawUrl == null || rawUrl.trim().isEmpty()) {
            call.reject("Download URL is required");
            return;
        }
        final String targetUrl = rewriteLocalhost(rawUrl.trim());
        final String safeFileName = sanitizeFileName(call.getString("fileName"));
        final Context ctx = getContext();

        new Thread(() -> {
            HttpURLConnection conn = null;
            File tempFile = null;
            try {
                String currentUrl = targetUrl;
                int redirects = 0;
                int code = 0;

                while (redirects <= 8) {
                    URL url = new URL(currentUrl);
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setRequestMethod("GET");
                    conn.setRequestProperty("Accept", "application/vnd.android.package-archive, application/octet-stream, */*");
                    conn.setRequestProperty("User-Agent", "DigiPet-Android-Updater/1.2");
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(20000);
                    conn.setReadTimeout(60000);
                    conn.connect();

                    code = conn.getResponseCode();
                    if (code == HttpURLConnection.HTTP_MOVED_PERM
                        || code == HttpURLConnection.HTTP_MOVED_TEMP
                        || code == HttpURLConnection.HTTP_SEE_OTHER
                        || code == 307
                        || code == 308) {
                        String location = conn.getHeaderField("Location");
                        conn.disconnect();
                        conn = null;
                        if (location == null || location.trim().isEmpty()) {
                            throw new Exception("Redirect without Location header");
                        }
                        if (location.contains("cookie_check") || location.contains("accounts.google.com") || location.contains("ServiceLogin")) {
                            throw new Exception("Server requires sign-in cookies to download APK. Try GitHub Release APK or public URL.");
                        }
                        currentUrl = new URL(new URL(currentUrl), location).toString();
                        redirects++;
                        continue;
                    }
                    break;
                }

                if (conn == null || code >= 400) {
                    throw new Exception("Download server returned HTTP " + code);
                }

                String contentType = conn.getContentType();
                if (contentType != null && contentType.toLowerCase().contains("text/html")) {
                    throw new Exception("Download link returned a webpage instead of an APK file.");
                }

                File updatesDir = new File(ctx.getCacheDir(), "updates");
                if (!updatesDir.exists()) {
                    updatesDir.mkdirs();
                }
                File[] oldFiles = updatesDir.listFiles();
                if (oldFiles != null) {
                    for (File old : oldFiles) {
                        if (old.isFile() && old.getName().endsWith(".apk")) {
                            old.delete();
                        }
                    }
                }

                File finalApk = new File(updatesDir, safeFileName);
                tempFile = new File(updatesDir, safeFileName + ".part");
                if (tempFile.exists()) {
                    tempFile.delete();
                }

                long totalBytes = conn.getContentLengthLong();
                long downloadedBytes = 0;
                int lastReportedPct = -1;

                try (InputStream is = new BufferedInputStream(conn.getInputStream());
                     FileOutputStream fos = new FileOutputStream(tempFile)) {
                    byte[] buffer = new byte[16384];
                    int bytesRead;
                    boolean checkedMagic = false;

                    while ((bytesRead = is.read(buffer)) != -1) {
                        if (!checkedMagic && bytesRead >= 2) {
                            checkedMagic = true;
                            if (buffer[0] != 'P' || buffer[1] != 'K') {
                                throw new Exception("Downloaded file is not a valid Android APK archive.");
                            }
                        }
                        fos.write(buffer, 0, bytesRead);
                        downloadedBytes += bytesRead;

                        int pct = totalBytes > 0 ? (int) Math.min(99, (downloadedBytes * 100L) / totalBytes) : -1;
                        if (pct != lastReportedPct && (pct == -1 || pct % 4 == 0)) {
                            lastReportedPct = pct;
                            final int emitPct = pct;
                            final long emitDone = downloadedBytes;
                            final long emitTotal = totalBytes;
                            new Handler(Looper.getMainLooper()).post(() -> {
                                JSObject prog = new JSObject();
                                prog.put("progress", emitPct);
                                prog.put("downloadedBytes", emitDone);
                                prog.put("totalBytes", emitTotal);
                                notifyListeners("downloadProgress", prog);
                            });
                        }
                    }
                    fos.flush();
                }

                if (downloadedBytes < 100_000) {
                    throw new Exception("Downloaded APK appears incomplete (" + downloadedBytes + " bytes).");
                }

                if (finalApk.exists()) {
                    finalApk.delete();
                }
                if (!tempFile.renameTo(finalApk)) {
                    throw new Exception("Could not finalize downloaded APK in app cache.");
                }
                tempFile = null;

                final long finalSize = downloadedBytes;
                new Handler(Looper.getMainLooper()).post(() -> {
                    JSObject doneProg = new JSObject();
                    doneProg.put("progress", 100);
                    doneProg.put("downloadedBytes", finalSize);
                    doneProg.put("totalBytes", finalSize);
                    notifyListeners("downloadProgress", doneProg);

                    try {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !ctx.getPackageManager().canRequestPackageInstalls()) {
                            pendingApkFile = finalApk;
                            waitingForInstallPermission = true;
                            Intent permIntent = new Intent(
                                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                                Uri.parse("package:" + ctx.getPackageName())
                            );
                            permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            if (getActivity() != null) {
                                getActivity().startActivity(permIntent);
                            } else {
                                ctx.startActivity(permIntent);
                            }
                            JSObject ret = new JSObject();
                            ret.put("success", true);
                            ret.put("needsPermission", true);
                            ret.put("installedPrompted", false);
                            ret.put("resolvedUrl", targetUrl);
                            call.resolve(ret);
                            return;
                        }

                        pendingApkFile = null;
                        waitingForInstallPermission = false;
                        launchApkInstaller(finalApk);

                        JSObject ret = new JSObject();
                        ret.put("success", true);
                        ret.put("needsPermission", false);
                        ret.put("installedPrompted", true);
                        ret.put("resolvedUrl", targetUrl);
                        call.resolve(ret);
                    } catch (Exception installErr) {
                        call.reject("Could not start installer: " + installErr.getMessage());
                    }
                });
            } catch (Exception e) {
                if (tempFile != null && tempFile.exists()) {
                    tempFile.delete();
                }
                final String errMsg = e.getMessage() != null ? e.getMessage() : "In-app download failed";
                new Handler(Looper.getMainLooper()).post(() -> {
                    call.reject(errMsg);
                });
            } finally {
                if (conn != null) {
                    conn.disconnect();
                }
            }
        }).start();
    }

    @PluginMethod
    public void openExternalUrl(PluginCall call) {
        String urlString = call.getString("url");
        if (urlString == null || urlString.isEmpty()) {
            call.reject("URL is required");
            return;
        }

        urlString = rewriteLocalhost(urlString);

        try {
            Intent browserIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(urlString));
            browserIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            Context ctx = getContext();
            if (getActivity() != null) {
                getActivity().startActivity(browserIntent);
            } else {
                ctx.startActivity(browserIntent);
            }
            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to open URL: " + e.getMessage());
        }
    }

    @PluginMethod
    public void httpPost(PluginCall call) {
        String rawUrl = call.getString("url");
        String body = call.getString("body", "{}");
        if (rawUrl == null || rawUrl.isEmpty()) {
            call.reject("URL is required");
            return;
        }
        final int requestedTimeout = call.getInt("timeoutMs", 25000);
        final int readTimeoutMs = Math.max(2000, Math.min(35000, requestedTimeout));
        final int connectTimeoutMs = Math.min(8000, readTimeoutMs);
        final String targetUrl = rewriteLocalhost(rawUrl);
        new Thread(() -> {
            HttpURLConnection conn = null;
            try {
                String currentUrl = targetUrl;
                int redirects = 0;
                int code = 0;
                while (redirects <= 2) {
                    URL url = new URL(currentUrl);
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setRequestMethod("POST");
                    conn.setRequestProperty("Content-Type", "application/json; charset=UTF-8");
                    conn.setRequestProperty("Accept", "application/json");
                    conn.setRequestProperty("User-Agent", "DigiPet-Android/1.2");
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(connectTimeoutMs);
                    conn.setReadTimeout(readTimeoutMs);
                    conn.setDoOutput(true);
                    byte[] outBytes = (body != null ? body : "{}").getBytes("UTF-8");
                    conn.setFixedLengthStreamingMode(outBytes.length);
                    try (java.io.OutputStream os = conn.getOutputStream()) {
                        os.write(outBytes);
                        os.flush();
                    }

                    code = conn.getResponseCode();
                    if (code >= 300 && code < 400) {
                        final String location = conn.getHeaderField("Location");
                        conn.disconnect();
                        conn = null;
                        boolean isAuthRedirect = location == null
                            || location.contains("cookie_check")
                            || location.contains("accounts.google.com")
                            || location.contains("ServiceLogin");
                        if (!isAuthRedirect && (code == 307 || code == 308) && redirects < 2) {
                            currentUrl = location.startsWith("http")
                                ? location
                                : new URL(new URL(currentUrl), location).toString();
                            redirects++;
                            continue;
                        }
                        final String redirectErr = "{\"success\":false,\"error\":\"Host requires Google login cookies (" + code + "). Publish/Share the app publicly or set your Server URL.\"}";
                        new Handler(Looper.getMainLooper()).post(() -> {
                            JSObject ret = new JSObject();
                            ret.put("ok", false);
                            ret.put("status", 401);
                            ret.put("data", redirectErr);
                            call.resolve(ret);
                        });
                        return;
                    }
                    break;
                }

                InputStream stream = code >= 400 ? conn.getErrorStream() : conn.getInputStream();
                StringBuilder sb = new StringBuilder();
                if (stream != null) {
                    java.io.BufferedReader reader = new java.io.BufferedReader(new java.io.InputStreamReader(stream, "UTF-8"));
                    String line;
                    while ((line = reader.readLine()) != null) {
                        sb.append(line);
                    }
                    reader.close();
                }
                final int statusCode;
                final String result;
                final String rawBody = sb.toString();
                final boolean isHtml = (conn.getContentType() != null && conn.getContentType().toLowerCase().contains("text/html"))
                    || rawBody.trim().startsWith("<");
                if (code == 404) {
                    statusCode = 404;
                    result = "{\"success\":false,\"error\":\"Server endpoint returned 404 (host not published or route unavailable). Share the app or set a Server URL.\"}";
                } else if (isHtml) {
                    statusCode = 401;
                    result = "{\"success\":false,\"error\":\"Host returned an HTML login gate instead of JSON. Use a public Shared App URL or custom Server URL.\"}";
                } else {
                    statusCode = code;
                    result = rawBody;
                }

                new Handler(Looper.getMainLooper()).post(() -> {
                    JSObject ret = new JSObject();
                    ret.put("ok", statusCode >= 200 && statusCode < 300);
                    ret.put("status", statusCode);
                    ret.put("data", result);
                    call.resolve(ret);
                });
            } catch (Exception e) {
                new Handler(Looper.getMainLooper()).post(() -> {
                    call.reject("Native connection failed: " + e.getMessage());
                });
            } finally {
                if (conn != null) {
                    conn.disconnect();
                }
            }
        }).start();
    }

    @PluginMethod
    public void consumeAuthCallback(PluginCall call) {
        String url = pendingAuthCallbackUrl;
        pendingAuthCallbackUrl = null;
        JSObject ret = new JSObject();
        ret.put("url", url != null ? url : "");
        call.resolve(ret);
    }

    @PluginMethod
    public void reloadWebAssets(PluginCall call) {
        if (getActivity() != null && getBridge() != null && getBridge().getWebView() != null) {
            getActivity().runOnUiThread(() -> {
                getBridge().getWebView().reload();
            });
            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);
        } else {
            call.reject("WebView not available to reload");
        }
    }

    private void resolveAudioCallSafely(PluginCall call, boolean played, boolean stopped) {
        if (call == null) return;
        try {
            JSObject ret = new JSObject();
            ret.put("played", played);
            ret.put("stopped", stopped);
            call.resolve(ret);
        } catch (Exception ignored) {}
    }

    private void stopNativeAudioInternal() {
        audioEpoch += 1L;
        if (activeAudioTimeoutRunnable != null) {
            mainHandler.removeCallbacks(activeAudioTimeoutRunnable);
            activeAudioTimeoutRunnable = null;
        }
        if (activeMediaPlayer != null) {
            try {
                if (activeMediaPlayer.isPlaying()) {
                    activeMediaPlayer.stop();
                }
            } catch (Exception ignored) {}
            try {
                activeMediaPlayer.reset();
                activeMediaPlayer.release();
            } catch (Exception ignored) {}
            activeMediaPlayer = null;
        }
        if (activeAudioTempFile != null) {
            try {
                if (activeAudioTempFile.exists()) {
                    activeAudioTempFile.delete();
                }
            } catch (Exception ignored) {}
            activeAudioTempFile = null;
        }
        if (activeAudioCall != null) {
            PluginCall prev = activeAudioCall;
            activeAudioCall = null;
            resolveAudioCallSafely(prev, false, true);
        }

        if (activeTtsTimeoutRunnable != null) {
            mainHandler.removeCallbacks(activeTtsTimeoutRunnable);
            activeTtsTimeoutRunnable = null;
        }
        activeTtsUtteranceId = null;
        if (nativeTts != null) {
            try {
                nativeTts.stop();
            } catch (Exception ignored) {}
        }
        if (activeTtsCall != null) {
            PluginCall prevTts = activeTtsCall;
            activeTtsCall = null;
            resolveAudioCallSafely(prevTts, false, true);
        }
    }

    private static boolean isGoogleTtsInstalled(Context ctx) {
        if (ctx == null) return false;
        try {
            ctx.getPackageManager().getPackageInfo("com.google.android.tts", 0);
            return true;
        } catch (Exception ignored) {
            return false;
        }
    }

    private static boolean isDeviceOnline(Context ctx) {
        if (ctx == null) return false;
        try {
            ConnectivityManager cm = (ConnectivityManager) ctx.getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return true;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                Network net = cm.getActiveNetwork();
                if (net == null) return false;
                NetworkCapabilities nc = cm.getNetworkCapabilities(net);
                return nc != null && (
                    nc.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
                    || nc.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)
                    || nc.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)
                    || nc.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                );
            } else {
                NetworkInfo info = cm.getActiveNetworkInfo();
                return info != null && info.isConnected();
            }
        } catch (Exception ignored) {
            return true;
        }
    }

    private void configureInitializedTts(TextToSpeech ttsInstance) {
        try {
            int langRes = ttsInstance.isLanguageAvailable(Locale.US);
            if (langRes >= TextToSpeech.LANG_AVAILABLE) {
                ttsInstance.setLanguage(Locale.US);
            }
        } catch (Exception ignored) {}
        ttsInstance.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override
            public void onStart(String utteranceId) {}

            @Override
            public void onDone(String utteranceId) {
                mainHandler.post(() -> {
                    if (utteranceId != null && utteranceId.equals(activeTtsUtteranceId)) {
                        if (activeTtsTimeoutRunnable != null) {
                            mainHandler.removeCallbacks(activeTtsTimeoutRunnable);
                            activeTtsTimeoutRunnable = null;
                        }
                        activeTtsUtteranceId = null;
                        PluginCall call = activeTtsCall;
                        activeTtsCall = null;
                        resolveAudioCallSafely(call, true, false);
                    }
                });
            }

            @Override
            public void onError(String utteranceId) {
                mainHandler.post(() -> {
                    if (utteranceId != null && utteranceId.equals(activeTtsUtteranceId)) {
                        if (activeTtsTimeoutRunnable != null) {
                            mainHandler.removeCallbacks(activeTtsTimeoutRunnable);
                            activeTtsTimeoutRunnable = null;
                        }
                        activeTtsUtteranceId = null;
                        PluginCall call = activeTtsCall;
                        activeTtsCall = null;
                        if (call != null) {
                            call.reject("Android TextToSpeech playback error");
                        }
                    }
                });
            }

            @Override
            public void onStop(String utteranceId, boolean interrupted) {
                mainHandler.post(() -> {
                    if (utteranceId != null && utteranceId.equals(activeTtsUtteranceId)) {
                        if (activeTtsTimeoutRunnable != null) {
                            mainHandler.removeCallbacks(activeTtsTimeoutRunnable);
                            activeTtsTimeoutRunnable = null;
                        }
                        activeTtsUtteranceId = null;
                        PluginCall call = activeTtsCall;
                        activeTtsCall = null;
                        resolveAudioCallSafely(call, false, true);
                    }
                });
            }
        });
    }

    private void finishTtsWaiters() {
        List<Runnable> waiters = new ArrayList<>(pendingTtsWaiters);
        pendingTtsWaiters.clear();
        for (Runnable w : waiters) w.run();
    }

    private void ensureTtsInitialized(Runnable onComplete) {
        mainHandler.post(() -> {
            if (ttsReady || ttsFailed) {
                onComplete.run();
                return;
            }
            pendingTtsWaiters.add(onComplete);
            if (ttsInitializing) {
                return;
            }
            ttsInitializing = true;
            Context ctx = getContext() != null ? getContext().getApplicationContext() : null;
            if (ctx == null) {
                ttsInitializing = false;
                ttsFailed = true;
                finishTtsWaiters();
                return;
            }

            final Runnable initTimeout = () -> {
                if (ttsInitializing && !ttsReady) {
                    ttsInitializing = false;
                    ttsFailed = true;
                    finishTtsWaiters();
                }
            };
            mainHandler.postDelayed(initTimeout, 3000L);

            final boolean preferGoogleEngine = isGoogleTtsInstalled(ctx);
            final TextToSpeech.OnInitListener defaultListener = status -> mainHandler.post(() -> {
                mainHandler.removeCallbacks(initTimeout);
                ttsInitializing = false;
                if (status == TextToSpeech.SUCCESS && nativeTts != null) {
                    ttsReady = true;
                    ttsFailed = false;
                    configureInitializedTts(nativeTts);
                } else {
                    ttsReady = false;
                    ttsFailed = true;
                }
                finishTtsWaiters();
            });

            try {
                if (preferGoogleEngine) {
                    nativeTts = new TextToSpeech(ctx, status -> mainHandler.post(() -> {
                        if (status == TextToSpeech.SUCCESS && nativeTts != null) {
                            mainHandler.removeCallbacks(initTimeout);
                            ttsInitializing = false;
                            ttsReady = true;
                            ttsFailed = false;
                            configureInitializedTts(nativeTts);
                            finishTtsWaiters();
                        } else {
                            // Fall back cleanly to system default TTS engine if Google engine init failed
                            try {
                                if (nativeTts != null) nativeTts.shutdown();
                            } catch (Exception ignored) {}
                            try {
                                nativeTts = new TextToSpeech(ctx, defaultListener);
                            } catch (Exception e2) {
                                mainHandler.removeCallbacks(initTimeout);
                                ttsInitializing = false;
                                ttsFailed = true;
                                finishTtsWaiters();
                            }
                        }
                    }), "com.google.android.tts");
                } else {
                    nativeTts = new TextToSpeech(ctx, defaultListener);
                }
            } catch (Exception e) {
                mainHandler.removeCallbacks(initTimeout);
                ttsInitializing = false;
                ttsFailed = true;
                finishTtsWaiters();
            }
        });
    }

    @PluginMethod
    public void stopNativeAudio(PluginCall call) {
        mainHandler.post(() -> {
            stopNativeAudioInternal();
            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);
        });
    }

    @PluginMethod
    public void playAudioBase64(PluginCall call) {
        final String base64 = call.getString("audioBase64", "");
        if (base64 == null || base64.trim().isEmpty()) {
            call.reject("audioBase64 is required");
            return;
        }
        final Double rateOpt = call.getDouble("rate", 1.0);
        final Double pitchOpt = call.getDouble("pitch", 1.0);
        final Double volOpt = call.getDouble("volume", 1.0);
        final float rate = (float) Math.max(0.7, Math.min(1.45, rateOpt != null ? rateOpt : 1.0));
        final float pitch = (float) Math.max(0.65, Math.min(1.55, pitchOpt != null ? pitchOpt : 1.0));
        final float volume = (float) Math.max(0.1, Math.min(1.0, volOpt != null ? volOpt : 1.0));
        final Context ctx = getContext() != null ? getContext().getApplicationContext() : null;
        if (ctx == null) {
            call.reject("Application context unavailable");
            return;
        }

        mainHandler.post(() -> {
            stopNativeAudioInternal();
            final long myEpoch = audioEpoch;
            activeAudioCall = call;

            new Thread(() -> {
                File outFile = null;
                try {
                    byte[] audioBytes = Base64.decode(base64, Base64.DEFAULT);
                    if (audioBytes == null || audioBytes.length < 12) {
                        throw new Exception("Decoded audio buffer empty");
                    }
                    File audioDir = new File(ctx.getCacheDir(), "digipet_audio");
                    if (!audioDir.exists()) {
                        audioDir.mkdirs();
                    }
                    File[] oldFiles = audioDir.listFiles();
                    if (oldFiles != null) {
                        for (File old : oldFiles) {
                            if (old.isFile() && old.lastModified() < System.currentTimeMillis() - 60_000L) {
                                old.delete();
                            }
                        }
                    }
                    outFile = new File(audioDir, "voice_" + myEpoch + ".wav");
                    try (FileOutputStream fos = new FileOutputStream(outFile)) {
                        fos.write(audioBytes);
                        fos.flush();
                    }
                } catch (Exception decodeErr) {
                    if (outFile != null && outFile.exists()) {
                        outFile.delete();
                    }
                    final String msg = decodeErr.getMessage() != null ? decodeErr.getMessage() : "Audio decode failed";
                    mainHandler.post(() -> {
                        if (myEpoch == audioEpoch && activeAudioCall == call) {
                            activeAudioCall = null;
                            call.reject(msg);
                        }
                    });
                    return;
                }

                final File readyFile = outFile;
                mainHandler.post(() -> {
                    if (myEpoch != audioEpoch || activeAudioCall != call) {
                        if (readyFile.exists()) readyFile.delete();
                        return;
                    }
                    MediaPlayer mp = null;
                    try {
                        mp = new MediaPlayer();
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                            mp.setAudioAttributes(
                                new AudioAttributes.Builder()
                                    .setUsage(AudioAttributes.USAGE_MEDIA)
                                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                                    .build()
                            );
                        } else {
                            mp.setAudioStreamType(AudioManager.STREAM_MUSIC);
                        }
                        mp.setDataSource(readyFile.getAbsolutePath());
                        mp.setVolume(volume, volume);
                        mp.prepare();

                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M &&
                            (Math.abs(rate - 1.0f) > 0.01f || Math.abs(pitch - 1.0f) > 0.01f)) {
                            try {
                                PlaybackParams pp = mp.getPlaybackParams();
                                if (pp == null) pp = new PlaybackParams();
                                pp.setSpeed(rate);
                                pp.setPitch(pitch);
                                mp.setPlaybackParams(pp);
                            } catch (Exception ignored) {}
                        }

                        final MediaPlayer startedMp = mp;
                        activeMediaPlayer = startedMp;
                        activeAudioTempFile = readyFile;

                        int durationMs = Math.max(800, startedMp.getDuration());
                        int timeoutMs = Math.min(35000, Math.round(durationMs / Math.max(0.75f, rate)) + 2500);
                        activeAudioTimeoutRunnable = () -> {
                            if (myEpoch == audioEpoch && activeAudioCall == call) {
                                stopNativeAudioInternal();
                                resolveAudioCallSafely(call, true, false);
                            }
                        };
                        mainHandler.postDelayed(activeAudioTimeoutRunnable, timeoutMs);

                        startedMp.setOnCompletionListener(player -> mainHandler.post(() -> {
                            if (myEpoch == audioEpoch && activeAudioCall == call) {
                                PluginCall finishedCall = activeAudioCall;
                                activeAudioCall = null;
                                if (activeAudioTimeoutRunnable != null) {
                                    mainHandler.removeCallbacks(activeAudioTimeoutRunnable);
                                    activeAudioTimeoutRunnable = null;
                                }
                                try {
                                    player.release();
                                } catch (Exception ignored) {}
                                if (activeMediaPlayer == player) activeMediaPlayer = null;
                                if (readyFile.exists()) readyFile.delete();
                                if (activeAudioTempFile == readyFile) activeAudioTempFile = null;
                                resolveAudioCallSafely(finishedCall, true, false);
                            }
                        }));

                        startedMp.setOnErrorListener((player, what, extra) -> {
                            mainHandler.post(() -> {
                                if (myEpoch == audioEpoch && activeAudioCall == call) {
                                    PluginCall errCall = activeAudioCall;
                                    activeAudioCall = null;
                                    if (activeAudioTimeoutRunnable != null) {
                                        mainHandler.removeCallbacks(activeAudioTimeoutRunnable);
                                        activeAudioTimeoutRunnable = null;
                                    }
                                    try {
                                        player.release();
                                    } catch (Exception ignored) {}
                                    if (activeMediaPlayer == player) activeMediaPlayer = null;
                                    if (readyFile.exists()) readyFile.delete();
                                    if (activeAudioTempFile == readyFile) activeAudioTempFile = null;
                                    if (errCall != null) {
                                        errCall.reject("MediaPlayer error " + what + "/" + extra);
                                    }
                                }
                            });
                            return true;
                        });

                        startedMp.start();
                    } catch (Exception playErr) {
                        if (mp != null) {
                            try {
                                mp.release();
                            } catch (Exception ignored) {}
                        }
                        if (activeMediaPlayer == mp) activeMediaPlayer = null;
                        if (readyFile.exists()) readyFile.delete();
                        if (activeAudioTempFile == readyFile) activeAudioTempFile = null;
                        if (activeAudioCall == call) activeAudioCall = null;
                        call.reject("MediaPlayer playback failed: " + playErr.getMessage());
                    }
                });
            }).start();
        });
    }

    private void selectAndroidTtsVoice(TextToSpeech tts, String voiceGender, String presetTag, String speciesId) {
        if (tts == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.LOLLIPOP) return;
        try {
            Set<Voice> voices = tts.getVoices();
            if (voices == null || voices.isEmpty()) return;

            String target = voiceGender != null ? voiceGender.toLowerCase(Locale.US) : "male";
            String preset = presetTag != null ? presetTag.toLowerCase(Locale.US) : "";
            boolean wantFemale = "female".equals(target) || preset.startsWith("fem-");
            boolean wantYoung = "young".equals(target);
            boolean wantDeep = "masc-deep".equals(preset) || "beast-raw".equals(preset) || "mech-digital".equals(preset);

            List<Voice> candidates = new ArrayList<>();
            List<Integer> scores = new ArrayList<>();
            int bestScore = Integer.MIN_VALUE;

            for (Voice v : voices) {
                if (v == null || v.getLocale() == null) continue;
                String lang = v.getLocale().getLanguage();
                if (lang == null || !"en".equalsIgnoreCase(lang)) continue;

                Set<String> features = v.getFeatures();
                if (features != null) {
                    boolean notInstalled = features.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED);
                    if (!notInstalled) {
                        for (String f : features) {
                            if (f != null && f.toLowerCase(Locale.US).contains("notinstalled")) {
                                notInstalled = true;
                                break;
                            }
                        }
                    }
                    if (notInstalled) continue;
                }

                int score = 0;
                String country = v.getLocale().getCountry();
                if ("US".equalsIgnoreCase(country)) {
                    score += 8;
                } else if ("GB".equalsIgnoreCase(country) || "AU".equalsIgnoreCase(country)) {
                    score += 3;
                }

                int quality = v.getQuality();
                if (quality >= Voice.QUALITY_VERY_HIGH) {
                    score += 10;
                } else if (quality >= Voice.QUALITY_HIGH) {
                    score += 6;
                } else if (quality >= Voice.QUALITY_NORMAL) {
                    score += 2;
                } else {
                    score -= 6;
                }

                String name = v.getName() != null ? v.getName().toLowerCase(Locale.US) : "";
                boolean requiresNetwork = v.isNetworkConnectionRequired();
                boolean online = isDeviceOnline(getContext());
                if (requiresNetwork) {
                    // When online, prefer Google's natural neural -network voices over robotic offline voices
                    score += online ? 12 : -25;
                } else if (name.endsWith("-local") || name.contains("-local")) {
                    score += online ? 0 : 6;
                }

                boolean looksMale =
                    name.contains("tpd") ||
                    name.contains("iom") ||
                    name.contains("iol") ||
                    name.contains("iog") ||
                    name.contains("gbd") ||
                    name.contains("rjs") ||
                    name.contains("#male") ||
                    (name.contains("male") && !name.contains("female"));
                boolean looksFemale =
                    name.contains("sfg") ||
                    name.contains("tpf") ||
                    name.contains("iob") ||
                    name.contains("iof") ||
                    name.contains("tpc") ||
                    name.contains("gba") ||
                    name.contains("gbg") ||
                    name.contains("#female") ||
                    name.contains("female");

                if (wantFemale) {
                    if (looksFemale) score += 12;
                    else if (looksMale) score -= 10;
                } else if (wantYoung) {
                    // Young/baby Digimon use high pitch shift cleanly on bright/youthful male or neutral voices without forcing adult female voices
                    if (looksMale) score += 7;
                    else if (looksFemale) score += 2;
                    else score += 5;
                } else {
                    if (looksMale) score += 12;
                    else if (looksFemale) score -= 10;
                }

                if (wantDeep && (name.contains("iom") || name.contains("tpd") || name.contains("gbd"))) {
                    score += 2;
                } else if ("masc-energetic".equals(preset) && (name.contains("iol") || name.contains("iog") || name.contains("rjs"))) {
                    score += 2;
                } else if ("fem-bright".equals(preset) && (name.contains("sfg") || name.contains("iob") || name.contains("tpf"))) {
                    score += 2;
                } else if (("fem-warm".equals(preset) || "fem-fierce".equals(preset)) && (name.contains("tpc") || name.contains("iof") || name.contains("gba"))) {
                    score += 2;
                }

                candidates.add(v);
                scores.add(score);
                if (score > bestScore) {
                    bestScore = score;
                }
            }

            if (!candidates.isEmpty() && bestScore > -15) {
                List<Voice> topTier = new ArrayList<>();
                for (int i = 0; i < candidates.size(); i++) {
                    if (scores.get(i) >= bestScore - 2) {
                        topTier.add(candidates.get(i));
                    }
                }
                int pickIdx = 0;
                if (topTier.size() > 1 && speciesId != null && !speciesId.isEmpty()) {
                    pickIdx = Math.abs(speciesId.toLowerCase(Locale.US).hashCode()) % topTier.size();
                }
                tts.setVoice(topTier.get(pickIdx));
            }
        } catch (Exception ignored) {}
    }

    @PluginMethod
    public void speakNativeTts(PluginCall call) {
        final String text = call.getString("text", "");
        if (text == null || text.trim().isEmpty()) {
            resolveAudioCallSafely(call, false, false);
            return;
        }
        final Double pitchOpt = call.getDouble("pitch", 1.0);
        final Double rateOpt = call.getDouble("rate", 1.0);
        final Double volOpt = call.getDouble("volume", 1.0);
        final String voiceGender = call.getString("voiceGender", "male");
        final String presetTag = call.getString("presetTag", "");
        final String speciesId = call.getString("speciesId", "");
        final float pitch = (float) Math.max(0.55, Math.min(1.65, pitchOpt != null ? pitchOpt : 1.0));
        final float rate = (float) Math.max(0.7, Math.min(1.4, rateOpt != null ? rateOpt : 1.0));
        final float volume = (float) Math.max(0.2, Math.min(1.0, volOpt != null ? volOpt : 1.0));

        mainHandler.post(() -> {
            stopNativeAudioInternal();
            final long myEpoch = audioEpoch;
            activeTtsCall = call;

            ensureTtsInitialized(() -> {
                if (myEpoch != audioEpoch || activeTtsCall != call) {
                    return;
                }
                if (!ttsReady || nativeTts == null) {
                    activeTtsCall = null;
                    call.reject("Android TextToSpeech engine unavailable");
                    return;
                }
                try {
                    selectAndroidTtsVoice(nativeTts, voiceGender, presetTag, speciesId);
                    nativeTts.setPitch(pitch);
                    nativeTts.setSpeechRate(rate);
                    Bundle params = new Bundle();
                    params.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, volume);
                    params.putInt(TextToSpeech.Engine.KEY_PARAM_STREAM, AudioManager.STREAM_MUSIC);

                    final String utteranceId = "dp_tts_" + myEpoch + "_" + System.currentTimeMillis();
                    activeTtsUtteranceId = utteranceId;

                    int safetyMs = Math.min(28000, Math.max(4000, text.trim().length() * 140));
                    activeTtsTimeoutRunnable = () -> {
                        if (utteranceId.equals(activeTtsUtteranceId) && activeTtsCall == call) {
                            activeTtsUtteranceId = null;
                            activeTtsCall = null;
                            resolveAudioCallSafely(call, true, false);
                        }
                    };
                    mainHandler.postDelayed(activeTtsTimeoutRunnable, safetyMs);

                    int res = nativeTts.speak(text.trim(), TextToSpeech.QUEUE_FLUSH, params, utteranceId);
                    if (res != TextToSpeech.SUCCESS) {
                        if (activeTtsTimeoutRunnable != null) {
                            mainHandler.removeCallbacks(activeTtsTimeoutRunnable);
                            activeTtsTimeoutRunnable = null;
                        }
                        activeTtsUtteranceId = null;
                        activeTtsCall = null;
                        call.reject("Android TextToSpeech speak returned error " + res);
                    }
                } catch (Exception e) {
                    if (activeTtsTimeoutRunnable != null) {
                        mainHandler.removeCallbacks(activeTtsTimeoutRunnable);
                        activeTtsTimeoutRunnable = null;
                    }
                    activeTtsUtteranceId = null;
                    activeTtsCall = null;
                    call.reject("Android TextToSpeech error: " + e.getMessage());
                }
            });
        });
    }

    private boolean hasMicrophonePermission() {
        Context ctx = getActivity() != null ? getActivity() : getContext();
        if (ctx != null && ContextCompat.checkSelfPermission(ctx, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            return true;
        }
        return getPermissionState("microphone") == PermissionState.GRANTED;
    }

    @PluginMethod
    public void startSpeechRecognition(PluginCall call) {
        if (!hasMicrophonePermission()) {
            requestPermissionForAlias("microphone", call, "microphonePermsCallback");
            return;
        }
        beginSpeechRecognitionInternal(call);
    }

    @PermissionCallback
    private void microphonePermsCallback(PluginCall call) {
        if (call == null) return;
        if (!hasMicrophonePermission()) {
            JSObject err = new JSObject();
            err.put("code", "not-allowed");
            err.put("isPermission", true);
            err.put("message", "Microphone permission was denied. Enable Microphone in App Permissions or use text chat below.");
            notifyListeners("speechError", err);
            notifyListeners("speechEnd", new JSObject());
            call.reject("Microphone permission denied");
            return;
        }
        beginSpeechRecognitionInternal(call);
    }

    private void beginSpeechRecognitionInternal(PluginCall call) {
        final String lang = call.getString("lang", "en-US");
        mainHandler.post(() -> {
            Context ctx = getActivity() != null ? getActivity() : getContext();
            if (ctx == null) {
                call.reject("Context unavailable");
                return;
            }
            boolean available = SpeechRecognizer.isRecognitionAvailable(ctx);
            if (!available && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                try {
                    available = SpeechRecognizer.isOnDeviceRecognitionAvailable(ctx);
                } catch (Exception ignored) {}
            }
            if (!available) {
                JSObject err = new JSObject();
                err.put("code", "recognition_unavailable");
                err.put("isPermission", false);
                err.put("message", "Speech recognition service is unavailable on this device. Install or enable Google Speech Services, or use text chat below.");
                notifyListeners("speechError", err);
                notifyListeners("speechEnd", new JSObject());
                call.reject("Speech recognition unavailable");
                return;
            }

            stopNativeAudioInternal();
            speechEpoch++;
            final long myEpoch = speechEpoch;
            speechClosingByCaller = false;
            lastPartialTranscript = "";
            destroySpeechRecognizerInternal();

            try {
                final SpeechRecognizer sr = SpeechRecognizer.createSpeechRecognizer(ctx);
                activeSpeechRecognizer = sr;
                sr.setRecognitionListener(new RecognitionListener() {
                    @Override public void onReadyForSpeech(Bundle params) {}
                    @Override public void onBeginningOfSpeech() {}
                    @Override public void onRmsChanged(float rmsdB) {}
                    @Override public void onBufferReceived(byte[] buffer) {}
                    @Override public void onEndOfSpeech() {}

                    @Override
                    public void onPartialResults(Bundle partialResults) {
                        if (myEpoch != speechEpoch || speechClosingByCaller) return;
                        if (partialResults == null) return;
                        ArrayList<String> list = partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                        if (list != null && !list.isEmpty()) {
                            String text = list.get(0);
                            if (text != null && !text.trim().isEmpty()) {
                                lastPartialTranscript = text.trim();
                                JSObject evt = new JSObject();
                                evt.put("transcript", lastPartialTranscript);
                                notifyListeners("speechInterim", evt);
                            }
                        }
                    }

                    @Override
                    public void onResults(Bundle results) {
                        if (myEpoch != speechEpoch) return;
                        String finalText = "";
                        if (results != null) {
                            ArrayList<String> list = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                            if (list != null && !list.isEmpty() && list.get(0) != null) {
                                finalText = list.get(0).trim();
                            }
                        }
                        if (finalText.isEmpty() && !lastPartialTranscript.isEmpty()) {
                            finalText = lastPartialTranscript;
                        }
                        if (!finalText.isEmpty()) {
                            JSObject evt = new JSObject();
                            evt.put("transcript", finalText);
                            notifyListeners("speechFinal", evt);
                        }
                        speechEpoch++;
                        destroySpeechRecognizerInternal();
                        notifyListeners("speechEnd", new JSObject());
                    }

                    @Override
                    public void onError(int error) {
                        if (myEpoch != speechEpoch) return;
                        if (speechClosingByCaller && (error == SpeechRecognizer.ERROR_CLIENT || error == SpeechRecognizer.ERROR_NO_MATCH)) {
                            speechEpoch++;
                            destroySpeechRecognizerInternal();
                            notifyListeners("speechEnd", new JSObject());
                            return;
                        }
                        if ((error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT)
                                && lastPartialTranscript != null && !lastPartialTranscript.trim().isEmpty()) {
                            JSObject finalEvt = new JSObject();
                            finalEvt.put("transcript", lastPartialTranscript.trim());
                            notifyListeners("speechFinal", finalEvt);
                            speechEpoch++;
                            destroySpeechRecognizerInternal();
                            notifyListeners("speechEnd", new JSObject());
                            return;
                        }

                        String code = "error";
                        boolean isPermission = false;
                        String message = "Voice input hit a snag. Tap the mic to try again or type below.";
                        switch (error) {
                            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                                code = "not-allowed";
                                isPermission = true;
                                message = "Microphone permission was denied. Enable Microphone in App Permissions or use text chat below.";
                                break;
                            case SpeechRecognizer.ERROR_NO_MATCH:
                            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                                code = "no-speech";
                                message = "Didn't catch any speech — tap the mic and speak closer, or type below.";
                                break;
                            case SpeechRecognizer.ERROR_AUDIO:
                                code = "audio-capture";
                                message = "Could not capture microphone audio right now. Try again or type below.";
                                break;
                            case SpeechRecognizer.ERROR_NETWORK:
                            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                            case SpeechRecognizer.ERROR_SERVER:
                                code = "network";
                                message = "Speech recognition network error. Text chat is still available below.";
                                break;
                            case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                                code = "busy";
                                message = "Speech recognizer is busy — tap the mic to try again.";
                                break;
                            case SpeechRecognizer.ERROR_CLIENT:
                                code = "aborted";
                                message = "Voice listening stopped.";
                                break;
                            default:
                                break;
                        }

                        speechEpoch++;
                        destroySpeechRecognizerInternal();
                        JSObject err = new JSObject();
                        err.put("code", code);
                        err.put("isPermission", isPermission);
                        err.put("message", message);
                        notifyListeners("speechError", err);
                        notifyListeners("speechEnd", new JSObject());
                    }

                    @Override public void onEvent(int eventType, Bundle params) {}
                });

                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, (lang != null && !lang.trim().isEmpty()) ? lang.trim() : "en-US");
                intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
                intent.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, ctx.getPackageName());

                sr.startListening(intent);
                JSObject ret = new JSObject();
                ret.put("started", true);
                call.resolve(ret);
            } catch (Exception e) {
                speechEpoch++;
                destroySpeechRecognizerInternal();
                JSObject err = new JSObject();
                err.put("code", "error");
                err.put("isPermission", false);
                err.put("message", "Could not start voice recognition: " + (e.getMessage() != null ? e.getMessage() : "unknown error"));
                notifyListeners("speechError", err);
                notifyListeners("speechEnd", new JSObject());
                call.reject("SpeechRecognizer failed: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void stopSpeechRecognition(PluginCall call) {
        final boolean submitPartial = Boolean.TRUE.equals(call.getBoolean("submitPartial", true));
        mainHandler.post(() -> {
            if (!submitPartial) {
                speechClosingByCaller = true;
                speechEpoch++;
                destroySpeechRecognizerInternal();
                notifyListeners("speechEnd", new JSObject());
            } else if (activeSpeechRecognizer != null) {
                speechClosingByCaller = true;
                try {
                    activeSpeechRecognizer.stopListening();
                } catch (Exception ignored) {
                    if (lastPartialTranscript != null && !lastPartialTranscript.trim().isEmpty()) {
                        JSObject evt = new JSObject();
                        evt.put("transcript", lastPartialTranscript.trim());
                        notifyListeners("speechFinal", evt);
                    }
                    speechEpoch++;
                    destroySpeechRecognizerInternal();
                    notifyListeners("speechEnd", new JSObject());
                }
            }
            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);
        });
    }
}
