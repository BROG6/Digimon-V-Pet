package com.digipet.companion;

import android.Manifest;
import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.PictureInPictureParams;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import android.util.Rational;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.JSObject;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.lang.ref.WeakReference;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(
    name = "OverlayPlugin",
    permissions = {
        @Permission(
            alias = "activityRecognition",
            strings = { "android.permission.ACTIVITY_RECOGNITION" }
        )
    }
)
public class OverlayPlugin extends Plugin {
    public static volatile boolean isAppInForeground = false;
    private static WeakReference<OverlayPlugin> activeInstance = new WeakReference<>(null);

    public static void notifyOverlayStateChanged(final boolean active) {
        new Handler(Looper.getMainLooper()).post(new Runnable() {
            @Override
            public void run() {
                OverlayPlugin plugin = activeInstance.get();
                if (plugin != null) {
                    JSObject data = new JSObject();
                    data.put("active", active);
                    plugin.notifyListeners("overlayStateChanged", data);
                }
            }
        });
    }

    public static void notifyStepsUpdated(final int delta, final int todaySteps) {
        new Handler(Looper.getMainLooper()).post(new Runnable() {
            @Override
            public void run() {
                OverlayPlugin plugin = activeInstance.get();
                if (plugin != null) {
                    JSObject data = new JSObject();
                    data.put("delta", delta);
                    data.put("todaySteps", todaySteps);
                    plugin.notifyListeners("stepsUpdated", data);
                }
            }
        });
    }

    public static void notifyPedometerStateChanged(final boolean enabled) {
        new Handler(Looper.getMainLooper()).post(new Runnable() {
            @Override
            public void run() {
                OverlayPlugin plugin = activeInstance.get();
                if (plugin != null) {
                    JSObject data = new JSObject();
                    data.put("enabled", enabled);
                    plugin.notifyListeners("pedometerStateChanged", data);
                }
            }
        });
    }

    @Override
    public void load() {
        super.load();
        isAppInForeground = true;
        activeInstance = new WeakReference<>(this);
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        isAppInForeground = true;
        activeInstance = new WeakReference<>(this);
    }

    @Override
    protected void handleOnPause() {
        super.handleOnPause();
        isAppInForeground = false;
    }

    @Override
    protected void handleOnDestroy() {
        super.handleOnDestroy();
        isAppInForeground = false;
        activeInstance.clear();
    }

    private long readLongOption(PluginCall call, String key, long fallback) {
        if (call == null || call.getData() == null || !call.getData().has(key)) {
            return fallback;
        }
        Object val = call.getData().opt(key);
        if (val == null || val == org.json.JSONObject.NULL) {
            return fallback;
        }
        if (val instanceof Number) {
            return ((Number) val).longValue();
        }
        try {
            return Long.parseLong(String.valueOf(val).trim());
        } catch (Exception ignored) {
            return fallback;
        }
    }

    private int readIntOption(PluginCall call, String key, int fallback) {
        if (call == null || call.getData() == null || !call.getData().has(key)) {
            return fallback;
        }
        Object val = call.getData().opt(key);
        if (val == null || val == org.json.JSONObject.NULL) {
            return fallback;
        }
        if (val instanceof Number) {
            return (int) Math.round(((Number) val).doubleValue());
        }
        try {
            return (int) Math.round(Double.parseDouble(String.valueOf(val).trim()));
        } catch (Exception ignored) {
            return fallback;
        }
    }

    private double readDoubleOption(PluginCall call, String key, double fallback) {
        if (call == null || call.getData() == null || !call.getData().has(key)) {
            return fallback;
        }
        Object val = call.getData().opt(key);
        if (val == null || val == org.json.JSONObject.NULL) {
            return fallback;
        }
        if (val instanceof Number) {
            return ((Number) val).doubleValue();
        }
        try {
            return Double.parseDouble(String.valueOf(val).trim());
        } catch (Exception ignored) {
            return fallback;
        }
    }

    @PluginMethod
    public void checkPermission(PluginCall call) {
        JSObject ret = new JSObject();
        boolean granted = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Context ctx = getActivity() != null ? getActivity() : getContext();
            granted = Settings.canDrawOverlays(ctx);
        }
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        Context ctx = getActivity() != null ? getActivity() : getContext();
        boolean prompted = false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                Intent intent = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION);
                intent.setData(Uri.parse("package:" + ctx.getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                if (getActivity() != null) {
                    getActivity().startActivity(intent);
                } else {
                    ctx.startActivity(intent);
                }
                prompted = true;
            } catch (Exception e) {
                try {
                    Intent fallbackIntent = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION);
                    fallbackIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    if (getActivity() != null) {
                        getActivity().startActivity(fallbackIntent);
                    } else {
                        ctx.startActivity(fallbackIntent);
                    }
                    prompted = true;
                } catch (Exception ex) {
                    call.reject("Could not open overlay permission settings: " + ex.getMessage());
                    return;
                }
            }
        }
        JSObject ret = new JSObject();
        ret.put("success", true);
        ret.put("prompted", prompted);
        call.resolve(ret);
    }

    @PluginMethod
    public void startOverlay(PluginCall call) {
        Context ctx = getActivity() != null ? getActivity() : getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(ctx)) {
            if (Boolean.TRUE.equals(call.getBoolean("promptPermission", false))) {
                requestPermission(call);
            } else {
                call.reject("Display over other apps permission not granted");
            }
            return;
        }

        String speciesName = call.getString("speciesName", "Agumon");
        String spriteUrl = call.getString("spriteUrl", "file:///android_asset/public/assets/digidestined/agumon.webp");
        if (spriteUrl != null && spriteUrl.contains("assets/digidestined/") && spriteUrl.endsWith(".png")) {
            spriteUrl = spriteUrl.substring(0, spriteUrl.length() - 4) + ".webp";
        }
        Integer sheetWidth = call.getInt("sheetWidth", 200);
        Integer sheetHeight = call.getInt("sheetHeight", 200);
        Integer stageWidth = call.getInt("stageWidth", 0);
        Integer stageHeight = call.getInt("stageHeight", 0);
        Integer groundOffset = call.getInt("groundOffset", 0);
        String standingFramesJson = call.getString("standingFramesJson", "[]");
        String walkingFramesJson = call.getString("walkingFramesJson", "[]");
        String sleepingFramesJson = call.getString("sleepingFramesJson", "[]");
        String eatingFramesJson = call.getString("eatingFramesJson", "[]");
        String faintFramesJson = call.getString("faintFramesJson", "[]");
        String quotesJson = call.getString("quotesJson", "[]");
        Integer frameX = call.getInt("frameX", 2);
        Integer frameY = call.getInt("frameY", 2);
        Integer frameW = call.getInt("frameW", 48);
        Integer frameH = call.getInt("frameH", 48);
        Integer frameRotate = call.getInt("frameRotate", 0);
        Boolean isFlying = call.getBoolean("isFlying", false);
        Boolean isSleeping = call.getBoolean("isSleeping", false);
        String gridRowRatiosJson = call.getString("gridRowRatiosJson", "[0.365,0.497,0.629,0.76,0.92]");
        Integer previewRowIndex = call.getInt("previewRowIndex", -1);
        int hunger = readIntOption(call, "hunger", 75);
        int happiness = readIntOption(call, "happiness", 80);
        int energy = readIntOption(call, "energy", 80);
        int poopCount = readIntOption(call, "poopCount", 0);
        boolean isSick = Boolean.TRUE.equals(call.getBoolean("isSick", false));
        boolean isSleepy = Boolean.TRUE.equals(call.getBoolean("isSleepy", false));
        boolean isInjured = Boolean.TRUE.equals(call.getBoolean("isInjured", false));
        boolean canEvolve = Boolean.TRUE.equals(call.getBoolean("canEvolve", false));
        int strength = readIntOption(call, "strength", 50);
        int weight = readIntOption(call, "weight", 20);
        int battlesWon = readIntOption(call, "battlesWon", 0);
        int battlesTotal = readIntOption(call, "battlesTotal", 0);
        int careMistakes = readIntOption(call, "careMistakes", 0);
        int bigMeatStock = readIntOption(call, "bigMeatStock", -1);
        int sirloinStock = readIntOption(call, "sirloinStock", -1);
        int mushroomStock = readIntOption(call, "mushroomStock", -1);
        int berryStock = readIntOption(call, "berryStock", -1);
        int carrotStock = readIntOption(call, "carrotStock", -1);
        int broccoliStock = readIntOption(call, "broccoliStock", -1);
        int bananaStock = readIntOption(call, "bananaStock", -1);
        int melonStock = readIntOption(call, "melonStock", -1);
        int fishStock = readIntOption(call, "fishStock", -1);
        String lastFedFood = normalizeFoodKind(call.getString("lastFedFood", "meat"));
        int vitaminStock = readIntOption(call, "vitaminStock", -1);
        String stage = call.getString("stage", "rookie");
        Boolean isFrozen = call.getBoolean("isFrozen", false);
        long hungerHeartMs = readLongOption(call, "hungerHeartMsStr", 3600000L);
        long lastHungerDropAtMs = readLongOption(call, "lastHungerDropAtMsStr", System.currentTimeMillis());
        if (lastHungerDropAtMs <= 0L) {
            lastHungerDropAtMs = System.currentTimeMillis();
        }
        long poopIntervalMs = readLongOption(call, "poopIntervalMsStr", 3600000L);
        long lastPoopAtMs = readLongOption(call, "lastPoopAtMsStr", System.currentTimeMillis());
        if (lastPoopAtMs <= 0L) {
            lastPoopAtMs = System.currentTimeMillis();
        }
        String evolvedMessage = call.getString("evolvedMessage", "");
        String nextEvoTriggerMsStr = call.getString("nextEvoTriggerMsStr", "0");
        String nextEvoPayloadJson = call.getString("nextEvoPayloadJson", "");
        String sleepWakeAtMsStr = call.getString("sleepWakeAtMsStr", "0");
        String speciesId = call.getString("speciesId", "");
        String attribute = call.getString("attribute", "Free");
        String speciesType = call.getString("speciesType", "Digital Monster");
        String description = call.getString("description", "");
        String signatureMove = call.getString("signatureMove", "");
        String crestName = call.getString("crestName", "");
        String tamerName = call.getString("tamerName", "");
        String playerName = call.getString("playerName", "");
        String tamerProfileJson = call.getString("tamerProfileJson", "");
        String talkEndpointsJson = call.getString("talkEndpointsJson", "[]");
        String speakEndpointsJson = call.getString("speakEndpointsJson", "[]");
        String voicePresetTag = call.getString("voicePresetTag", "");
        String neuralVoiceName = call.getString("neuralVoiceName", "");
        String neuralVoiceStyle = call.getString("neuralVoiceStyle", "");
        double voicePitch = readDoubleOption(call, "voicePitch", 1.0);
        double voiceRate = readDoubleOption(call, "voiceRate", 1.0);
        double neuralPlaybackRate = readDoubleOption(call, "neuralPlaybackRate", 1.0);
        double neuralPlaybackPitch = readDoubleOption(call, "neuralPlaybackPitch", 1.0);
        String voiceGender = call.getString("voiceGender", "male");
        boolean hasSoundMuted = call.getData() != null && call.getData().has("soundMuted");
        boolean soundMuted = Boolean.TRUE.equals(call.getBoolean("soundMuted", false));
        boolean hasOverlayScale = call.getData() != null && call.getData().has("overlayScale");
        double overlayScale = readDoubleOption(call, "overlayScale", 0.85);
        if (overlayScale < 0.45) overlayScale = 0.45;
        if (overlayScale > 1.35) overlayScale = 1.35;
        boolean enterFromEdge = Boolean.TRUE.equals(call.getBoolean("enterFromEdge", false));
        boolean enterFromLeft = !Boolean.FALSE.equals(call.getBoolean("enterFromLeft", true));
        int playerMaxHp = readIntOption(call, "playerMaxHp", 0);
        int playerHp = readIntOption(call, "playerHp", 0);
        int playerOffense = readIntOption(call, "playerOffense", 0);
        int playerDefense = readIntOption(call, "playerDefense", 0);
        int playerSpeed = readIntOption(call, "playerSpeed", 0);
        String playerMoveName = call.getString("playerMoveName", "Digi-Strike");
        int playerMovePower = readIntOption(call, "playerMovePower", 48);
        String playerMoveElement = call.getString("playerMoveElement", "neutral");
        String playerElement = call.getString("playerElement", "neutral");
        double playerCritBonus = readDoubleOption(call, "playerCritBonus", 0.0);
        double playerLifestealPct = readDoubleOption(call, "playerLifestealPct", 0.0);
        double playerBitsMult = readDoubleOption(call, "playerBitsMult", 1.0);
        String invasionPoolJson = call.getString("invasionPoolJson", "[]");
        int recoverySmallStock = readIntOption(call, "recoverySmallStock", -1);
        int recoveryMediumStock = readIntOption(call, "recoveryMediumStock", -1);
        int recoveryLargeStock = readIntOption(call, "recoveryLargeStock", -1);
        int recoveryMaxStock = readIntOption(call, "recoveryMaxStock", -1);

        android.content.SharedPreferences syncPrefs = ctx.getSharedPreferences("digipet_overlay_sync", Context.MODE_PRIVATE);
        int pendingMeat = Math.max(0, syncPrefs.getInt("pendingMeatUsed", 0));
        int pendingSirloin = Math.max(0, syncPrefs.getInt("pendingSirloinUsed", 0));
        int pendingMushroom = Math.max(0, syncPrefs.getInt("pendingMushroomUsed", 0));
        int pendingBerry = Math.max(0, syncPrefs.getInt("pendingBerryUsed", 0));
        int pendingCarrot = Math.max(0, syncPrefs.getInt("pendingCarrotUsed", 0));
        int pendingBroccoli = Math.max(0, syncPrefs.getInt("pendingBroccoliUsed", 0));
        int pendingBanana = Math.max(0, syncPrefs.getInt("pendingBananaUsed", 0));
        int pendingMelon = Math.max(0, syncPrefs.getInt("pendingMelonUsed", 0));
        int pendingFish = Math.max(0, syncPrefs.getInt("pendingFishUsed", 0));
        int pendingVit = Math.max(0, syncPrefs.getInt("pendingVitUsed", 0));
        int pendingVitOveruse = Math.max(0, syncPrefs.getInt("pendingVitOveruseCount", 0));
        int pendingPraise = Math.max(0, syncPrefs.getInt("pendingPraiseCount", 0));
        long lastOverlayMeatAtMs = syncPrefs.getLong("lastOverlayMeatAtMs", 0L);
        boolean pendingPoopCleaned = syncPrefs.getBoolean("pendingPoopCleaned", false);
        long lastOverlayPoopCleanAtMs = syncPrefs.getLong("lastOverlayPoopCleanAtMs", 0L);
        String pendingVitTimestampsJson = syncPrefs.getString("pendingVitTimestampsJson", "[]");

        if (bigMeatStock < 0) {
            bigMeatStock = Math.max(0, syncPrefs.getInt("lastKnownMeatStock", 0) - pendingMeat);
        } else {
            bigMeatStock = Math.max(0, bigMeatStock - pendingMeat);
        }
        if (sirloinStock < 0) {
            sirloinStock = Math.max(0, syncPrefs.getInt("lastKnownSirloinStock", 0) - pendingSirloin);
        } else {
            sirloinStock = Math.max(0, sirloinStock - pendingSirloin);
        }
        if (mushroomStock < 0) {
            mushroomStock = Math.max(0, syncPrefs.getInt("lastKnownMushroomStock", 0) - pendingMushroom);
        } else {
            mushroomStock = Math.max(0, mushroomStock - pendingMushroom);
        }
        if (berryStock < 0) {
            berryStock = Math.max(0, syncPrefs.getInt("lastKnownBerryStock", 0) - pendingBerry);
        } else {
            berryStock = Math.max(0, berryStock - pendingBerry);
        }
        if (carrotStock < 0) {
            carrotStock = Math.max(0, syncPrefs.getInt("lastKnownCarrotStock", 0) - pendingCarrot);
        } else {
            carrotStock = Math.max(0, carrotStock - pendingCarrot);
        }
        if (broccoliStock < 0) {
            broccoliStock = Math.max(0, syncPrefs.getInt("lastKnownBroccoliStock", 0) - pendingBroccoli);
        } else {
            broccoliStock = Math.max(0, broccoliStock - pendingBroccoli);
        }
        if (bananaStock < 0) {
            bananaStock = Math.max(0, syncPrefs.getInt("lastKnownBananaStock", 0) - pendingBanana);
        } else {
            bananaStock = Math.max(0, bananaStock - pendingBanana);
        }
        if (melonStock < 0) {
            melonStock = Math.max(0, syncPrefs.getInt("lastKnownMelonStock", 0) - pendingMelon);
        } else {
            melonStock = Math.max(0, melonStock - pendingMelon);
        }
        if (fishStock < 0) {
            fishStock = Math.max(0, syncPrefs.getInt("lastKnownFishStock", 0) - pendingFish);
        } else {
            fishStock = Math.max(0, fishStock - pendingFish);
        }
        if (vitaminStock < 0) {
            vitaminStock = Math.max(0, syncPrefs.getInt("lastKnownVitStock", 0) - pendingVit);
        } else {
            vitaminStock = Math.max(0, vitaminStock - pendingVit);
        }
        int pendingRecSmall = Math.max(0, syncPrefs.getInt("pendingRecoverySmallUsed", 0));
        int pendingRecMed = Math.max(0, syncPrefs.getInt("pendingRecoveryMediumUsed", 0));
        int pendingRecLarge = Math.max(0, syncPrefs.getInt("pendingRecoveryLargeUsed", 0));
        int pendingRecMax = Math.max(0, syncPrefs.getInt("pendingRecoveryMaxUsed", 0));
        if (recoverySmallStock < 0) {
            recoverySmallStock = Math.max(0, syncPrefs.getInt("lastKnownRecoverySmallStock", 0) - pendingRecSmall);
        } else {
            recoverySmallStock = Math.max(0, recoverySmallStock - pendingRecSmall);
        }
        if (recoveryMediumStock < 0) {
            recoveryMediumStock = Math.max(0, syncPrefs.getInt("lastKnownRecoveryMediumStock", 0) - pendingRecMed);
        } else {
            recoveryMediumStock = Math.max(0, recoveryMediumStock - pendingRecMed);
        }
        if (recoveryLargeStock < 0) {
            recoveryLargeStock = Math.max(0, syncPrefs.getInt("lastKnownRecoveryLargeStock", 0) - pendingRecLarge);
        } else {
            recoveryLargeStock = Math.max(0, recoveryLargeStock - pendingRecLarge);
        }
        if (recoveryMaxStock < 0) {
            recoveryMaxStock = Math.max(0, syncPrefs.getInt("lastKnownRecoveryMaxStock", 0) - pendingRecMax);
        } else {
            recoveryMaxStock = Math.max(0, recoveryMaxStock - pendingRecMax);
        }

        int totalPendingFood = pendingMeat + pendingSirloin + pendingMushroom + pendingBerry
            + pendingCarrot + pendingBroccoli + pendingBanana + pendingMelon + pendingFish;
        if (totalPendingFood > 0) {
            hunger = Math.min(100, hunger
                + pendingMeat * 25
                + pendingSirloin * 50
                + pendingMushroom * 18
                + pendingBerry * 12
                + pendingCarrot * 14
                + pendingBroccoli * 16
                + pendingBanana * 14
                + pendingMelon * 15
                + pendingFish * 30);
            int energyGain = pendingMushroom * 15
                + pendingCarrot * 8
                + pendingBroccoli * 12
                + pendingBanana * 14
                + pendingMelon * 8
                + pendingFish * 10;
            if (energyGain > 0) {
                energy = Math.min(100, energy + energyGain);
            }
            if (lastOverlayMeatAtMs > lastHungerDropAtMs) {
                lastHungerDropAtMs = lastOverlayMeatAtMs;
            }
        }
        if (pendingVit > 0) {
            energy = Math.min(100, energy + pendingVit * 5);
            if (pendingVitOveruse > 0) {
                isSick = true;
            } else {
                isSick = false;
            }
        }
        if (pendingPoopCleaned) {
            poopCount = 0;
            if (lastOverlayPoopCleanAtMs > lastPoopAtMs) {
                lastPoopAtMs = lastOverlayPoopCleanAtMs;
            }
        }
        if (totalPendingFood > 0 || pendingVitOveruse > 0 || pendingPraise > 0 || pendingPoopCleaned) {
            int happyGain = pendingMeat * 10
                + pendingSirloin * 20
                + pendingBerry * 20
                + pendingCarrot * 12
                + pendingBroccoli * 6
                + pendingBanana * 16
                + pendingMelon * 24
                + pendingFish * 18
                + pendingPraise * 15
                + (pendingPoopCleaned ? 5 : 0);
            int happyLoss = pendingVitOveruse * 25;
            happiness = Math.max(0, Math.min(100, happiness + happyGain - happyLoss));
        }

        String mergedVitHistoryJson = mergeVitaminHistoryJson(
            tamerProfileJson,
            pendingVitTimestampsJson,
            System.currentTimeMillis()
        );

        android.content.SharedPreferences.Editor prefEd = syncPrefs.edit()
            .putInt("lastKnownHunger", hunger)
            .putInt("lastKnownHappiness", happiness)
            .putInt("lastKnownEnergy", energy)
            .putInt("lastKnownPoopCount", poopCount)
            .putBoolean("lastKnownIsSick", isSick)
            .putBoolean("lastKnownIsSleepy", isSleepy)
            .putBoolean("lastKnownIsInjured", isInjured)
            .putBoolean("lastKnownCanEvolve", canEvolve)
            .putInt("lastKnownMeatStock", bigMeatStock)
            .putInt("lastKnownSirloinStock", sirloinStock)
            .putInt("lastKnownMushroomStock", mushroomStock)
            .putInt("lastKnownBerryStock", berryStock)
            .putInt("lastKnownCarrotStock", carrotStock)
            .putInt("lastKnownBroccoliStock", broccoliStock)
            .putInt("lastKnownBananaStock", bananaStock)
            .putInt("lastKnownMelonStock", melonStock)
            .putInt("lastKnownFishStock", fishStock)
            .putString("activeFoodKind", lastFedFood)
            .putInt("lastKnownVitStock", vitaminStock)
            .putInt("lastKnownRecoverySmallStock", recoverySmallStock)
            .putInt("lastKnownRecoveryMediumStock", recoveryMediumStock)
            .putInt("lastKnownRecoveryLargeStock", recoveryLargeStock)
            .putInt("lastKnownRecoveryMaxStock", recoveryMaxStock)
            .putString("lastKnownVitHistoryJson", mergedVitHistoryJson)
            .putString("petStage", stage != null ? stage : "rookie")
            .putBoolean("isPetFrozen", isFrozen != null ? isFrozen : false)
            .putLong("hungerHeartMs", hungerHeartMs)
            .putLong("lastHungerDropAtMs", lastHungerDropAtMs)
            .putLong("poopIntervalMs", poopIntervalMs)
            .putLong("lastPoopAtMs", lastPoopAtMs);
        if (hasSoundMuted) {
            prefEd.putBoolean("soundMuted", soundMuted);
        }
        if (hasOverlayScale) {
            prefEd.putFloat("overlayScale", (float) overlayScale);
        }
        prefEd.apply();

        Intent serviceIntent = new Intent(ctx, FloatingPetService.class);
        serviceIntent.putExtra("speciesName", speciesName);
        serviceIntent.putExtra("speciesId", speciesId != null ? speciesId : "");
        serviceIntent.putExtra("attribute", attribute != null ? attribute : "Free");
        serviceIntent.putExtra("speciesType", speciesType != null ? speciesType : "Digital Monster");
        serviceIntent.putExtra("description", description != null ? description : "");
        serviceIntent.putExtra("signatureMove", signatureMove != null ? signatureMove : "");
        serviceIntent.putExtra("crestName", crestName != null ? crestName : "");
        serviceIntent.putExtra("tamerName", tamerName != null ? tamerName : "");
        serviceIntent.putExtra("playerName", playerName != null ? playerName : "");
        serviceIntent.putExtra("tamerProfileJson", tamerProfileJson != null ? tamerProfileJson : "");
        serviceIntent.putExtra("talkEndpointsJson", talkEndpointsJson != null ? talkEndpointsJson : "[]");
        serviceIntent.putExtra("speakEndpointsJson", speakEndpointsJson != null ? speakEndpointsJson : "[]");
        serviceIntent.putExtra("voicePresetTag", voicePresetTag != null ? voicePresetTag : "");
        serviceIntent.putExtra("neuralVoiceName", neuralVoiceName != null ? neuralVoiceName : "");
        serviceIntent.putExtra("neuralVoiceStyle", neuralVoiceStyle != null ? neuralVoiceStyle : "");
        serviceIntent.putExtra("voicePitch", (float) voicePitch);
        serviceIntent.putExtra("voiceRate", (float) voiceRate);
        serviceIntent.putExtra("neuralPlaybackRate", (float) neuralPlaybackRate);
        serviceIntent.putExtra("neuralPlaybackPitch", (float) neuralPlaybackPitch);
        serviceIntent.putExtra("voiceGender", voiceGender != null ? voiceGender : "male");
        serviceIntent.putExtra("spriteUrl", spriteUrl);
        serviceIntent.putExtra("sheetWidth", sheetWidth);
        serviceIntent.putExtra("sheetHeight", sheetHeight);
        serviceIntent.putExtra("stageWidth", stageWidth);
        serviceIntent.putExtra("stageHeight", stageHeight);
        serviceIntent.putExtra("groundOffset", groundOffset);
        serviceIntent.putExtra("standingFramesJson", standingFramesJson);
        serviceIntent.putExtra("walkingFramesJson", walkingFramesJson);
        serviceIntent.putExtra("sleepingFramesJson", sleepingFramesJson);
        serviceIntent.putExtra("eatingFramesJson", eatingFramesJson);
        serviceIntent.putExtra("faintFramesJson", faintFramesJson);
        serviceIntent.putExtra("quotesJson", quotesJson);
        serviceIntent.putExtra("frameX", frameX);
        serviceIntent.putExtra("frameY", frameY);
        serviceIntent.putExtra("frameW", frameW);
        serviceIntent.putExtra("frameH", frameH);
        serviceIntent.putExtra("frameRotate", frameRotate);
        serviceIntent.putExtra("isFlying", isFlying != null ? isFlying : false);
        serviceIntent.putExtra("isSleeping", isSleeping != null ? isSleeping : false);
        serviceIntent.putExtra("gridRowRatiosJson", gridRowRatiosJson);
        serviceIntent.putExtra("previewRowIndex", previewRowIndex != null ? previewRowIndex : -1);
        serviceIntent.putExtra("hunger", hunger);
        serviceIntent.putExtra("happiness", happiness);
        serviceIntent.putExtra("energy", energy);
        serviceIntent.putExtra("poopCount", poopCount);
        serviceIntent.putExtra("isSick", isSick);
        serviceIntent.putExtra("isSleepy", isSleepy);
        serviceIntent.putExtra("isInjured", isInjured);
        serviceIntent.putExtra("canEvolve", canEvolve);
        serviceIntent.putExtra("strength", strength);
        serviceIntent.putExtra("weight", weight);
        serviceIntent.putExtra("battlesWon", battlesWon);
        serviceIntent.putExtra("battlesTotal", battlesTotal);
        serviceIntent.putExtra("careMistakes", careMistakes);
        serviceIntent.putExtra("bigMeatStock", bigMeatStock);
        serviceIntent.putExtra("sirloinStock", sirloinStock);
        serviceIntent.putExtra("mushroomStock", mushroomStock);
        serviceIntent.putExtra("berryStock", berryStock);
        serviceIntent.putExtra("carrotStock", carrotStock);
        serviceIntent.putExtra("broccoliStock", broccoliStock);
        serviceIntent.putExtra("bananaStock", bananaStock);
        serviceIntent.putExtra("melonStock", melonStock);
        serviceIntent.putExtra("fishStock", fishStock);
        serviceIntent.putExtra("lastFedFood", lastFedFood);
        serviceIntent.putExtra("vitaminStock", vitaminStock);
        serviceIntent.putExtra("stage", stage != null ? stage : "rookie");
        serviceIntent.putExtra("isFrozen", isFrozen != null ? isFrozen : false);
        serviceIntent.putExtra("hungerHeartMs", hungerHeartMs);
        serviceIntent.putExtra("lastHungerDropAtMs", lastHungerDropAtMs);
        serviceIntent.putExtra("poopIntervalMs", poopIntervalMs);
        serviceIntent.putExtra("lastPoopAtMs", lastPoopAtMs);
        serviceIntent.putExtra("evolvedMessage", evolvedMessage != null ? evolvedMessage : "");
        serviceIntent.putExtra("nextEvoTriggerMsStr", nextEvoTriggerMsStr != null ? nextEvoTriggerMsStr : "0");
        serviceIntent.putExtra("nextEvoPayloadJson", nextEvoPayloadJson != null ? nextEvoPayloadJson : "");
        serviceIntent.putExtra("sleepWakeAtMsStr", sleepWakeAtMsStr != null ? sleepWakeAtMsStr : "0");
        serviceIntent.putExtra("enterFromEdge", enterFromEdge);
        serviceIntent.putExtra("enterFromLeft", enterFromLeft);
        if (hasOverlayScale) {
            serviceIntent.putExtra("overlayScale", (float) overlayScale);
        }
        serviceIntent.putExtra("playerMaxHp", playerMaxHp);
        serviceIntent.putExtra("playerHp", playerHp);
        serviceIntent.putExtra("playerOffense", playerOffense);
        serviceIntent.putExtra("playerDefense", playerDefense);
        serviceIntent.putExtra("playerSpeed", playerSpeed);
        serviceIntent.putExtra("playerMoveName", playerMoveName != null ? playerMoveName : "Digi-Strike");
        serviceIntent.putExtra("playerMovePower", playerMovePower);
        serviceIntent.putExtra("playerMoveElement", playerMoveElement != null ? playerMoveElement : "neutral");
        serviceIntent.putExtra("playerElement", playerElement != null ? playerElement : "neutral");
        serviceIntent.putExtra("playerCritBonus", (float) playerCritBonus);
        serviceIntent.putExtra("playerLifestealPct", (float) playerLifestealPct);
        serviceIntent.putExtra("playerBitsMult", (float) playerBitsMult);
        serviceIntent.putExtra("invasionPoolJson", invasionPoolJson != null ? invasionPoolJson : "[]");
        serviceIntent.putExtra("recoverySmallStock", recoverySmallStock);
        serviceIntent.putExtra("recoveryMediumStock", recoveryMediumStock);
        serviceIntent.putExtra("recoveryLargeStock", recoveryLargeStock);
        serviceIntent.putExtra("recoveryMaxStock", recoveryMaxStock);

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ctx.startForegroundService(serviceIntent);
            } else {
                ctx.startService(serviceIntent);
            }
        } catch (Exception ex) {
            call.reject("Failed to start overlay service: " + ex.getMessage());
            return;
        }

        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void stopOverlay(PluginCall call) {
        Context ctx = getActivity() != null ? getActivity() : getContext();
        ctx.getSharedPreferences("digipet_overlay_sync", Context.MODE_PRIVATE)
            .edit()
            .putBoolean("overlayShouldRun", false)
            .apply();
        Intent serviceIntent = new Intent(ctx, FloatingPetService.class);
        ctx.stopService(serviceIntent);

        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void departForBattle(PluginCall call) {
        Context ctx = getActivity() != null ? getActivity() : getContext();
        if (!FloatingPetService.isRunning) {
            JSObject ret = new JSObject();
            ret.put("started", false);
            call.resolve(ret);
            return;
        }
        String reason = call.getString("reason", "battle");
        Intent serviceIntent = new Intent(ctx, FloatingPetService.class);
        serviceIntent.setAction("DEPART_BATTLE");
        serviceIntent.putExtra("reason", reason != null ? reason : "battle");
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ctx.startForegroundService(serviceIntent);
            } else {
                ctx.startService(serviceIntent);
            }
            JSObject ret = new JSObject();
            ret.put("started", true);
            call.resolve(ret);
        } catch (Exception e) {
            ctx.stopService(new Intent(ctx, FloatingPetService.class));
            JSObject ret = new JSObject();
            ret.put("started", false);
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void isOverlayActive(PluginCall call) {
        Context ctx = getActivity() != null ? getActivity() : getContext();
        boolean granted = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            granted = Settings.canDrawOverlays(ctx);
        }
        JSObject ret = new JSObject();
        ret.put("active", FloatingPetService.isRunning);
        ret.put("permissionGranted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void consumePendingEvolution(PluginCall call) {
        Context ctx = getActivity() != null ? getActivity() : getContext();
        android.content.SharedPreferences prefs = ctx.getSharedPreferences("digipet_overlay_sync", Context.MODE_PRIVATE);
        String speciesId = prefs.getString("pendingSpeciesId", null);
        long evolvedAt = prefs.getLong("pendingEvolvedAt", 0L);
        if (speciesId != null && !speciesId.isEmpty()) {
            prefs.edit().remove("pendingSpeciesId").remove("pendingEvolvedAt").apply();
        }
        JSObject ret = new JSObject();
        ret.put("speciesId", speciesId);
        ret.put("evolvedAt", evolvedAt);
        call.resolve(ret);
    }

    @PluginMethod
    public void consumePendingCareActions(PluginCall call) {
        Context ctx = getActivity() != null ? getActivity() : getContext();
        android.content.SharedPreferences prefs = ctx.getSharedPreferences("digipet_overlay_sync", Context.MODE_PRIVATE);
        int meatUsed = prefs.getInt("pendingMeatUsed", 0);
        int sirloinUsed = prefs.getInt("pendingSirloinUsed", 0);
        int mushroomUsed = prefs.getInt("pendingMushroomUsed", 0);
        int berryUsed = prefs.getInt("pendingBerryUsed", 0);
        int carrotUsed = prefs.getInt("pendingCarrotUsed", 0);
        int broccoliUsed = prefs.getInt("pendingBroccoliUsed", 0);
        int bananaUsed = prefs.getInt("pendingBananaUsed", 0);
        int melonUsed = prefs.getInt("pendingMelonUsed", 0);
        int fishUsed = prefs.getInt("pendingFishUsed", 0);
        int vitUsed = prefs.getInt("pendingVitUsed", 0);
        int vitHealCount = prefs.getInt("pendingVitHealCount", 0);
        String vitTimestampsJson = prefs.getString("pendingVitTimestampsJson", "[]");
        boolean hasVitTimestamps = vitTimestampsJson != null && !vitTimestampsJson.isEmpty() && !"[]".equals(vitTimestampsJson);
        int praiseCount = prefs.getInt("pendingPraiseCount", 0);
        int ballPlayCount = prefs.getInt("pendingBallPlayCount", 0);
        int rubCount = prefs.getInt("pendingRubCount", 0);
        long lastMeatAtMs = prefs.getLong("lastOverlayMeatAtMs", 0L);
        boolean poopCleaned = prefs.getBoolean("pendingPoopCleaned", false);
        int poopCleanCount = prefs.getInt("pendingPoopCleanCount", poopCleaned ? 1 : 0);
        long lastPoopCleanedAtMs = prefs.getLong("lastOverlayPoopCleanAtMs", 0L);
        String pendingUserChatJson = prefs.getString("pendingUserChatJson", "");
        boolean hasChat = pendingUserChatJson != null && !pendingUserChatJson.isEmpty();
        String pendingInvasionsJson = prefs.getString("pendingInvasionsJson", "[]");
        boolean hasInvasions = pendingInvasionsJson != null && !pendingInvasionsJson.isEmpty() && !"[]".equals(pendingInvasionsJson);
        int recoverySmallUsed = prefs.getInt("pendingRecoverySmallUsed", 0);
        int recoveryMediumUsed = prefs.getInt("pendingRecoveryMediumUsed", 0);
        int recoveryLargeUsed = prefs.getInt("pendingRecoveryLargeUsed", 0);
        int recoveryMaxUsed = prefs.getInt("pendingRecoveryMaxUsed", 0);
        if (
            meatUsed != 0 ||
            sirloinUsed != 0 ||
            mushroomUsed != 0 ||
            berryUsed != 0 ||
            carrotUsed != 0 ||
            broccoliUsed != 0 ||
            bananaUsed != 0 ||
            melonUsed != 0 ||
            fishUsed != 0 ||
            vitUsed != 0 ||
            vitHealCount != 0 ||
            hasVitTimestamps ||
            praiseCount != 0 ||
            ballPlayCount != 0 ||
            rubCount != 0 ||
            lastMeatAtMs != 0L ||
            poopCleaned ||
            poopCleanCount != 0 ||
            lastPoopCleanedAtMs != 0L ||
            hasChat ||
            hasInvasions ||
            recoverySmallUsed != 0 ||
            recoveryMediumUsed != 0 ||
            recoveryLargeUsed != 0 ||
            recoveryMaxUsed != 0
        ) {
            prefs.edit()
                .remove("pendingMeatUsed")
                .remove("pendingSirloinUsed")
                .remove("pendingMushroomUsed")
                .remove("pendingBerryUsed")
                .remove("pendingCarrotUsed")
                .remove("pendingBroccoliUsed")
                .remove("pendingBananaUsed")
                .remove("pendingMelonUsed")
                .remove("pendingFishUsed")
                .remove("pendingVitUsed")
                .remove("pendingVitHealCount")
                .remove("pendingVitOveruseCount")
                .remove("pendingVitTimestampsJson")
                .remove("pendingPraiseCount")
                .remove("pendingBallPlayCount")
                .remove("pendingRubCount")
                .remove("lastOverlayMeatAtMs")
                .remove("pendingPoopCleaned")
                .remove("pendingPoopCleanCount")
                .remove("lastOverlayPoopCleanAtMs")
                .remove("pendingUserChatJson")
                .remove("pendingInvasionsJson")
                .remove("pendingRecoverySmallUsed")
                .remove("pendingRecoveryMediumUsed")
                .remove("pendingRecoveryLargeUsed")
                .remove("pendingRecoveryMaxUsed")
                .apply();
        }
        JSObject ret = new JSObject();
        ret.put("meatUsed", meatUsed);
        ret.put("sirloinUsed", sirloinUsed);
        ret.put("mushroomUsed", mushroomUsed);
        ret.put("berryUsed", berryUsed);
        ret.put("carrotUsed", carrotUsed);
        ret.put("broccoliUsed", broccoliUsed);
        ret.put("bananaUsed", bananaUsed);
        ret.put("melonUsed", melonUsed);
        ret.put("fishUsed", fishUsed);
        ret.put("vitUsed", vitUsed);
        ret.put("vitHealCount", vitHealCount);
        ret.put("vitTimestampsJson", hasVitTimestamps ? vitTimestampsJson : "[]");
        ret.put("praiseCount", praiseCount);
        ret.put("ballPlayCount", ballPlayCount);
        ret.put("rubCount", rubCount);
        ret.put("lastMeatAtMs", lastMeatAtMs);
        ret.put("poopCleaned", poopCleaned);
        ret.put("poopCleanCount", poopCleanCount);
        ret.put("lastPoopCleanedAtMs", lastPoopCleanedAtMs);
        ret.put("pendingUserMessagesJson", hasChat ? pendingUserChatJson : "[]");
        ret.put("pendingInvasionsJson", hasInvasions ? pendingInvasionsJson : "[]");
        ret.put("recoverySmallUsed", recoverySmallUsed);
        ret.put("recoveryMediumUsed", recoveryMediumUsed);
        ret.put("recoveryLargeUsed", recoveryLargeUsed);
        ret.put("recoveryMaxUsed", recoveryMaxUsed);
        call.resolve(ret);
    }

    private static String normalizeFoodKind(String raw) {
        if (
            "sirloin".equals(raw) ||
            "mushroom".equals(raw) ||
            "berry".equals(raw) ||
            "carrot".equals(raw) ||
            "broccoli".equals(raw) ||
            "banana".equals(raw) ||
            "melon".equals(raw) ||
            "fish".equals(raw)
        ) {
            return raw;
        }
        return "meat";
    }

    private static String mergeVitaminHistoryJson(String tamerProfileJson, String pendingTimestampsJson, long nowMs) {
        long cutoff = nowMs - 15L * 60_000L;
        List<Long> combined = new ArrayList<>();
        try {
            if (tamerProfileJson != null && !tamerProfileJson.isEmpty()) {
                JSONObject prof = new JSONObject(tamerProfileJson);
                JSONArray arr = prof.optJSONArray("recentVitaminAt");
                if (arr != null) {
                    for (int i = 0; i < arr.length(); i++) {
                        long ts = arr.optLong(i, 0L);
                        if (ts >= cutoff && ts <= nowMs + 60_000L) {
                            combined.add(ts);
                        }
                    }
                }
            }
        } catch (Exception ignored) {}
        try {
            if (pendingTimestampsJson != null && !pendingTimestampsJson.isEmpty()) {
                JSONArray arr = new JSONArray(pendingTimestampsJson);
                for (int i = 0; i < arr.length(); i++) {
                    long ts = arr.optLong(i, 0L);
                    if (ts >= cutoff && ts <= nowMs + 60_000L) {
                        combined.add(ts);
                    }
                }
            }
        } catch (Exception ignored) {}
        JSONArray out = new JSONArray();
        int start = Math.max(0, combined.size() - 8);
        for (int i = start; i < combined.size(); i++) {
            out.put(combined.get(i));
        }
        return out.toString();
    }

    @PluginMethod
    public void enterPip(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && getActivity() != null) {
            try {
                PictureInPictureParams params = new PictureInPictureParams.Builder()
                    .setAspectRatio(new Rational(1, 1))
                    .build();
                boolean entered = getActivity().enterPictureInPictureMode(params);
                JSObject ret = new JSObject();
                ret.put("success", entered);
                call.resolve(ret);
                return;
            } catch (Exception e) {
                call.reject("Could not enter PiP: " + e.getMessage());
                return;
            }
        }
        call.reject("Picture-in-Picture not supported on this Android API level");
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        Context ctx = getActivity() != null ? getActivity() : getContext();
        if (Build.VERSION.SDK_INT >= 33) {
            boolean granted = ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                == PackageManager.PERMISSION_GRANTED;
            if (!granted && getActivity() != null) {
                ActivityCompat.requestPermissions(
                    getActivity(),
                    new String[] { Manifest.permission.POST_NOTIFICATIONS },
                    4101
                );
            }
            JSObject ret = new JSObject();
            ret.put("granted", granted);
            call.resolve(ret);
            return;
        }
        JSObject ret = new JSObject();
        ret.put("granted", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void showCareNotification(PluginCall call) {
        Context ctx = getActivity() != null ? getActivity() : getContext();
        // Only skip OS notification while the player is actively looking at the unlocked game
        if (isAppInForeground && !CareAlarmReceiver.isScreenLockedOrOff(ctx)) {
            JSObject ret = new JSObject();
            ret.put("success", false);
            call.resolve(ret);
            return;
        }

        if (Build.VERSION.SDK_INT >= 33) {
            if (ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
                JSObject ret = new JSObject();
                ret.put("success", false);
                call.resolve(ret);
                return;
            }
        }

        int id = readIntOption(call, "id", 2001);
        String title = call.getString("title", "Digivice Care Alert");
        String body = call.getString("body", "Your Digimon needs attention!");
        String channelId = CareAlarmReceiver.CHANNEL_ID;

        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) {
            JSObject ret = new JSObject();
            ret.put("success", false);
            call.resolve(ret);
            return;
        }

        Uri soundUri = Uri.parse("android.resource://" + ctx.getPackageName() + "/" + R.raw.digivice_beep_clean);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                channelId,
                "Digimon Care Alerts",
                NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Digivice alerts when your Digimon is hungry, sleepy, or needs the toilet.");
            channel.enableVibration(true);
            channel.setVibrationPattern(new long[]{0L, 250L, 150L, 250L});
            channel.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC);
            channel.setShowBadge(true);
            AudioAttributes audioAttrs = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build();
            channel.setSound(soundUri, audioAttrs);
            nm.createNotificationChannel(channel);
        }

        Intent launchIntent = new Intent(ctx, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int piFlags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
            ? PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            : PendingIntent.FLAG_UPDATE_CURRENT;
        PendingIntent pendingIntent = PendingIntent.getActivity(ctx, id, launchIntent, piFlags);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(ctx, channelId)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setDefaults(NotificationCompat.DEFAULT_VIBRATE | NotificationCompat.DEFAULT_LIGHTS)
            .setWhen(System.currentTimeMillis())
            .setShowWhen(true)
            .setSound(soundUri)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent);

        nm.notify(id, builder.build());

        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    private static PendingIntent createCareAlarmPendingIntent(Context ctx, int reqCode, int notifId, String title, String body) {
        Intent intent = new Intent(ctx, CareAlarmReceiver.class);
        intent.putExtra("notifId", notifId);
        intent.putExtra("title", title);
        intent.putExtra("body", body);
        int piFlags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
            ? PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            : PendingIntent.FLAG_UPDATE_CURRENT;
        return PendingIntent.getBroadcast(ctx, reqCode, intent, piFlags);
    }

    private static void scheduleOrCancelAlarm(Context ctx, AlarmManager am, int reqCode, int notifId, long triggerAtMs, String title, String body) {
        if (am == null) return;
        PendingIntent pi = createCareAlarmPendingIntent(ctx, reqCode, notifId, title, body);
        if (triggerAtMs > System.currentTimeMillis() + 1000L) {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    if (am.canScheduleExactAlarms()) {
                        am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
                    } else {
                        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
                    }
                } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
                } else {
                    am.setExact(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
                }
            } catch (SecurityException se) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
                } else {
                    am.set(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
                }
            }
        } else {
            am.cancel(pi);
        }
    }

    public static void rescheduleHungerAlarmsFromOverlay(
        Context ctx,
        int hunger,
        long hungerHeartMs,
        long lastHungerDropAtMs
    ) {
        if (ctx == null || hungerHeartMs <= 0L) return;
        android.content.SharedPreferences syncPrefs = ctx.getSharedPreferences("digipet_overlay_sync", Context.MODE_PRIVATE);
        if (!syncPrefs.getBoolean("careAlertsEnabled", true)) return;
        String petName = syncPrefs.getString("careAlertPetName", "Your Digimon");
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        long nowMs = System.currentTimeMillis();
        long msPerPoint = Math.max(1000L, hungerHeartMs / 25L);
        long anchor = lastHungerDropAtMs > 0L ? lastHungerDropAtMs : nowMs;
        long hungryAtMs = hunger > 25 ? Math.max(nowMs + 5000L, anchor + (long) (hunger - 25) * msPerPoint) : 0L;
        long starvingAtMs = hunger > 0 ? Math.max(nowMs + 5000L, anchor + (long) hunger * msPerPoint) : 0L;
        scheduleOrCancelAlarm(
            ctx,
            am,
            3001,
            2001,
            hungryAtMs,
            "🍖 Hunger Alert: " + petName,
            petName + " is getting hungry (1 heart left)! Time to feed Big Meat."
        );
        scheduleOrCancelAlarm(
            ctx,
            am,
            3002,
            2001,
            starvingAtMs,
            "🚨 " + petName + " is Starving!",
            petName + " hit 0% hunger! Feed within 10 minutes before a Care Mistake."
        );
    }

    public static void reschedulePoopAlarmsFromOverlay(
        Context ctx,
        int poopCount,
        long poopIntervalMs,
        long lastPoopAtMs
    ) {
        if (ctx == null || poopIntervalMs <= 0L) return;
        android.content.SharedPreferences syncPrefs = ctx.getSharedPreferences("digipet_overlay_sync", Context.MODE_PRIVATE);
        if (!syncPrefs.getBoolean("careAlertsEnabled", true)) return;
        String petName = syncPrefs.getString("careAlertPetName", "Your Digimon");
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        long nowMs = System.currentTimeMillis();
        long anchor = lastPoopAtMs > 0L ? lastPoopAtMs : nowMs;
        int nextCount = Math.min(4, poopCount + 1);
        long nextPoopAtMs = poopCount < 4 ? Math.max(nowMs + 5000L, anchor + poopIntervalMs) : 0L;
        long poop2AtMs = poopCount < 2 ? Math.max(nowMs + 5000L, anchor + 2L * poopIntervalMs) : 0L;
        long poop3AtMs = poopCount < 3 ? Math.max(nowMs + 5000L, anchor + (long) (3 - poopCount) * poopIntervalMs) : 0L;
        long poopFullAtMs = poopCount < 4 ? Math.max(nowMs + 5000L, anchor + (long) (4 - poopCount) * poopIntervalMs) : 0L;

        scheduleOrCancelAlarm(
            ctx,
            am,
            3003,
            2002,
            nextPoopAtMs,
            "💩 Toilet Alert: " + petName,
            nextCount >= 4
                ? petName + " has 4 toilet piles — got sick & +1 Care Mistake! Flush & cure now."
                : petName + " needs the toilet! (" + nextCount + "/4 piles)"
        );
        scheduleOrCancelAlarm(
            ctx,
            am,
            3006,
            2002,
            poop2AtMs,
            "💩 Toilet Alert: " + petName,
            petName + " needs the toilet! (" + Math.min(3, nextCount + 1) + "/4 piles)"
        );
        scheduleOrCancelAlarm(
            ctx,
            am,
            3007,
            2002,
            poop3AtMs,
            "💩 Toilet Alert: " + petName,
            petName + " needs the toilet! (3/4 piles — flush soon!)"
        );
        scheduleOrCancelAlarm(
            ctx,
            am,
            3004,
            2002,
            poopFullAtMs,
            "🚨 Toilet Full Alert: " + petName,
            petName + " hit 4 toilet piles — got sick & +1 Care Mistake! Flush & give medicine right away."
        );
    }

    @PluginMethod
    public void scheduleCareNotifications(PluginCall call) {
        Context ctx = getActivity() != null ? getActivity() : getContext();
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);

        String petName = call.getString("petName", "Your Digimon");
        ctx.getSharedPreferences("digipet_overlay_sync", Context.MODE_PRIVATE)
            .edit()
            .putBoolean("careAlertsEnabled", true)
            .putString("careAlertPetName", petName)
            .apply();

        long hungryAtMs = readLongOption(call, "hungryAtMs", 0L);
        long starvingAtMs = readLongOption(call, "starvingAtMs", 0L);
        long nextPoopAtMs = readLongOption(call, "nextPoopAtMs", 0L);
        long poop2AtMs = readLongOption(call, "poop2AtMs", 0L);
        long poop3AtMs = readLongOption(call, "poop3AtMs", 0L);
        long poopFullAtMs = readLongOption(call, "poopFullAtMs", 0L);
        long bedtimeAtMs = readLongOption(call, "bedtimeAtMs", 0L);
        long wakeUpAtMs = readLongOption(call, "wakeUpAtMs", 0L);
        int nextPoopCount = Math.max(1, Math.min(4, readIntOption(call, "nextPoopCount", 1)));

        scheduleOrCancelAlarm(
            ctx,
            am,
            3001,
            2001,
            hungryAtMs,
            "🍖 Hunger Alert: " + petName,
            petName + " is getting hungry (1 heart left)! Time to feed Big Meat."
        );
        scheduleOrCancelAlarm(
            ctx,
            am,
            3002,
            2001,
            starvingAtMs,
            "🚨 " + petName + " is Starving!",
            petName + " hit 0% hunger! Feed within 10 minutes before a Care Mistake."
        );
        scheduleOrCancelAlarm(
            ctx,
            am,
            3003,
            2002,
            nextPoopAtMs,
            "💩 Toilet Alert: " + petName,
            nextPoopCount >= 4
                ? petName + " has 4 toilet piles — got sick & +1 Care Mistake! Flush & cure now."
                : petName + " needs the toilet! (" + nextPoopCount + "/4 piles)"
        );
        scheduleOrCancelAlarm(
            ctx,
            am,
            3006,
            2002,
            poop2AtMs,
            "💩 Toilet Alert: " + petName,
            petName + " needs the toilet! (" + Math.min(3, nextPoopCount + 1) + "/4 piles)"
        );
        scheduleOrCancelAlarm(
            ctx,
            am,
            3007,
            2002,
            poop3AtMs,
            "💩 Toilet Alert: " + petName,
            petName + " needs the toilet! (3/4 piles — flush soon!)"
        );
        scheduleOrCancelAlarm(
            ctx,
            am,
            3004,
            2002,
            poopFullAtMs,
            "🚨 Toilet Full Alert: " + petName,
            petName + " hit 4 toilet piles — got sick & +1 Care Mistake! Flush & give medicine right away."
        );
        scheduleOrCancelAlarm(
            ctx,
            am,
            3005,
            2005,
            bedtimeAtMs,
            "🌙 Bedtime Alert: " + petName,
            petName + " is sleepy! Turn the lights off within 10 minutes to avoid a Care Mistake."
        );
        scheduleOrCancelAlarm(
            ctx,
            am,
            3008,
            2006,
            wakeUpAtMs,
            "☀️ Good Morning: " + petName,
            petName + " woke up refreshed at 7:00 AM!"
        );

        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void cancelCareNotifications(PluginCall call) {
        Context ctx = getActivity() != null ? getActivity() : getContext();
        ctx.getSharedPreferences("digipet_overlay_sync", Context.MODE_PRIVATE)
            .edit()
            .putBoolean("careAlertsEnabled", false)
            .apply();
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) {
            am.cancel(createCareAlarmPendingIntent(ctx, 3001, 2001, "", ""));
            am.cancel(createCareAlarmPendingIntent(ctx, 3002, 2001, "", ""));
            am.cancel(createCareAlarmPendingIntent(ctx, 3003, 2002, "", ""));
            am.cancel(createCareAlarmPendingIntent(ctx, 3004, 2002, "", ""));
            am.cancel(createCareAlarmPendingIntent(ctx, 3005, 2005, "", ""));
            am.cancel(createCareAlarmPendingIntent(ctx, 3006, 2002, "", ""));
            am.cancel(createCareAlarmPendingIntent(ctx, 3007, 2002, "", ""));
            am.cancel(createCareAlarmPendingIntent(ctx, 3008, 2006, "", ""));
        }
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void setSoundMuted(PluginCall call) {
        Context ctx = getActivity() != null ? getActivity() : getContext();
        boolean muted = Boolean.TRUE.equals(call.getBoolean("muted", false));
        ctx.getSharedPreferences("digipet_overlay_sync", Context.MODE_PRIVATE)
            .edit()
            .putBoolean("soundMuted", muted)
            .apply();
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void setOverlayScale(PluginCall call) {
        Context ctx = getActivity() != null ? getActivity() : getContext();
        double rawScale = readDoubleOption(call, "scale", 0.85);
        float clamped = (float) Math.max(0.45, Math.min(1.35, rawScale));
        ctx.getSharedPreferences("digipet_overlay_sync", Context.MODE_PRIVATE)
            .edit()
            .putFloat("overlayScale", clamped)
            .apply();
        if (FloatingPetService.isRunning) {
            Intent serviceIntent = new Intent(ctx, FloatingPetService.class);
            serviceIntent.setAction("SET_OVERLAY_SCALE");
            serviceIntent.putExtra("overlayScale", clamped);
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    ctx.startForegroundService(serviceIntent);
                } else {
                    ctx.startService(serviceIntent);
                }
            } catch (Exception ignored) {}
        }
        JSObject ret = new JSObject();
        ret.put("success", true);
        ret.put("scale", clamped);
        call.resolve(ret);
    }

    private boolean hasActivityRecognitionPermission(Context ctx) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            return true;
        }
        return ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACTIVITY_RECOGNITION)
            == PackageManager.PERMISSION_GRANTED;
    }

    private JSObject buildPedometerStatusJson(Context ctx, boolean permissionRequired) {
        android.content.SharedPreferences prefs = ctx.getSharedPreferences(
            StepCounterService.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String sensorType = StepCounterService.detectBestSensorType(ctx);
        boolean available = !"none".equals(sensorType);
        boolean enabled = prefs.getBoolean(StepCounterService.KEY_ENABLED, false)
            && StepCounterService.isServiceRunning;
        String today = StepCounterService.getTodayKey();
        String savedDate = prefs.getString(StepCounterService.KEY_DATE_KEY, "");
        int todaySteps = today.equals(savedDate) ? prefs.getInt(StepCounterService.KEY_TODAY_STEPS, 0) : 0;
        int pendingSteps = prefs.getInt(StepCounterService.KEY_PENDING_STEPS, 0);

        JSObject ret = new JSObject();
        ret.put("available", available);
        ret.put("enabled", enabled);
        ret.put("permissionGranted", hasActivityRecognitionPermission(ctx));
        ret.put("permissionRequired", permissionRequired);
        ret.put("todaySteps", todaySteps);
        ret.put("pendingSteps", pendingSteps);
        ret.put("sensorType", sensorType);
        return ret;
    }

    private void startStepCounterService(Context ctx, String partnerName) {
        Intent serviceIntent = new Intent(ctx, StepCounterService.class);
        serviceIntent.setAction(StepCounterService.ACTION_START);
        if (partnerName != null && !partnerName.trim().isEmpty()) {
            serviceIntent.putExtra(StepCounterService.KEY_PARTNER_NAME, partnerName.trim());
        }
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ctx.startForegroundService(serviceIntent);
            } else {
                ctx.startService(serviceIntent);
            }
        } catch (Exception ignored) {
            // Safe guard
        }
    }

    @PluginMethod
    public void getPedometerStatus(PluginCall call) {
        Context ctx = getActivity() != null ? getActivity() : getContext();
        android.content.SharedPreferences prefs = ctx.getSharedPreferences(
            StepCounterService.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        boolean savedEnabled = prefs.getBoolean(StepCounterService.KEY_ENABLED, false);
        String sensorType = StepCounterService.detectBestSensorType(ctx);
        boolean hasPerm = hasActivityRecognitionPermission(ctx)
            || (!"step_counter".equals(sensorType) && !"step_detector".equals(sensorType));
        if (savedEnabled && !StepCounterService.isServiceRunning && hasPerm && !"none".equals(sensorType)) {
            startStepCounterService(ctx, prefs.getString(StepCounterService.KEY_PARTNER_NAME, "Partner"));
        }
        JSObject ret = buildPedometerStatusJson(ctx, false);
        if (savedEnabled && hasPerm && !"none".equals(sensorType)) {
            ret.put("enabled", true);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void setPedometerEnabled(PluginCall call) {
        Context ctx = getActivity() != null ? getActivity() : getContext();
        boolean enable = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        String partnerName = call.getString("partnerName", "Partner");

        if (!enable) {
            Intent stopIntent = new Intent(ctx, StepCounterService.class);
            stopIntent.setAction(StepCounterService.ACTION_STOP);
            try {
                ctx.startService(stopIntent);
            } catch (Exception ignored) {
                ctx.stopService(new Intent(ctx, StepCounterService.class));
            }
            ctx.getSharedPreferences(StepCounterService.PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putBoolean(StepCounterService.KEY_ENABLED, false)
                .putLong(StepCounterService.KEY_LAST_SENSOR_VALUE, -1L)
                .apply();
            StepCounterService.isServiceRunning = false;
            JSObject ret = buildPedometerStatusJson(ctx, false);
            ret.put("enabled", false);
            call.resolve(ret);
            return;
        }

        String sensorType = StepCounterService.detectBestSensorType(ctx);
        if ("none".equals(sensorType)) {
            call.resolve(buildPedometerStatusJson(ctx, false));
            return;
        }

        boolean needsActivityPerm =
            ("step_counter".equals(sensorType) || "step_detector".equals(sensorType))
            && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
            && !hasActivityRecognitionPermission(ctx);

        if (needsActivityPerm) {
            requestPermissionForAlias("activityRecognition", call, "pedometerPermissionCallback");
            return;
        }

        // Gently request notification permission on Android 13+ so the ongoing counter is visible,
        // without blocking step counting if declined.
        if (Build.VERSION.SDK_INT >= 33 && getActivity() != null) {
            boolean notifGranted = ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                == PackageManager.PERMISSION_GRANTED;
            if (!notifGranted) {
                ActivityCompat.requestPermissions(
                    getActivity(),
                    new String[] { Manifest.permission.POST_NOTIFICATIONS },
                    4102
                );
            }
        }

        startStepCounterService(ctx, partnerName);
        JSObject ret = buildPedometerStatusJson(ctx, false);
        ret.put("enabled", true);
        call.resolve(ret);
    }

    @PermissionCallback
    private void pedometerPermissionCallback(PluginCall call) {
        Context ctx = getActivity() != null ? getActivity() : getContext();
        String partnerName = call.getString("partnerName", "Partner");
        if (hasActivityRecognitionPermission(ctx) || getPermissionState("activityRecognition") == PermissionState.GRANTED) {
            if (Build.VERSION.SDK_INT >= 33 && getActivity() != null) {
                boolean notifGranted = ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                    == PackageManager.PERMISSION_GRANTED;
                if (!notifGranted) {
                    ActivityCompat.requestPermissions(
                        getActivity(),
                        new String[] { Manifest.permission.POST_NOTIFICATIONS },
                        4102
                    );
                }
            }
            startStepCounterService(ctx, partnerName);
            JSObject ret = buildPedometerStatusJson(ctx, false);
            ret.put("enabled", true);
            call.resolve(ret);
        } else {
            JSObject ret = buildPedometerStatusJson(ctx, true);
            ret.put("enabled", false);
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void consumePendingSteps(PluginCall call) {
        Context ctx = getActivity() != null ? getActivity() : getContext();
        android.content.SharedPreferences prefs = ctx.getSharedPreferences(
            StepCounterService.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        int delta = prefs.getInt(StepCounterService.KEY_PENDING_STEPS, 0);
        if (delta > 0) {
            prefs.edit().putInt(StepCounterService.KEY_PENDING_STEPS, 0).apply();
        }
        String today = StepCounterService.getTodayKey();
        String savedDate = prefs.getString(StepCounterService.KEY_DATE_KEY, "");
        int todaySteps = today.equals(savedDate) ? prefs.getInt(StepCounterService.KEY_TODAY_STEPS, 0) : 0;
        boolean enabled = prefs.getBoolean(StepCounterService.KEY_ENABLED, false)
            && StepCounterService.isServiceRunning;
        String sensorType = StepCounterService.detectBestSensorType(ctx);

        JSObject ret = new JSObject();
        ret.put("delta", Math.max(0, delta));
        ret.put("todaySteps", todaySteps);
        ret.put("enabled", enabled);
        ret.put("sensorType", sensorType);
        call.resolve(ret);
    }

    private String sanitizePngFilename(String rawName) {
        String base = rawName == null ? "" : rawName.trim();
        base = base.replaceAll("[^a-zA-Z0-9._-]", "-");
        base = base.replaceAll("-{2,}", "-");
        while (base.startsWith(".") || base.startsWith("-")) {
            base = base.substring(1);
        }
        if (base.isEmpty()) {
            base = "digipet-" + System.currentTimeMillis() + ".png";
        }
        if (!base.toLowerCase().endsWith(".png")) {
            base = base + ".png";
        }
        if (base.length() > 96) {
            base = base.substring(0, 92) + ".png";
        }
        return base;
    }

    private byte[] decodePngBase64(String dataUrl) {
        if (dataUrl == null || dataUrl.isEmpty()) return null;
        String base64 = dataUrl;
        int commaIdx = dataUrl.indexOf(',');
        if (commaIdx >= 0 && commaIdx < 64) {
            base64 = dataUrl.substring(commaIdx + 1);
        }
        base64 = base64.trim();
        if (base64.isEmpty()) return null;
        try {
            byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
            return (bytes != null && bytes.length > 0) ? bytes : null;
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    static String writePngBytesToDevice(Context ctx, byte[] pngBytes, String filename) throws Exception {
        String savedLocation = "Pictures/DigiPet/" + filename;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ContentResolver resolver = ctx.getContentResolver();
            // Primary: Pictures/DigiPet via MediaStore.Images
            Exception primaryErr = null;
            try {
                ContentValues values = new ContentValues();
                values.put(MediaStore.Images.Media.DISPLAY_NAME, filename);
                values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                values.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/DigiPet");
                values.put(MediaStore.Images.Media.IS_PENDING, 1);

                Uri uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                if (uri != null) {
                    OutputStream out = null;
                    try {
                        out = resolver.openOutputStream(uri);
                        if (out == null) {
                            resolver.delete(uri, null, null);
                            throw new Exception("Could not open Gallery output stream");
                        }
                        out.write(pngBytes);
                        out.flush();
                    } catch (Exception writeErr) {
                        try {
                            resolver.delete(uri, null, null);
                        } catch (Exception ignored) {}
                        throw writeErr;
                    } finally {
                        if (out != null) {
                            try { out.close(); } catch (Exception ignored) {}
                        }
                    }

                    ContentValues ready = new ContentValues();
                    ready.put(MediaStore.Images.Media.IS_PENDING, 0);
                    resolver.update(uri, ready, null, null);
                    return uri.toString() + "|" + savedLocation;
                }
            } catch (Exception e) {
                primaryErr = e;
            }

            // Fallback: Download/DigiPet via MediaStore.Downloads
            try {
                ContentValues dlValues = new ContentValues();
                dlValues.put(MediaStore.MediaColumns.DISPLAY_NAME, filename);
                dlValues.put(MediaStore.MediaColumns.MIME_TYPE, "image/png");
                dlValues.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/DigiPet");
                dlValues.put(MediaStore.MediaColumns.IS_PENDING, 1);
                Uri dlUri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, dlValues);
                if (dlUri != null) {
                    OutputStream out = null;
                    try {
                        out = resolver.openOutputStream(dlUri);
                        if (out == null) {
                            resolver.delete(dlUri, null, null);
                            throw new Exception("Could not open Downloads output stream");
                        }
                        out.write(pngBytes);
                        out.flush();
                    } finally {
                        if (out != null) {
                            try { out.close(); } catch (Exception ignored) {}
                        }
                    }
                    ContentValues ready = new ContentValues();
                    ready.put(MediaStore.MediaColumns.IS_PENDING, 0);
                    resolver.update(dlUri, ready, null, null);
                    return dlUri.toString() + "|Download/DigiPet/" + filename;
                }
            } catch (Exception fallbackErr) {
                if (primaryErr != null) throw primaryErr;
                throw fallbackErr;
            }
            if (primaryErr != null) throw primaryErr;
            throw new Exception("Could not create MediaStore entry");
        } else {
            File baseDir = ctx.getExternalFilesDir(Environment.DIRECTORY_PICTURES);
            if (baseDir == null) {
                baseDir = new File(ctx.getFilesDir(), "Pictures");
            }
            File dir = new File(baseDir, "DigiPet");
            if (!dir.exists() && !dir.mkdirs()) {
                throw new Exception("Could not create DigiPet folder");
            }
            File outFile = new File(dir, filename);
            FileOutputStream fos = null;
            try {
                fos = new FileOutputStream(outFile);
                fos.write(pngBytes);
                fos.flush();
            } finally {
                if (fos != null) {
                    try { fos.close(); } catch (Exception ignored) {}
                }
            }
            try {
                MediaScannerConnection.scanFile(
                    ctx,
                    new String[] { outFile.getAbsolutePath() },
                    new String[] { "image/png" },
                    null
                );
            } catch (Exception ignored) {}
            return Uri.fromFile(outFile).toString() + "|" + outFile.getAbsolutePath();
        }
    }

    @PluginMethod
    public void savePngToGallery(final PluginCall call) {
        final String dataUrl = call.getString("dataUrl", "");
        final String rawFilename = call.getString("filename", "digipet-snapshot.png");
        final Context ctx = getActivity() != null ? getActivity().getApplicationContext() : getContext().getApplicationContext();

        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    byte[] pngBytes = decodePngBase64(dataUrl);
                    if (pngBytes == null) {
                        call.reject("Invalid PNG image data");
                        return;
                    }
                    final String filename = sanitizePngFilename(rawFilename);
                    String result = writePngBytesToDevice(ctx, pngBytes, filename);
                    int sep = result.indexOf('|');
                    String savedUri = sep >= 0 ? result.substring(0, sep) : result;
                    final String savedLocation = sep >= 0 ? result.substring(sep + 1) : ("Pictures/DigiPet/" + filename);

                    new Handler(Looper.getMainLooper()).post(new Runnable() {
                        @Override
                        public void run() {
                            try {
                                android.widget.Toast.makeText(
                                    ctx,
                                    "Saved PNG: " + savedLocation,
                                    android.widget.Toast.LENGTH_SHORT
                                ).show();
                            } catch (Exception ignored) {}
                        }
                    });

                    JSObject ret = new JSObject();
                    ret.put("success", true);
                    ret.put("uri", savedUri);
                    ret.put("filename", filename);
                    ret.put("savedPath", savedLocation);
                    call.resolve(ret);
                } catch (Exception e) {
                    call.reject("Failed to save PNG: " + e.getMessage());
                }
            }
        }).start();
    }

    @PluginMethod
    public void sharePngImage(final PluginCall call) {
        final String dataUrl = call.getString("dataUrl", "");
        final String rawFilename = call.getString("filename", "digipet-snapshot.png");
        final Context ctx = getActivity() != null ? getActivity() : getContext();

        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    byte[] pngBytes = decodePngBase64(dataUrl);
                    if (pngBytes == null) {
                        call.reject("Invalid PNG image data");
                        return;
                    }
                    String filename = sanitizePngFilename(rawFilename);
                    File shareDir = new File(ctx.getCacheDir(), "shared_png");
                    if (!shareDir.exists() && !shareDir.mkdirs()) {
                        call.reject("Could not create share directory");
                        return;
                    }
                    File outFile = new File(shareDir, filename);
                    FileOutputStream fos = null;
                    try {
                        fos = new FileOutputStream(outFile);
                        fos.write(pngBytes);
                        fos.flush();
                    } finally {
                        if (fos != null) {
                            try {
                                fos.close();
                            } catch (Exception ignored) {}
                        }
                    }

                    final Uri contentUri = FileProvider.getUriForFile(
                        ctx,
                        ctx.getPackageName() + ".fileprovider",
                        outFile
                    );

                    new Handler(Looper.getMainLooper()).post(new Runnable() {
                        @Override
                        public void run() {
                            try {
                                Intent shareIntent = new Intent(Intent.ACTION_SEND);
                                shareIntent.setType("image/png");
                                shareIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
                                shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                                Intent chooser = Intent.createChooser(shareIntent, "Share DigiPet PNG");
                                if (getActivity() != null) {
                                    getActivity().startActivity(chooser);
                                } else {
                                    chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                                    ctx.startActivity(chooser);
                                }
                                JSObject ret = new JSObject();
                                ret.put("success", true);
                                call.resolve(ret);
                            } catch (Exception launchErr) {
                                call.reject("Failed to open share sheet: " + launchErr.getMessage());
                            }
                        }
                    });
                } catch (Exception e) {
                    call.reject("Failed to prepare PNG share: " + e.getMessage());
                }
            }
        }).start();
    }
}
