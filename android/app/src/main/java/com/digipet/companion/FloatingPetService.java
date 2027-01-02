package com.digipet.companion;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.PlaybackParams;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkInfo;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.util.Base64;
import android.util.DisplayMetrics;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.core.app.NotificationCompat;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

public class FloatingPetService extends Service {
    public static boolean isRunning = false;
    private static final int FRAME_MS = 33; // ~30 fps physics step
    private static final int FOREGROUND_NOTIF_ID = 4102;
    private static final String FOREGROUND_CHANNEL_ID = "digipet_overlay_silent_v2";

    private enum PetState {
        WALKING_GRID,
        JUMPING,
        FLYING,
        IDLE,
        OFF_SCREEN
    }

    private enum OffScreenPhase {
        NONE,
        EXITING,
        HIDDEN,
        ENTERING
    }

    private WindowManager windowManager;
    private View floatingView;
    private WindowManager.LayoutParams params;
    private WebView webView;

    // Dedicated non-touchable speech bubble window (unclipped regardless of message length or sprite size)
    private FrameLayout bubbleContainer;
    private TextView bubbleTextView;
    private WindowManager.LayoutParams bubbleParams;
    private boolean bubbleVisible = false;
    private int bubbleSpriteHeightDp = 58;
    private float overlayScale = 0.85f;
    private int lastDimStageW = 0;
    private int lastDimStageH = 0;
    private int lastDimFrameW = 48;
    private int lastDimFrameH = 48;
    private int lastDimFrameRot = 0;
    private String lastDimStandJson = "[]";
    private String lastDimWalkJson = "[]";
    private String lastDimSleepJson = "[]";
    private String lastDimEatJson = "[]";
    private String lastDimFaintJson = "[]";
    private boolean lastDimIs2D = false;

    // Dedicated non-touchable Digimon World Needs / Ambient Mood pixel speech bubble window
    private FrameLayout needsBubbleContainer;
    private NeedsBubbleView needsBubbleView;
    private WindowManager.LayoutParams needsBubbleParams;
    private boolean needsBubbleVisible = false;
    private String currentActiveNeed = "";
    private final List<String> activeNeedsList = new ArrayList<>();
    private int needCycleIndex = 0;
    private boolean ambientMoodPulseActive = false;
    private String currentAmbientMood = "";
    private long nextAmbientPulseAtMs = 0L;

    // Stationary tappable on-screen poop piles (remain on screen even if Digimon walks off-screen)
    private static class PoopWindowItem {
        FrameLayout container;
        PoopPileView view;
        WindowManager.LayoutParams lp;
        float x;
        float y;
        int rowIndex;
    }
    private final List<PoopWindowItem> poopWindows = new ArrayList<>();
    private int lastSyncedPoopCount = 0;

    // Bottom drag-to-close dismiss drop target
    private LinearLayout dismissContainer;
    private TextView dismissCircleView;
    private TextView dismissLabelView;
    private WindowManager.LayoutParams dismissParams;
    private boolean dismissVisible = false;
    private boolean isOverDismissZone = false;

    // Double-tap Care HUD (Hunger Hearts + Happiness Stars above pet, 5 care buttons below)
    private LinearLayout hudStatsContainer;
    private TextView hudStatsTextView;
    private WindowManager.LayoutParams hudStatsParams;
    private LinearLayout hudButtonsContainer;
    private WindowManager.LayoutParams hudButtonsParams;
    private LinearLayout hudMeatBtn;
    private LinearLayout hudVitBtn;
    private LinearLayout hudPraiseBtn;
    private LinearLayout hudChatBtn;
    private LinearLayout hudMedBtn;
    private LinearLayout hudOpenAppBtn;
    private TextView hudMedLabel;
    private TextView hudFoodIconLabel;
    private TextView hudMeatLabel;
    private TextView hudVitLabel;
    private LinearLayout hudBallBtn;
    private TextView hudBallIconLabel;
    private TextView hudBallLabel;
    private boolean hudVisible = false;

    // Interactive Floating Pixel Digi-Ball Toy
    private FrameLayout ballContainer;
    private PixelToyBallView ballView;
    private WindowManager.LayoutParams ballParams;
    private boolean ballActive = false;
    private boolean ballDragging = false;
    private float ballX = 0f;
    private float ballY = 0f;
    private float ballVx = 0f;
    private float ballVy = 0f;
    private float ballRotation = 0f;
    private long ballLastKickAtMs = 0L;
    private long ballLastActiveAtMs = 0L;
    private long ballLastRewardAtMs = 0L;
    private int ballBoxSizePx = 0;

    // Compact Native Floating Chat Bar
    private LinearLayout chatContainer;
    private EditText chatEditText;
    private WindowManager.LayoutParams chatParams;
    private boolean chatVisible = false;

    // Multi-tap detection (1 = talk, 2 = care HUD, 3 = open app)
    private int tapCount = 0;
    private long lastTapUpMs = 0L;

    private final Handler physicsHandler = new Handler(Looper.getMainLooper());
    private final Random random = new Random();
    private final Runnable hideBubbleRunnable = new Runnable() {
        @Override
        public void run() {
            hideNativeBubble();
        }
    };
    private final Runnable needCycleRunnable = new Runnable() {
        @Override
        public void run() {
            if (!isRunning || activeNeedsList.size() <= 1) return;
            needCycleIndex = (needCycleIndex + 1) % activeNeedsList.size();
            refreshNeedsBubblePresentation();
            physicsHandler.postDelayed(this, 2600L);
        }
    };
    private final Runnable hideAmbientMoodRunnable = new Runnable() {
        @Override
        public void run() {
            ambientMoodPulseActive = false;
            refreshNeedsBubblePresentation();
        }
    };
    private final Runnable triggerAmbientMoodRunnable = new Runnable() {
        @Override
        public void run() {
            if (!isRunning || !activeNeedsList.isEmpty()) return;
            String ambient = computeAmbientMoodKind();
            if (ambient.isEmpty()) return;
            currentAmbientMood = ambient;
            ambientMoodPulseActive = true;
            refreshNeedsBubblePresentation();
            physicsHandler.removeCallbacks(hideAmbientMoodRunnable);
            physicsHandler.postDelayed(hideAmbientMoodRunnable, 2200L);
            long repeatMs = "sweat".equals(ambient) ? 16000L : 22000L;
            nextAmbientPulseAtMs = System.currentTimeMillis() + repeatMs;
            physicsHandler.postDelayed(this, repeatMs);
        }
    };
    private final Runnable singleTapRunnable = new Runnable() {
        @Override
        public void run() {
            tapCount = 0;
            lastTapUpMs = 0L;
            onNativePetTapped();
        }
    };
    private final Runnable doubleTapRunnable = new Runnable() {
        @Override
        public void run() {
            tapCount = 0;
            lastTapUpMs = 0L;
            toggleCareHud();
        }
    };
    private final Runnable hudAutoHideRunnable = new Runnable() {
        @Override
        public void run() {
            setHudVisible(false);
        }
    };

    private class NativeBubbleBridge {
        @JavascriptInterface
        public void showBubble(final String text, final int durationMs, final int spriteHeightDp) {
            physicsHandler.post(new Runnable() {
                @Override
                public void run() {
                    showNativeBubble(text, durationMs, spriteHeightDp);
                }
            });
        }
    }

    // Display & Viewport metrics
    private int viewW;
    private int viewH;
    private int awakeViewW = 0;
    private int awakeViewH = 0;
    private int sleepViewW = 0;
    private int sleepViewH = 0;
    private int footOffsetPx;
    private int screenW = 1080;
    private int screenH = 2200;
    private int topSystemOffsetPx = 0;
    private boolean topOffsetCalibrated = false;

    // Pet & Grid Configuration
    private boolean isFlyingPet = false;
    private double[] rowRatios = new double[] { 0.365, 0.497, 0.629, 0.76, 0.92 };
    private int[] rowYs = new int[] { 740, 1050, 1360, 1670, 2020 };
    private int currentRowIndex = 3; // Start at bottom row of apps (above dock/keyboard)
    private int pendingPreviewRowIndex = -1;
    private int petHunger = 80;
    private int petHappiness = 80;
    private int petEnergy = 80;
    private int petPoopCount = 0;
    private boolean isPetSick = false;
    private boolean isPetSleepy = false;
    private boolean isPetInjured = false;
    private boolean isPetUnconscious = false;
    private boolean isCanEvolve = false;
    private int petStrength = 50;
    private int petWeight = 20;
    private int petBattlesWon = 0;
    private int petBattlesTotal = 0;
    private int petCareMistakes = 0;
    private int petBigMeatStock = 0;
    private int petSirloinStock = 0;
    private int petMushroomStock = 0;
    private int petBerryStock = 0;
    private int petCarrotStock = 0;
    private int petBroccoliStock = 0;
    private int petBananaStock = 0;
    private int petMelonStock = 0;
    private int petFishStock = 0;
    private String activeFoodKind = "meat";
    private int petVitaminStock = 0;
    private int petRecoverySmallStock = 0;
    private int petRecoveryMediumStock = 0;
    private int petRecoveryLargeStock = 0;
    private int petRecoveryMaxStock = 0;
    private String petStage = "rookie";
    private boolean isPetFrozen = false;
    private static final long ENERGY_AWAKE_REGEN_MS = 120_000L;
    private static final long ENERGY_SLEEP_REGEN_MS = 15_000L;
    private static final long HP_REGEN_AWAKE_INTERVAL_MS = 45_000L;
    private static final long HP_REGEN_SLEEP_INTERVAL_MS = 22_500L;
    private long hungerHeartMs = 3600000L;
    private long lastHungerDropAtMs = 0L;
    private long lastHungerClockStepMs = 0L;
    private long poopIntervalMs = 3600000L;
    private long lastPoopAtMs = 0L;
    private long lastEnergyRegenAtMs = 0L;
    private long lastHpRegenAtMs = 0L;
    private boolean isPetSleeping = false;
    private long sleepWakeAtMs = 0L;
    private String currentSpeciesName = "Digimon";
    private String currentSpeciesId = "agumon";
    private String currentAttribute = "Free";
    private String currentSpeciesType = "Digital Monster";
    private String currentDescription = "";
    private String currentSignatureMove = "";
    private String currentCrestName = "";
    private String currentTamerName = "";
    private String currentPlayerName = "";
    private String currentTamerProfileJson = "";
    private String talkEndpointsJson = "[]";
    private String speakEndpointsJson = "[]";
    private String voicePresetTag = "masc-energetic";
    private String neuralVoiceName = "";
    private String neuralVoiceStyle = "";
    private float voicePitch = -1f;
    private float voiceRate = -1f;
    private float neuralPlaybackRate = 1.0f;
    private float neuralPlaybackPitch = 1.0f;
    private String voiceGender = "";
    private String currentQuotesJson = "[]";
    private volatile long activeChatRequestId = 0L;
    private TextToSpeech overlayTts = null;
    private volatile boolean overlayTtsReady = false;
    private String pendingOverlayTtsText = null;
    private MediaPlayer overlayMediaPlayer = null;
    private File overlayAudioTempFile = null;
    private volatile long overlayAudioEpoch = 0L;
    private volatile String preferredOverlaySpeakUrl = null;
    private final Map<String, Long> failedOverlaySpeakHostsUntil = new HashMap<>();
    private final Map<String, byte[]> overlayAudioCache = new LinkedHashMap<String, byte[]>(24, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, byte[]> eldest) {
            return size() > 24;
        }
    };

    private static final String DEFAULT_CLOUD_RUN_TALK_URL =
        "https://digipet-virtual-screen-overlay-companion-168215951375.asia-east1.run.app/api/digimon/talk";
    private static final String DEFAULT_SHARED_TALK_URL =
        "https://ais-pre-hwfiiqh77iufzd3mdqoptd-750449911930.asia-northeast1.run.app/api/digimon/talk";
    private static final String DEFAULT_DEV_TALK_URL =
        "https://ais-dev-hwfiiqh77iufzd3mdqoptd-750449911930.asia-northeast1.run.app/api/digimon/talk";
    private static final String DEFAULT_CLOUD_RUN_SPEAK_URL =
        "https://digipet-virtual-screen-overlay-companion-168215951375.asia-east1.run.app/api/digimon/speak";
    private static final String DEFAULT_SHARED_SPEAK_URL =
        "https://ais-pre-hwfiiqh77iufzd3mdqoptd-750449911930.asia-northeast1.run.app/api/digimon/speak";
    private static final String DEFAULT_DEV_SPEAK_URL =
        "https://ais-dev-hwfiiqh77iufzd3mdqoptd-750449911930.asia-northeast1.run.app/api/digimon/speak";

    // In-place Evolution Tracking
    private String loadedSpeciesKey = "";
    private String pendingEvolvedMessage = "";
    private long nextEvoTriggerMs = 0L;
    private String nextEvoPayloadJson = "";

    // 5-State Machine Variables
    private PetState petState = PetState.IDLE;
    private OffScreenPhase offScreenPhase = OffScreenPhase.NONE;
    private float posX = 120f;
    private float posY = 1200f;
    private float targetX = 120f;
    private float targetY = 1200f;

    // Jump arc state
    private float jumpStartX = 0f;
    private float jumpStartY = 0f;
    private float jumpEndX = 0f;
    private float jumpEndY = 0f;
    private int jumpTargetRow = 0;
    private long jumpStartMs = 0L;
    private static final long JUMP_DURATION_MS = 560L;
    private static final long OFF_SCREEN_MIN_COOLDOWN_MS = 180_000L;
    private static final long OFF_SCREEN_NEEDY_COOLDOWN_MS = 120_000L;

    // Timers & Phases
    private long stateUntilMs = 0L;
    private long offScreenWakeMs = 0L;
    private long lastOffScreenAtMs = 0L;
    private long clearItemAtMs = 0L;
    private int cyclesSinceForage = 0;
    private boolean exitToRight = true;
    private boolean enterFromTop = false;
    private String pendingForageKind = "meat"; // "meat" or "friends"
    private String carriedItem = "";
    private long eatAnimUntilMs = 0L;
    private String activeEatItem = "meat";
    private float hoverPhase = 0f;
    private boolean isDepartingForBattle = false;
    private long battleDepartWalkAtMs = 0L;

    // Visual sync tracking (avoid redundant evaluateJavascript calls)
    private String lastJsAnimMode = "";
    private boolean lastJsFacingRight = true;
    private String lastJsCarriedItem = "";
    private boolean facingRight = true;
    private boolean isUserDragging = false;
    private boolean physicsStarted = false;
    private boolean isScreenInteractive = true;
    private boolean screenReceiverRegistered = false;
    private boolean foregroundActive = false;

    // Wild Digimon Invasion & Boss Rift state (mirrors FloatingOverlay.tsx cadence)
    private static final long INVASION_WARMUP_MS = 45_000L;
    private static final long INVASION_CHECK_INTERVAL_MS = 26_000L;
    private static final long INVASION_COOLDOWN_MS = 65_000L;
    private static final float INVASION_CHANCE = 0.22f;
    private static final float BOSS_RIFT_CHANCE = 0.05f;
    private static final long INVASION_TURN_MS = 1250L;

    private int invPlayerMaxHp = 100;
    private int invPlayerHp = 100;
    private int invPlayerOffense = 30;
    private int invPlayerDefense = 20;
    private int invPlayerSpeed = 20;
    private String invPlayerMoveName = "Digi-Strike";
    private int invPlayerMovePower = 48;
    private String invPlayerMoveElement = "neutral";
    private String invPlayerElement = "neutral";
    private float invPlayerCritBonus = 0f;
    private float invPlayerLifestealPct = 0f;
    private float invPlayerBitsMult = 1f;
    private String invasionPoolJson = "[]";

    private long serviceStartedAtMs = 0L;
    private long lastInvasionCheckMs = 0L;
    private long lastInvasionAtMs = 0L;
    private boolean invasionActive = false;
    private boolean invasionResolved = false;
    private boolean invasionWon = false;
    private boolean invasionNextAttackerPlayer = true;
    private boolean invasionGuardReady = false;
    private boolean invasionStrikeUsedThisTurn = false;
    private int invasionAssistsUsed = 0;
    private int invasionStartPlayerHp = 100;
    private JSONObject invCurEnemy = null;
    private int invEnemyHp = 0;
    private int invEnemyMaxHp = 0;
    private float invPlayerBaseX = 0f;
    private float invPlayerBaseY = 0f;
    private float invEnemyBaseX = 0f;
    private float invEnemyBaseY = 0f;
    private int invEnemyViewW = 0;
    private int invEnemyViewH = 0;
    private int preInvasionViewW = 0;
    private float preInvasionPosX = 0f;
    private float preInvasionPosY = 0f;
    private int invExpandedW = 0;

    private LinearLayout invasionBannerContainer;
    private TextView invasionBannerText;
    private WindowManager.LayoutParams invasionBannerParams;

    private LinearLayout invasionEnemyHudContainer;
    private TextView invasionEnemyNameText;
    private View invasionEnemyHpFill;
    private TextView invasionEnemyHpText;
    private TextView invasionEnemyDmgText;
    private WindowManager.LayoutParams invasionEnemyHudParams;

    private LinearLayout invasionPlayerHudContainer;
    private View invasionPlayerHpFill;
    private TextView invasionPlayerHpText;
    private TextView invasionPlayerDmgText;
    private WindowManager.LayoutParams invasionPlayerHudParams;

    private TextView invasionAssistBtn;
    private WindowManager.LayoutParams invasionAssistParams;

    private final Runnable invasionTurnRunnable = new Runnable() {
        @Override
        public void run() {
            stepInvasionTurn();
        }
    };
    private final Runnable invasionCleanupRunnable = new Runnable() {
        @Override
        public void run() {
            cleanupInvasionWindows();
        }
    };
    private final Runnable invasionFxResetRunnable = new Runnable() {
        @Override
        public void run() {
            resetInvasionStrikeVisuals();
        }
    };

    private final BroadcastReceiver screenStateReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (intent == null || intent.getAction() == null) return;
            String action = intent.getAction();
            if (Intent.ACTION_SCREEN_OFF.equals(action)) {
                isScreenInteractive = false;
                stopOverlayTts();
                physicsHandler.removeCallbacks(physicsRunnable);
                physicsStarted = false;
                if (webView != null) {
                    try {
                        webView.evaluateJavascript("window.__overlayPaused=true;", null);
                        webView.onPause();
                    } catch (Exception ignored) {}
                }
            } else if (Intent.ACTION_SCREEN_ON.equals(action) || Intent.ACTION_USER_PRESENT.equals(action)) {
                isScreenInteractive = true;
                if (webView != null) {
                    try {
                        webView.onResume();
                        webView.evaluateJavascript("window.__overlayPaused=false;", null);
                    } catch (Exception ignored) {}
                }
                if (isRunning && floatingView != null && params != null) {
                    long nowMs = System.currentTimeMillis();
                    advanceOverlayHungerClock(nowMs);
                    if (nextEvoTriggerMs > 0L && nowMs >= nextEvoTriggerMs && nextEvoPayloadJson != null && !nextEvoPayloadJson.isEmpty()) {
                        performNativeBackgroundEvolution(nowMs);
                    }
                    refreshScreenMetrics();
                    if (!isFlyingPet && petState != PetState.OFF_SCREEN) {
                        currentRowIndex = Math.max(0, Math.min(currentRowIndex, rowYs.length - 1));
                        posY = getTopYForFootY(rowYs[currentRowIndex]);
                        applyWindowPosition();
                    }
                    if (!physicsStarted) {
                        physicsStarted = true;
                        physicsHandler.postDelayed(physicsRunnable, 120);
                    }
                    OverlayPlugin.notifyOverlayStateChanged(true);
                }
            }
        }
    };

    private final Runnable physicsRunnable = new Runnable() {
        @Override
        public void run() {
            if (!isRunning || floatingView == null || params == null || !isScreenInteractive) {
                physicsStarted = false;
                return;
            }
            stepPhysics(System.currentTimeMillis());
            physicsHandler.postDelayed(this, FRAME_MS);
        }
    };

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            isScreenInteractive = Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT_WATCH
                ? pm.isInteractive()
                : pm.isScreenOn();
        }
        ensureForegroundStarted();
        registerScreenReceiver();
        initOverlayTts();
        serviceStartedAtMs = System.currentTimeMillis();
        lastInvasionCheckMs = serviceStartedAtMs;
    }

    private boolean isOverlayGoogleTtsInstalled() {
        try {
            getPackageManager().getPackageInfo("com.google.android.tts", 0);
            return true;
        } catch (Exception ignored) {
            return false;
        }
    }

    private boolean isOverlayOnline() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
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

    private void onOverlayTtsReady() {
        overlayTtsReady = true;
        try {
            if (overlayTts != null && overlayTts.isLanguageAvailable(Locale.US) >= TextToSpeech.LANG_AVAILABLE) {
                overlayTts.setLanguage(Locale.US);
            }
        } catch (Exception ignored) {}
        final String queued = pendingOverlayTtsText;
        pendingOverlayTtsText = null;
        if (queued != null && !queued.isEmpty()) {
            physicsHandler.post(new Runnable() {
                @Override
                public void run() {
                    speakOverlayMessage(queued);
                }
            });
        }
    }

    private void initOverlayTts() {
        if (overlayTts != null) return;
        try {
            final TextToSpeech.OnInitListener fallbackListener = new TextToSpeech.OnInitListener() {
                @Override
                public void onInit(int status) {
                    if (status == TextToSpeech.SUCCESS && overlayTts != null) {
                        onOverlayTtsReady();
                    } else {
                        overlayTtsReady = false;
                    }
                }
            };
            if (isOverlayGoogleTtsInstalled()) {
                overlayTts = new TextToSpeech(getApplicationContext(), new TextToSpeech.OnInitListener() {
                    @Override
                    public void onInit(int status) {
                        if (status == TextToSpeech.SUCCESS && overlayTts != null) {
                            onOverlayTtsReady();
                        } else {
                            try {
                                if (overlayTts != null) overlayTts.shutdown();
                            } catch (Exception ignored) {}
                            try {
                                overlayTts = new TextToSpeech(getApplicationContext(), fallbackListener);
                            } catch (Exception ignored) {
                                overlayTts = null;
                                overlayTtsReady = false;
                            }
                        }
                    }
                }, "com.google.android.tts");
            } else {
                overlayTts = new TextToSpeech(getApplicationContext(), fallbackListener);
            }
        } catch (Exception ignored) {
            overlayTts = null;
            overlayTtsReady = false;
        }
    }

    private void stopOverlayTts() {
        overlayAudioEpoch += 1L;
        pendingOverlayTtsText = null;
        if (overlayMediaPlayer != null) {
            try {
                if (overlayMediaPlayer.isPlaying()) {
                    overlayMediaPlayer.stop();
                }
            } catch (Exception ignored) {}
            try {
                overlayMediaPlayer.release();
            } catch (Exception ignored) {}
            overlayMediaPlayer = null;
        }
        if (overlayAudioTempFile != null) {
            try {
                if (overlayAudioTempFile.exists()) overlayAudioTempFile.delete();
            } catch (Exception ignored) {}
            overlayAudioTempFile = null;
        }
        if (overlayTts != null) {
            try {
                overlayTts.stop();
            } catch (Exception ignored) {}
        }
    }

    private void selectOverlayTtsVoice(TextToSpeech tts, String targetGender) {
        if (tts == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.LOLLIPOP) return;
        try {
            Set<Voice> voices = tts.getVoices();
            if (voices == null || voices.isEmpty()) return;

            String target = targetGender != null ? targetGender.toLowerCase(Locale.US) : "male";
            String preset = voicePresetTag != null ? voicePresetTag.toLowerCase(Locale.US) : "";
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
                boolean online = isOverlayOnline();
                if (v.isNetworkConnectionRequired()) {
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
                if (topTier.size() > 1 && currentSpeciesId != null && !currentSpeciesId.isEmpty()) {
                    pickIdx = Math.abs(currentSpeciesId.toLowerCase(Locale.US).hashCode()) % topTier.size();
                }
                tts.setVoice(topTier.get(pickIdx));
            }
        } catch (Exception ignored) {}
    }

    private List<String> resolveNativeSpeakEndpoints() {
        List<String> list = new ArrayList<>();
        if (preferredOverlaySpeakUrl != null && !preferredOverlaySpeakUrl.isEmpty()) {
            list.add(preferredOverlaySpeakUrl);
        }
        if (speakEndpointsJson != null && !speakEndpointsJson.isEmpty()) {
            try {
                JSONArray arr = new JSONArray(speakEndpointsJson);
                for (int i = 0; i < arr.length(); i++) {
                    String u = arr.optString(i, "").trim();
                    if ((u.startsWith("https://") || u.startsWith("http://"))
                        && !u.contains("localhost")
                        && !u.contains("127.0.0.1")
                        && !list.contains(u)) {
                        list.add(u);
                    }
                }
            } catch (Exception ignored) {}
        }
        if (talkEndpointsJson != null && !talkEndpointsJson.isEmpty()) {
            try {
                JSONArray arr = new JSONArray(talkEndpointsJson);
                for (int i = 0; i < arr.length(); i++) {
                    String u = arr.optString(i, "").trim();
                    if ((u.startsWith("https://") || u.startsWith("http://"))
                        && !u.contains("localhost")
                        && !u.contains("127.0.0.1")
                        && u.contains("/api/digimon/talk")) {
                        String derived = u.replace("/api/digimon/talk", "/api/digimon/speak");
                        if (!list.contains(derived)) {
                            list.add(derived);
                        }
                    }
                }
            } catch (Exception ignored) {}
        }
        String[] fallbacks = new String[] { DEFAULT_CLOUD_RUN_SPEAK_URL, DEFAULT_SHARED_SPEAK_URL, DEFAULT_DEV_SPEAK_URL };
        for (String fb : fallbacks) {
            if (!list.contains(fb)) {
                list.add(fb);
            }
        }
        return list;
    }

    private byte[] postSpeakRequest(String targetUrl, String bodyJson) {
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
                conn.setConnectTimeout(5000);
                conn.setReadTimeout(18000);
                conn.setDoOutput(true);
                byte[] outBytes = (bodyJson != null ? bodyJson : "{}").getBytes("UTF-8");
                conn.setFixedLengthStreamingMode(outBytes.length);
                try (OutputStream os = conn.getOutputStream()) {
                    os.write(outBytes);
                    os.flush();
                }

                code = conn.getResponseCode();
                if (code >= 300 && code < 400) {
                    String location = conn.getHeaderField("Location");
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
                    synchronized (failedOverlaySpeakHostsUntil) {
                        failedOverlaySpeakHostsUntil.put(targetUrl, System.currentTimeMillis() + 60_000L);
                    }
                    return null;
                }
                break;
            }

            if (conn == null || code < 200 || code >= 300) {
                if (code == 401 || code == 403 || code == 404) {
                    synchronized (failedOverlaySpeakHostsUntil) {
                        failedOverlaySpeakHostsUntil.put(targetUrl, System.currentTimeMillis() + 60_000L);
                    }
                }
                return null;
            }

            String contentType = conn.getContentType();
            if (contentType != null && contentType.toLowerCase(Locale.US).contains("text/html")) {
                return null;
            }

            InputStream stream = conn.getInputStream();
            if (stream == null) return null;
            StringBuilder sb = new StringBuilder();
            BufferedReader reader = new BufferedReader(new InputStreamReader(stream, "UTF-8"));
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line);
            }
            reader.close();

            String raw = sb.toString().trim();
            if (raw.isEmpty() || raw.startsWith("<")) return null;
            JSONObject obj = new JSONObject(raw);
            if (!obj.optBoolean("success", false)) return null;
            String audioBase64 = obj.optString("audioBase64", "").trim();
            if (audioBase64.isEmpty()) return null;
            byte[] decoded = Base64.decode(audioBase64, Base64.DEFAULT);
            return (decoded != null && decoded.length >= 12) ? decoded : null;
        } catch (Exception ignored) {
            return null;
        } finally {
            if (conn != null) {
                try {
                    conn.disconnect();
                } catch (Exception ignored) {}
            }
        }
    }

    private boolean playOverlayWavBytes(byte[] audioBytes, final long myEpoch) {
        if (audioBytes == null || audioBytes.length < 12 || myEpoch != overlayAudioEpoch || !isRunning) {
            return false;
        }
        File readyFile = null;
        try {
            File audioDir = new File(getCacheDir(), "digipet_overlay_audio");
            if (!audioDir.exists()) audioDir.mkdirs();
            File[] oldFiles = audioDir.listFiles();
            if (oldFiles != null) {
                for (File old : oldFiles) {
                    if (old.isFile() && old.lastModified() < System.currentTimeMillis() - 60_000L) {
                        old.delete();
                    }
                }
            }
            readyFile = new File(audioDir, "fp_voice_" + myEpoch + ".wav");
            try (FileOutputStream fos = new FileOutputStream(readyFile)) {
                fos.write(audioBytes);
                fos.flush();
            }

            if (myEpoch != overlayAudioEpoch) {
                if (readyFile.exists()) readyFile.delete();
                return true;
            }

            final MediaPlayer mp = new MediaPlayer();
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
            mp.setVolume(0.95f, 0.95f);
            mp.prepare();

            float targetRate = Math.max(0.80f, Math.min(1.28f, neuralPlaybackRate));
            float targetPitch = Math.max(0.75f, Math.min(1.32f, neuralPlaybackPitch));
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M &&
                (Math.abs(targetRate - 1.0f) > 0.01f || Math.abs(targetPitch - 1.0f) > 0.01f)) {
                try {
                    PlaybackParams pp = mp.getPlaybackParams();
                    if (pp == null) pp = new PlaybackParams();
                    pp.setSpeed(targetRate);
                    pp.setPitch(targetPitch);
                    mp.setPlaybackParams(pp);
                } catch (Exception ignored) {}
            }

            overlayMediaPlayer = mp;
            overlayAudioTempFile = readyFile;
            final File cleanupFile = readyFile;

            mp.setOnCompletionListener(new MediaPlayer.OnCompletionListener() {
                @Override
                public void onCompletion(MediaPlayer player) {
                    try {
                        player.release();
                    } catch (Exception ignored) {}
                    if (overlayMediaPlayer == player) overlayMediaPlayer = null;
                    if (cleanupFile.exists()) cleanupFile.delete();
                    if (overlayAudioTempFile == cleanupFile) overlayAudioTempFile = null;
                }
            });
            mp.setOnErrorListener(new MediaPlayer.OnErrorListener() {
                @Override
                public boolean onError(MediaPlayer player, int what, int extra) {
                    try {
                        player.release();
                    } catch (Exception ignored) {}
                    if (overlayMediaPlayer == player) overlayMediaPlayer = null;
                    if (cleanupFile.exists()) cleanupFile.delete();
                    if (overlayAudioTempFile == cleanupFile) overlayAudioTempFile = null;
                    return true;
                }
            });

            mp.start();
            return true;
        } catch (Exception ignored) {
            if (readyFile != null && readyFile.exists()) {
                readyFile.delete();
            }
            return false;
        }
    }

    private void resolveFallbackVoiceIdentity(String[] outVoiceAndGender, float[] outPitchAndRate) {
        String stg = petStage != null ? petStage.toLowerCase(Locale.US) : "rookie";
        String sp = currentSpeciesId != null
            ? currentSpeciesId.toLowerCase(Locale.US).replaceAll("[^a-z0-9]", "")
            : "agumon";

        float pitch = 1.08f;
        float rate = 1.03f;
        String gender = "male";
        String neuralName = "Puck";

        if ("fresh".equals(stg) || "in-training".equals(stg)) {
            pitch = 1.30f; rate = 1.07f; gender = "young"; neuralName = "Zephyr";
        } else if ("champion".equals(stg)) {
            pitch = 0.88f; rate = 0.97f; gender = "male"; neuralName = "Fenrir";
        } else if ("ultimate".equals(stg)) {
            pitch = 0.82f; rate = 0.94f; gender = "male"; neuralName = "Charon";
        } else if ("mega".equals(stg)) {
            pitch = 0.77f; rate = 0.92f; gender = "male"; neuralName = "Charon";
        }

        if ("agumon".equals(sp)) { pitch = 1.02f; rate = 1.03f; gender = "male"; neuralName = "Puck"; }
        else if ("gabumon".equals(sp)) { pitch = 0.97f; rate = 0.96f; gender = "male"; neuralName = "Puck"; }
        else if ("tentomon".equals(sp)) { pitch = 1.09f; rate = 1.09f; gender = "male"; neuralName = "Puck"; }
        else if ("gomamon".equals(sp)) { pitch = 1.05f; rate = 1.06f; gender = "male"; neuralName = "Puck"; }
        else if ("veemon".equals(sp)) { pitch = 1.11f; rate = 1.08f; gender = "male"; neuralName = "Puck"; }
        else if ("guilmon".equals(sp)) { pitch = 0.99f; rate = 0.95f; gender = "male"; neuralName = "Puck"; }
        else if ("wormmon".equals(sp)) { pitch = 1.16f; rate = 0.96f; gender = "male"; neuralName = "Puck"; }
        else if ("impmon".equals(sp)) { pitch = 1.14f; rate = 1.08f; gender = "male"; neuralName = "Puck"; }
        else if ("demidevilmon".equals(sp) || "demidevimon".equals(sp)) { pitch = 1.24f; rate = 1.09f; gender = "male"; neuralName = "Puck"; }
        else if ("patamon".equals(sp)) { pitch = 1.30f; rate = 1.06f; gender = "young"; neuralName = "Zephyr"; }
        else if ("terriermon".equals(sp)) { pitch = 1.15f; rate = 0.97f; gender = "young"; neuralName = "Zephyr"; }
        else if ("biyomon".equals(sp) || "palmon".equals(sp) || "salamon".equals(sp) || "lalamon".equals(sp)) {
            pitch = 1.24f; rate = 1.03f; gender = "female"; neuralName = "Zephyr";
        } else if ("renamon".equals(sp) || "kyubimon".equals(sp) || "taomon".equals(sp) || "sakuyamon".equals(sp)) {
            pitch = 0.96f; rate = 0.92f; gender = "female"; neuralName = "Kore";
        } else if ("gatomon".equals(sp) || "blacktailmon".equals(sp)) {
            pitch = 1.10f; rate = 1.01f; gender = "female"; neuralName = "Kore";
        } else if ("angewomon".equals(sp) || "birdramon".equals(sp) || "garudamon".equals(sp) || "phoenixmon".equals(sp) || "rosemon".equals(sp) || "magnadramon".equals(sp)) {
            pitch = 1.03f; rate = 0.94f; gender = "female"; neuralName = "Zephyr";
        } else if ("lillymon".equals(sp)) {
            pitch = 1.30f; rate = 1.04f; gender = "female"; neuralName = "Zephyr";
        } else if ("angemon".equals(sp) || "magnaangemon".equals(sp) || "seraphimon".equals(sp) || "leomon".equals(sp)) {
            pitch = 0.78f; rate = 0.91f; gender = "male"; neuralName = "Charon";
        } else if ("greymon".equals(sp) || "metalgreymon".equals(sp) || "wargreymon".equals(sp) || "growlmon".equals(sp) || "wargrowlmon".equals(sp)) {
            pitch = 0.77f; rate = 0.93f; gender = "male"; neuralName = "Charon";
        } else if ("blackwargreymon".equals(sp) || "devimon".equals(sp) || "myotismon".equals(sp) || "malomyotismon".equals(sp) || "machinedramon".equals(sp)) {
            pitch = 0.72f; rate = 0.89f; gender = "male"; neuralName = "Charon";
        } else if ("etemon".equals(sp)) {
            pitch = 0.96f; rate = 1.04f; gender = "male"; neuralName = "Fenrir";
        }

        if (neuralVoiceName != null && !neuralVoiceName.trim().isEmpty()) {
            String synced = neuralVoiceName.trim();
            if ("Leda".equals(synced) || "Aoede".equals(synced)) {
                neuralName = "Zephyr";
            } else if ("Orus".equals(synced)) {
                neuralName = "Charon";
            } else {
                neuralName = synced;
            }
        }
        if (voiceGender != null && !voiceGender.trim().isEmpty()) {
            gender = voiceGender.trim();
        }
        if (voicePitch > 0.4f) {
            pitch = Math.max(0.55f, Math.min(1.65f, voicePitch));
        }
        if (voiceRate > 0.4f) {
            rate = Math.max(0.70f, Math.min(1.40f, voiceRate));
        }
        outVoiceAndGender[0] = neuralName;
        outVoiceAndGender[1] = gender;
        outPitchAndRate[0] = pitch;
        outPitchAndRate[1] = rate;
    }

    private void speakViaOverlaySystemTts(String clean, String resolvedGender, float resolvedPitch, float resolvedRate) {
        if (!overlayTtsReady || overlayTts == null) {
            pendingOverlayTtsText = clean;
            initOverlayTts();
            return;
        }
        try {
            selectOverlayTtsVoice(overlayTts, resolvedGender);
            overlayTts.setPitch(resolvedPitch);
            overlayTts.setSpeechRate(resolvedRate);
            Bundle params = new Bundle();
            params.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, 0.95f);
            params.putInt(TextToSpeech.Engine.KEY_PARAM_STREAM, AudioManager.STREAM_MUSIC);
            overlayTts.speak(clean, TextToSpeech.QUEUE_FLUSH, params, "fp_tts_" + System.currentTimeMillis());
        } catch (Exception ignored) {}
    }

    private void speakOverlayMessage(String rawText) {
        if (rawText == null || rawText.trim().isEmpty() || !isScreenInteractive || isPetSleeping) return;
        try {
            SharedPreferences prefs = getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE);
            if (prefs.getBoolean("soundMuted", false)) return;
        } catch (Exception ignored) {}

        final String clean = rawText
            .replaceAll("\\*[^*]{1,40}\\*", " ")
            .replaceAll("[\\p{So}\\p{Cn}]", " ")
            .replaceAll("\\s+", " ")
            .trim();
        if (clean.isEmpty()) return;

        stopOverlayTts();
        final long myEpoch = overlayAudioEpoch;

        final String[] voiceAndGender = new String[2];
        final float[] pitchAndRate = new float[2];
        resolveFallbackVoiceIdentity(voiceAndGender, pitchAndRate);
        final String targetNeuralVoice = voiceAndGender[0];
        final String targetGender = voiceAndGender[1];
        final float targetPitch = pitchAndRate[0];
        final float targetRate = pitchAndRate[1];
        final String targetStyle = (neuralVoiceStyle != null && !neuralVoiceStyle.trim().isEmpty())
            ? neuralVoiceStyle.trim()
            : ("Speak conversationally in character as " + currentSpeciesName + " with natural contractions and lively pacing.");

        final String cacheKey = targetNeuralVoice + "|" + targetStyle + "|" + clean;
        byte[] cachedBytes = null;
        synchronized (overlayAudioCache) {
            cachedBytes = overlayAudioCache.get(cacheKey);
        }
        if (cachedBytes != null) {
            if (playOverlayWavBytes(cachedBytes, myEpoch)) {
                return;
            }
        }

        final List<String> speakEndpoints = resolveNativeSpeakEndpoints();
        String bodyStr;
        try {
            JSONObject payload = new JSONObject();
            payload.put("text", clean);
            payload.put("voiceName", targetNeuralVoice);
            payload.put("style", targetStyle);
            bodyStr = payload.toString();
        } catch (Exception e) {
            bodyStr = "{\"text\":" + JSONObject.quote(clean) + ",\"voiceName\":" + JSONObject.quote(targetNeuralVoice) + "}";
        }
        final String requestBodyJson = bodyStr;

        new Thread(new Runnable() {
            @Override
            public void run() {
                byte[] wavBytes = null;
                long nowMs = System.currentTimeMillis();
                List<String> eligibleEndpoints = new ArrayList<>();
                synchronized (failedOverlaySpeakHostsUntil) {
                    for (String endpoint : speakEndpoints) {
                        Long until = failedOverlaySpeakHostsUntil.get(endpoint);
                        if (until == null || nowMs >= until) {
                            eligibleEndpoints.add(endpoint);
                        }
                    }
                }
                List<String> attemptPool = eligibleEndpoints.isEmpty() ? speakEndpoints : eligibleEndpoints;
                for (String endpoint : attemptPool) {
                    if (myEpoch != overlayAudioEpoch || !isRunning) return;
                    wavBytes = postSpeakRequest(endpoint, requestBodyJson);
                    if (wavBytes != null) {
                        preferredOverlaySpeakUrl = endpoint;
                        synchronized (failedOverlaySpeakHostsUntil) {
                            failedOverlaySpeakHostsUntil.remove(endpoint);
                        }
                        synchronized (overlayAudioCache) {
                            overlayAudioCache.put(cacheKey, wavBytes);
                        }
                        break;
                    }
                }
                final byte[] readyWav = wavBytes;
                physicsHandler.post(new Runnable() {
                    @Override
                    public void run() {
                        if (myEpoch != overlayAudioEpoch || !isRunning || !isScreenInteractive || isPetSleeping) {
                            return;
                        }
                        if (readyWav != null && playOverlayWavBytes(readyWav, myEpoch)) {
                            return;
                        }
                        speakViaOverlaySystemTts(clean, targetGender, targetPitch, targetRate);
                    }
                });
            }
        }).start();
    }

    private void registerScreenReceiver() {
        if (screenReceiverRegistered) return;
        try {
            IntentFilter filter = new IntentFilter();
            filter.addAction(Intent.ACTION_SCREEN_OFF);
            filter.addAction(Intent.ACTION_SCREEN_ON);
            filter.addAction(Intent.ACTION_USER_PRESENT);
            if (Build.VERSION.SDK_INT >= 33) {
                registerReceiver(screenStateReceiver, filter, Context.RECEIVER_EXPORTED);
            } else {
                registerReceiver(screenStateReceiver, filter);
            }
            screenReceiverRegistered = true;
        } catch (Exception ignored) {
            screenReceiverRegistered = false;
        }
    }

    private void unregisterScreenReceiver() {
        if (!screenReceiverRegistered) return;
        try {
            unregisterReceiver(screenStateReceiver);
        } catch (Exception ignored) {}
        screenReceiverRegistered = false;
    }

    private void markOverlayShouldRun(boolean shouldRun) {
        getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE)
            .edit()
            .putBoolean("overlayShouldRun", shouldRun)
            .apply();
    }

    private void saveOverlayLaunchConfig(Intent intent) {
        if (intent == null) return;
        SharedPreferences.Editor ed = getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE).edit();
        ed.putBoolean("overlayShouldRun", true);
        if (intent.hasExtra("speciesName")) ed.putString("savedSpeciesName", intent.getStringExtra("speciesName"));
        if (intent.hasExtra("speciesId")) ed.putString("savedSpeciesId", intent.getStringExtra("speciesId"));
        if (intent.hasExtra("attribute")) ed.putString("savedAttribute", intent.getStringExtra("attribute"));
        if (intent.hasExtra("speciesType")) ed.putString("savedSpeciesType", intent.getStringExtra("speciesType"));
        if (intent.hasExtra("description")) ed.putString("savedDescription", intent.getStringExtra("description"));
        if (intent.hasExtra("signatureMove")) ed.putString("savedSignatureMove", intent.getStringExtra("signatureMove"));
        if (intent.hasExtra("crestName")) ed.putString("savedCrestName", intent.getStringExtra("crestName"));
        if (intent.hasExtra("tamerName")) ed.putString("savedTamerName", intent.getStringExtra("tamerName"));
        if (intent.hasExtra("playerName")) ed.putString("savedPlayerName", intent.getStringExtra("playerName"));
        if (intent.hasExtra("tamerProfileJson")) ed.putString("savedTamerProfileJson", intent.getStringExtra("tamerProfileJson"));
        if (intent.hasExtra("talkEndpointsJson")) ed.putString("savedTalkEndpointsJson", intent.getStringExtra("talkEndpointsJson"));
        if (intent.hasExtra("speakEndpointsJson")) ed.putString("savedSpeakEndpointsJson", intent.getStringExtra("speakEndpointsJson"));
        if (intent.hasExtra("voicePresetTag")) ed.putString("savedVoicePresetTag", intent.getStringExtra("voicePresetTag"));
        if (intent.hasExtra("neuralVoiceName")) ed.putString("savedNeuralVoiceName", intent.getStringExtra("neuralVoiceName"));
        if (intent.hasExtra("neuralVoiceStyle")) ed.putString("savedNeuralVoiceStyle", intent.getStringExtra("neuralVoiceStyle"));
        if (intent.hasExtra("voicePitch")) ed.putFloat("savedVoicePitch", intent.getFloatExtra("voicePitch", -1f));
        if (intent.hasExtra("voiceRate")) ed.putFloat("savedVoiceRate", intent.getFloatExtra("voiceRate", -1f));
        if (intent.hasExtra("neuralPlaybackRate")) ed.putFloat("savedNeuralPlaybackRate", intent.getFloatExtra("neuralPlaybackRate", 1.0f));
        if (intent.hasExtra("neuralPlaybackPitch")) ed.putFloat("savedNeuralPlaybackPitch", intent.getFloatExtra("neuralPlaybackPitch", 1.0f));
        if (intent.hasExtra("voiceGender")) ed.putString("savedVoiceGender", intent.getStringExtra("voiceGender"));
        if (intent.hasExtra("strength")) ed.putInt("savedStrength", intent.getIntExtra("strength", 50));
        if (intent.hasExtra("weight")) ed.putInt("savedWeight", intent.getIntExtra("weight", 20));
        if (intent.hasExtra("battlesWon")) ed.putInt("savedBattlesWon", intent.getIntExtra("battlesWon", 0));
        if (intent.hasExtra("battlesTotal")) ed.putInt("savedBattlesTotal", intent.getIntExtra("battlesTotal", 0));
        if (intent.hasExtra("careMistakes")) ed.putInt("savedCareMistakes", intent.getIntExtra("careMistakes", 0));
        if (intent.hasExtra("lastFedFood")) ed.putString("activeFoodKind", normalizeFoodKind(intent.getStringExtra("lastFedFood")));
        if (intent.hasExtra("spriteUrl")) ed.putString("savedSpriteUrl", intent.getStringExtra("spriteUrl"));
        if (intent.hasExtra("sheetWidth")) ed.putInt("savedSheetWidth", intent.getIntExtra("sheetWidth", 200));
        if (intent.hasExtra("sheetHeight")) ed.putInt("savedSheetHeight", intent.getIntExtra("sheetHeight", 200));
        if (intent.hasExtra("stageWidth")) ed.putInt("savedStageWidth", intent.getIntExtra("stageWidth", 0));
        if (intent.hasExtra("stageHeight")) ed.putInt("savedStageHeight", intent.getIntExtra("stageHeight", 0));
        if (intent.hasExtra("groundOffset")) ed.putInt("savedGroundOffset", intent.getIntExtra("groundOffset", 0));
        if (intent.hasExtra("frameX")) ed.putInt("savedFrameX", intent.getIntExtra("frameX", 2));
        if (intent.hasExtra("frameY")) ed.putInt("savedFrameY", intent.getIntExtra("frameY", 2));
        if (intent.hasExtra("frameW")) ed.putInt("savedFrameW", intent.getIntExtra("frameW", 48));
        if (intent.hasExtra("frameH")) ed.putInt("savedFrameH", intent.getIntExtra("frameH", 48));
        if (intent.hasExtra("frameRotate")) ed.putInt("savedFrameRotate", intent.getIntExtra("frameRotate", 0));
        if (intent.hasExtra("standingFramesJson")) ed.putString("savedStandingFramesJson", intent.getStringExtra("standingFramesJson"));
        if (intent.hasExtra("walkingFramesJson")) ed.putString("savedWalkingFramesJson", intent.getStringExtra("walkingFramesJson"));
        if (intent.hasExtra("sleepingFramesJson")) ed.putString("savedSleepingFramesJson", intent.getStringExtra("sleepingFramesJson"));
        if (intent.hasExtra("eatingFramesJson")) ed.putString("savedEatingFramesJson", intent.getStringExtra("eatingFramesJson"));
        if (intent.hasExtra("faintFramesJson")) {
            String fj = intent.getStringExtra("faintFramesJson");
            lastDimFaintJson = fj != null ? fj : "[]";
            ed.putString("savedFaintFramesJson", lastDimFaintJson);
        }
        if (intent.hasExtra("quotesJson")) ed.putString("savedQuotesJson", intent.getStringExtra("quotesJson"));
        if (intent.hasExtra("gridRowRatiosJson")) ed.putString("savedGridRowRatiosJson", intent.getStringExtra("gridRowRatiosJson"));
        if (intent.hasExtra("isFlying")) ed.putBoolean("savedIsFlying", intent.getBooleanExtra("isFlying", false));
        if (intent.hasExtra("isSleeping")) ed.putBoolean("savedIsSleeping", intent.getBooleanExtra("isSleeping", false));
        if (intent.hasExtra("overlayScale")) {
            float incScale = intent.getFloatExtra("overlayScale", 0.85f);
            ed.putFloat("overlayScale", Math.max(0.45f, Math.min(1.35f, incScale)));
        }
        if (intent.hasExtra("nextEvoTriggerMsStr")) ed.putString("savedNextEvoTriggerMsStr", intent.getStringExtra("nextEvoTriggerMsStr"));
        if (intent.hasExtra("nextEvoPayloadJson")) ed.putString("savedNextEvoPayloadJson", intent.getStringExtra("nextEvoPayloadJson"));
        if (intent.hasExtra("sleepWakeAtMsStr")) ed.putString("savedSleepWakeAtMsStr", intent.getStringExtra("sleepWakeAtMsStr"));
        if (intent.hasExtra("playerMaxHp")) ed.putInt("savedInvPlayerMaxHp", intent.getIntExtra("playerMaxHp", 0));
        if (intent.hasExtra("playerHp")) ed.putInt("savedInvPlayerHp", intent.getIntExtra("playerHp", 0));
        if (intent.hasExtra("playerOffense")) ed.putInt("savedInvPlayerOffense", intent.getIntExtra("playerOffense", 0));
        if (intent.hasExtra("playerDefense")) ed.putInt("savedInvPlayerDefense", intent.getIntExtra("playerDefense", 0));
        if (intent.hasExtra("playerSpeed")) ed.putInt("savedInvPlayerSpeed", intent.getIntExtra("playerSpeed", 0));
        if (intent.hasExtra("playerMoveName")) ed.putString("savedInvPlayerMoveName", intent.getStringExtra("playerMoveName"));
        if (intent.hasExtra("playerMovePower")) ed.putInt("savedInvPlayerMovePower", intent.getIntExtra("playerMovePower", 48));
        if (intent.hasExtra("playerMoveElement")) ed.putString("savedInvPlayerMoveElement", intent.getStringExtra("playerMoveElement"));
        if (intent.hasExtra("playerElement")) ed.putString("savedInvPlayerElement", intent.getStringExtra("playerElement"));
        if (intent.hasExtra("playerCritBonus")) ed.putFloat("savedInvPlayerCritBonus", intent.getFloatExtra("playerCritBonus", 0f));
        if (intent.hasExtra("playerLifestealPct")) ed.putFloat("savedInvPlayerLifestealPct", intent.getFloatExtra("playerLifestealPct", 0f));
        if (intent.hasExtra("playerBitsMult")) ed.putFloat("savedInvPlayerBitsMult", intent.getFloatExtra("playerBitsMult", 1f));
        if (intent.hasExtra("invasionPoolJson")) ed.putString("savedInvasionPoolJson", intent.getStringExtra("invasionPoolJson"));
        if (intent.hasExtra("recoverySmallStock")) ed.putInt("lastKnownRecoverySmallStock", Math.max(0, intent.getIntExtra("recoverySmallStock", 0)));
        if (intent.hasExtra("recoveryMediumStock")) ed.putInt("lastKnownRecoveryMediumStock", Math.max(0, intent.getIntExtra("recoveryMediumStock", 0)));
        if (intent.hasExtra("recoveryLargeStock")) ed.putInt("lastKnownRecoveryLargeStock", Math.max(0, intent.getIntExtra("recoveryLargeStock", 0)));
        if (intent.hasExtra("recoveryMaxStock")) ed.putInt("lastKnownRecoveryMaxStock", Math.max(0, intent.getIntExtra("recoveryMaxStock", 0)));
        ed.apply();
    }

    private void ensureForegroundStarted() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) {
                    NotificationChannel ch = new NotificationChannel(
                        FOREGROUND_CHANNEL_ID,
                        "Floating Digimon Companion",
                        NotificationManager.IMPORTANCE_MIN
                    );
                    ch.setDescription("Keeps your floating Digimon active across apps and screen lock.");
                    ch.setShowBadge(false);
                    ch.setSound(null, null);
                    ch.enableVibration(false);
                    ch.enableLights(false);
                    ch.setLockscreenVisibility(Notification.VISIBILITY_SECRET);
                    nm.createNotificationChannel(ch);
                }
            }

            int piFlags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
                ? PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                : PendingIntent.FLAG_UPDATE_CURRENT;

            Intent openIntent = new Intent(this, MainActivity.class);
            openIntent.setFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK |
                Intent.FLAG_ACTIVITY_SINGLE_TOP |
                Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
            );
            PendingIntent openPi = PendingIntent.getActivity(this, 4101, openIntent, piFlags);

            Intent stopIntent = new Intent(this, FloatingPetService.class);
            stopIntent.setAction("STOP");
            PendingIntent stopPi = PendingIntent.getService(this, 4102, stopIntent, piFlags);

            String petTitle = (currentSpeciesName != null && !currentSpeciesName.isEmpty())
                ? currentSpeciesName + " is roaming"
                : "Digimon companion is roaming";

            Notification notification = new NotificationCompat.Builder(this, FOREGROUND_CHANNEL_ID)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(petTitle)
                .setContentText("Tap to open Digivice")
                .setPriority(NotificationCompat.PRIORITY_MIN)
                .setCategory(NotificationCompat.CATEGORY_SERVICE)
                .setVisibility(NotificationCompat.VISIBILITY_SECRET)
                .setOngoing(true)
                .setSilent(true)
                .setShowWhen(false)
                .setLocalOnly(true)
                .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_DEFERRED)
                .setContentIntent(openPi)
                .addAction(0, "Close", stopPi)
                .build();

            if (Build.VERSION.SDK_INT >= 34) {
                startForeground(FOREGROUND_NOTIF_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
            } else {
                startForeground(FOREGROUND_NOTIF_ID, notification);
            }
            foregroundActive = true;
        } catch (Exception ignored) {
            // Safe guard
        }
    }

    private void stopForegroundCompat() {
        if (!foregroundActive) return;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                stopForeground(STOP_FOREGROUND_REMOVE);
            } else {
                stopForeground(true);
            }
        } catch (Exception ignored) {}
        foregroundActive = false;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        ensureForegroundStarted();

        if (intent != null && "STOP".equals(intent.getAction())) {
            markOverlayShouldRun(false);
            stopForegroundCompat();
            stopSelf();
            return START_NOT_STICKY;
        }

        if (intent != null && "DEPART_BATTLE".equals(intent.getAction())) {
            startBattleDepartureSequence(intent.getStringExtra("reason"));
            return START_NOT_STICKY;
        }

        if (intent != null && "SET_OVERLAY_SCALE".equals(intent.getAction())) {
            float rawScale = intent.getFloatExtra("overlayScale", overlayScale);
            float clampedScale = Math.max(0.45f, Math.min(1.35f, rawScale));
            overlayScale = clampedScale;
            getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE)
                .edit()
                .putFloat("overlayScale", clampedScale)
                .apply();
            if (lastDimFrameW > 0 && lastDimFrameH > 0) {
                computeSpriteWindowDimensions(
                    lastDimStageW, lastDimStageH, lastDimFrameW, lastDimFrameH, lastDimFrameRot,
                    lastDimStandJson, lastDimWalkJson, lastDimSleepJson, lastDimEatJson
                );
                applyWindowDimensionsForSleepState(isPetSleeping || isPetUnconscious);
            }
            applyPoopWindowsScale();
            applyBallWindowScale();
            applyCareHudScale();
            if (webView != null) {
                final String jsCall = "if (window.setOverlayScale) window.setOverlayScale(" + clampedScale + ");";
                webView.post(new Runnable() {
                    @Override
                    public void run() {
                        if (webView != null) {
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT) {
                                webView.evaluateJavascript(jsCall, null);
                            } else {
                                webView.loadUrl("javascript:" + jsCall);
                            }
                        }
                    }
                });
            }
            return START_STICKY;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(this)) {
            markOverlayShouldRun(false);
            stopForegroundCompat();
            stopSelf();
            return START_NOT_STICKY;
        }

        SharedPreferences syncPrefs = getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE);
        final boolean isRestoreIntent = (intent == null) || "RESTORE_STICKY".equals(intent.getAction());
        if (isRestoreIntent && !syncPrefs.getBoolean("overlayShouldRun", false)) {
            stopForegroundCompat();
            stopSelf();
            return START_NOT_STICKY;
        }

        Intent effectiveIntent = isRestoreIntent ? null : intent;
        if (effectiveIntent != null) {
            saveOverlayLaunchConfig(effectiveIntent);
        }

        parseConfigFromIntent(effectiveIntent);
        ensureForegroundStarted();

        if (floatingView == null) {
            setupFloatingView(effectiveIntent);
        } else if (effectiveIntent != null) {
            updateFloatingView(effectiveIntent);
        }

        isRunning = true;
        OverlayPlugin.notifyOverlayStateChanged(true);
        if (isScreenInteractive && !physicsStarted) {
            physicsStarted = true;
            physicsHandler.postDelayed(physicsRunnable, 250);
        }
        return START_STICKY;
    }

    private void parseConfigFromIntent(Intent intent) {
        SharedPreferences syncPrefs = getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE);
        overlayScale = Math.max(0.45f, Math.min(1.35f, syncPrefs.getFloat("overlayScale", 0.85f)));
        long nowMs = System.currentTimeMillis();
        if (intent == null) {
            isFlyingPet = syncPrefs.getBoolean("savedIsFlying", isFlyingPet);
            isPetSleeping = syncPrefs.getBoolean("savedIsSleeping", isPetSleeping);
            currentSpeciesName = syncPrefs.getString("savedSpeciesName", currentSpeciesName);
            currentSpeciesId = syncPrefs.getString("savedSpeciesId", currentSpeciesId);
            currentAttribute = syncPrefs.getString("savedAttribute", currentAttribute);
            currentSpeciesType = syncPrefs.getString("savedSpeciesType", currentSpeciesType);
            currentDescription = syncPrefs.getString("savedDescription", currentDescription);
            currentSignatureMove = syncPrefs.getString("savedSignatureMove", currentSignatureMove);
            currentCrestName = syncPrefs.getString("savedCrestName", currentCrestName);
            currentTamerName = syncPrefs.getString("savedTamerName", currentTamerName);
            currentPlayerName = syncPrefs.getString("savedPlayerName", currentPlayerName);
            currentTamerProfileJson = syncPrefs.getString("savedTamerProfileJson", currentTamerProfileJson);
            talkEndpointsJson = syncPrefs.getString("savedTalkEndpointsJson", talkEndpointsJson);
            speakEndpointsJson = syncPrefs.getString("savedSpeakEndpointsJson", speakEndpointsJson);
            voicePresetTag = syncPrefs.getString("savedVoicePresetTag", voicePresetTag);
            neuralVoiceName = syncPrefs.getString("savedNeuralVoiceName", neuralVoiceName);
            neuralVoiceStyle = syncPrefs.getString("savedNeuralVoiceStyle", neuralVoiceStyle);
            voicePitch = syncPrefs.getFloat("savedVoicePitch", voicePitch);
            voiceRate = syncPrefs.getFloat("savedVoiceRate", voiceRate);
            neuralPlaybackRate = syncPrefs.getFloat("savedNeuralPlaybackRate", neuralPlaybackRate);
            neuralPlaybackPitch = syncPrefs.getFloat("savedNeuralPlaybackPitch", neuralPlaybackPitch);
            voiceGender = syncPrefs.getString("savedVoiceGender", voiceGender);
            petStrength = syncPrefs.getInt("savedStrength", petStrength);
            petWeight = syncPrefs.getInt("savedWeight", petWeight);
            petBattlesWon = syncPrefs.getInt("savedBattlesWon", petBattlesWon);
            petBattlesTotal = syncPrefs.getInt("savedBattlesTotal", petBattlesTotal);
            petCareMistakes = syncPrefs.getInt("savedCareMistakes", petCareMistakes);
            currentQuotesJson = syncPrefs.getString("savedQuotesJson", currentQuotesJson);
            String savedTrigger = syncPrefs.getString("savedNextEvoTriggerMsStr", "0");
            try {
                nextEvoTriggerMs = savedTrigger != null && !savedTrigger.isEmpty() ? Long.parseLong(savedTrigger) : 0L;
            } catch (Exception ignored) {
                nextEvoTriggerMs = 0L;
            }
            nextEvoPayloadJson = syncPrefs.getString("savedNextEvoPayloadJson", "");
            String savedWake = syncPrefs.getString("savedSleepWakeAtMsStr", "0");
            try {
                sleepWakeAtMs = savedWake != null && !savedWake.isEmpty() ? Long.parseLong(savedWake) : 0L;
            } catch (Exception ignored) {
                sleepWakeAtMs = 0L;
            }
            String savedRatios = syncPrefs.getString("savedGridRowRatiosJson", "");
            if (savedRatios != null && !savedRatios.isEmpty()) {
                try {
                    JSONArray arr = new JSONArray(savedRatios);
                    if (arr.length() > 0) {
                        double[] parsed = new double[arr.length()];
                        for (int i = 0; i < arr.length(); i++) {
                            double val = arr.optDouble(i, 0.90);
                            if (val < 0.12) val = 0.12;
                            if (val > 0.96) val = 0.96;
                            parsed[i] = val;
                        }
                        rowRatios = parsed;
                    }
                } catch (Exception ignored) {}
            }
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
            boolean pendingPoopCleaned = syncPrefs.getBoolean("pendingPoopCleaned", false);
            long lastOverlayPoopCleanAtMs = syncPrefs.getLong("lastOverlayPoopCleanAtMs", 0L);
            petHunger = syncPrefs.getInt("lastKnownHunger", petHunger);
            petHappiness = syncPrefs.getInt("lastKnownHappiness", petHappiness);
            petEnergy = syncPrefs.getInt("lastKnownEnergy", petEnergy);
            petPoopCount = pendingPoopCleaned ? 0 : syncPrefs.getInt("lastKnownPoopCount", petPoopCount);
            isPetSick = syncPrefs.getBoolean("lastKnownIsSick", isPetSick);
            isPetSleepy = syncPrefs.getBoolean("lastKnownIsSleepy", isPetSleepy);
            isPetInjured = syncPrefs.getBoolean("lastKnownIsInjured", isPetInjured);
            isCanEvolve = syncPrefs.getBoolean("lastKnownCanEvolve", isCanEvolve);
            petBigMeatStock = Math.max(0, syncPrefs.getInt("lastKnownMeatStock", petBigMeatStock) - pendingMeat);
            petSirloinStock = Math.max(0, syncPrefs.getInt("lastKnownSirloinStock", petSirloinStock) - pendingSirloin);
            petMushroomStock = Math.max(0, syncPrefs.getInt("lastKnownMushroomStock", petMushroomStock) - pendingMushroom);
            petBerryStock = Math.max(0, syncPrefs.getInt("lastKnownBerryStock", petBerryStock) - pendingBerry);
            petCarrotStock = Math.max(0, syncPrefs.getInt("lastKnownCarrotStock", petCarrotStock) - pendingCarrot);
            petBroccoliStock = Math.max(0, syncPrefs.getInt("lastKnownBroccoliStock", petBroccoliStock) - pendingBroccoli);
            petBananaStock = Math.max(0, syncPrefs.getInt("lastKnownBananaStock", petBananaStock) - pendingBanana);
            petMelonStock = Math.max(0, syncPrefs.getInt("lastKnownMelonStock", petMelonStock) - pendingMelon);
            petFishStock = Math.max(0, syncPrefs.getInt("lastKnownFishStock", petFishStock) - pendingFish);
            activeFoodKind = normalizeFoodKind(syncPrefs.getString("activeFoodKind", activeFoodKind));
            petVitaminStock = Math.max(0, syncPrefs.getInt("lastKnownVitStock", petVitaminStock) - pendingVit);
            petRecoverySmallStock = Math.max(0, syncPrefs.getInt("lastKnownRecoverySmallStock", petRecoverySmallStock) - Math.max(0, syncPrefs.getInt("pendingRecoverySmallUsed", 0)));
            petRecoveryMediumStock = Math.max(0, syncPrefs.getInt("lastKnownRecoveryMediumStock", petRecoveryMediumStock) - Math.max(0, syncPrefs.getInt("pendingRecoveryMediumUsed", 0)));
            petRecoveryLargeStock = Math.max(0, syncPrefs.getInt("lastKnownRecoveryLargeStock", petRecoveryLargeStock) - Math.max(0, syncPrefs.getInt("pendingRecoveryLargeUsed", 0)));
            petRecoveryMaxStock = Math.max(0, syncPrefs.getInt("lastKnownRecoveryMaxStock", petRecoveryMaxStock) - Math.max(0, syncPrefs.getInt("pendingRecoveryMaxUsed", 0)));
            petStage = syncPrefs.getString("petStage", petStage);
            isPetFrozen = syncPrefs.getBoolean("isPetFrozen", isPetFrozen);
            invPlayerMaxHp = Math.max(0, syncPrefs.getInt("savedInvPlayerMaxHp", invPlayerMaxHp));
            if (syncPrefs.contains("savedInvPlayerHp")) {
                invPlayerHp = Math.max(0, syncPrefs.getInt("savedInvPlayerHp", invPlayerHp));
            }
            isPetUnconscious = !"egg".equalsIgnoreCase(petStage) && !isPetFrozen
                && (syncPrefs.getBoolean("savedIsUnconscious", false) || (invPlayerMaxHp > 0 && invPlayerHp <= 0));
            hungerHeartMs = syncPrefs.getLong("hungerHeartMs", hungerHeartMs);
            lastHungerDropAtMs = syncPrefs.getLong("lastHungerDropAtMs", nowMs);
            poopIntervalMs = syncPrefs.getLong("poopIntervalMs", poopIntervalMs);
            lastEnergyRegenAtMs = syncPrefs.getLong("lastEnergyRegenAtMs", nowMs);
            lastHpRegenAtMs = syncPrefs.getLong("lastHpRegenAtMs", nowMs);
            if (invPlayerMaxHp > 0 && syncPrefs.contains("savedInvPlayerHp")) {
                isPetInjured = invPlayerHp <= Math.round(invPlayerMaxHp * 0.45f);
            }
            long savedPoopAt = syncPrefs.getLong("lastPoopAtMs", nowMs);
            if (pendingPoopCleaned && lastOverlayPoopCleanAtMs > savedPoopAt) {
                savedPoopAt = lastOverlayPoopCleanAtMs;
            }
            lastPoopAtMs = savedPoopAt;
            if (lastOffScreenAtMs == 0L) {
                lastOffScreenAtMs = nowMs;
            }
            advanceOverlayHungerClock(nowMs);
            updateHudStatsText();
            refreshNeedsBubbleState();
            refreshScreenMetrics();
            return;
        }
        isFlyingPet = intent.getBooleanExtra("isFlying", false);
        isPetSleeping = intent.getBooleanExtra("isSleeping", false);
        String wakeStr = intent.getStringExtra("sleepWakeAtMsStr");
        if (wakeStr != null && !wakeStr.isEmpty()) {
            try {
                sleepWakeAtMs = Long.parseLong(wakeStr);
            } catch (Exception ignored) {
                sleepWakeAtMs = 0L;
            }
        } else if (!isPetSleeping) {
            sleepWakeAtMs = 0L;
        } else {
            String savedWake = syncPrefs.getString("savedSleepWakeAtMsStr", "0");
            try {
                sleepWakeAtMs = savedWake != null && !savedWake.isEmpty() ? Long.parseLong(savedWake) : 0L;
            } catch (Exception ignored) {
                sleepWakeAtMs = 0L;
            }
        }
        isPetFrozen = intent.getBooleanExtra("isFrozen", syncPrefs.getBoolean("isPetFrozen", false));
        String incStage = intent.getStringExtra("stage");
        if (incStage != null && !incStage.isEmpty()) {
            petStage = incStage;
        } else {
            petStage = syncPrefs.getString("petStage", petStage);
        }
        hungerHeartMs = intent.getLongExtra("hungerHeartMs", syncPrefs.getLong("hungerHeartMs", hungerHeartMs));
        long incAnchor = intent.getLongExtra("lastHungerDropAtMs", syncPrefs.getLong("lastHungerDropAtMs", nowMs));
        if (incAnchor <= 0L) incAnchor = nowMs;
        poopIntervalMs = intent.getLongExtra("poopIntervalMs", syncPrefs.getLong("poopIntervalMs", poopIntervalMs));
        long incPoopAnchor = intent.getLongExtra("lastPoopAtMs", syncPrefs.getLong("lastPoopAtMs", nowMs));
        if (incPoopAnchor <= 0L) incPoopAnchor = nowMs;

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
        int pendingBallPlays = Math.max(0, syncPrefs.getInt("pendingBallPlayCount", 0));
        int pendingRubs = Math.max(0, syncPrefs.getInt("pendingRubCount", 0));
        long lastOverlayMeatAtMs = syncPrefs.getLong("lastOverlayMeatAtMs", 0L);
        boolean pendingPoopCleaned = syncPrefs.getBoolean("pendingPoopCleaned", false);
        long lastOverlayPoopCleanAtMs = syncPrefs.getLong("lastOverlayPoopCleanAtMs", 0L);

        pendingPreviewRowIndex = intent.getIntExtra("previewRowIndex", -1);
        petHunger = intent.getIntExtra("hunger", syncPrefs.getInt("lastKnownHunger", 80));
        petHappiness = intent.getIntExtra("happiness", syncPrefs.getInt("lastKnownHappiness", 80));
        petEnergy = intent.getIntExtra("energy", syncPrefs.getInt("lastKnownEnergy", 80));
        petPoopCount = intent.getIntExtra("poopCount", syncPrefs.getInt("lastKnownPoopCount", 0));
        isPetSick = intent.getBooleanExtra("isSick", syncPrefs.getBoolean("lastKnownIsSick", false));
        isPetSleepy = intent.getBooleanExtra("isSleepy", syncPrefs.getBoolean("lastKnownIsSleepy", false));
        isPetInjured = intent.getBooleanExtra("isInjured", syncPrefs.getBoolean("lastKnownIsInjured", false));
        isCanEvolve = intent.getBooleanExtra("canEvolve", syncPrefs.getBoolean("lastKnownCanEvolve", false));
        petStrength = intent.getIntExtra("strength", syncPrefs.getInt("savedStrength", 50));
        petWeight = intent.getIntExtra("weight", syncPrefs.getInt("savedWeight", 20));
        petBattlesWon = intent.getIntExtra("battlesWon", syncPrefs.getInt("savedBattlesWon", 0));
        petBattlesTotal = intent.getIntExtra("battlesTotal", syncPrefs.getInt("savedBattlesTotal", 0));
        petCareMistakes = intent.getIntExtra("careMistakes", syncPrefs.getInt("savedCareMistakes", 0));

        if (intent.hasExtra("bigMeatStock")) {
            petBigMeatStock = Math.max(0, intent.getIntExtra("bigMeatStock", petBigMeatStock) - pendingMeat);
        } else {
            petBigMeatStock = Math.max(0, syncPrefs.getInt("lastKnownMeatStock", petBigMeatStock) - pendingMeat);
        }
        if (intent.hasExtra("sirloinStock")) {
            petSirloinStock = Math.max(0, intent.getIntExtra("sirloinStock", petSirloinStock) - pendingSirloin);
        } else {
            petSirloinStock = Math.max(0, syncPrefs.getInt("lastKnownSirloinStock", petSirloinStock) - pendingSirloin);
        }
        if (intent.hasExtra("mushroomStock")) {
            petMushroomStock = Math.max(0, intent.getIntExtra("mushroomStock", petMushroomStock) - pendingMushroom);
        } else {
            petMushroomStock = Math.max(0, syncPrefs.getInt("lastKnownMushroomStock", petMushroomStock) - pendingMushroom);
        }
        if (intent.hasExtra("berryStock")) {
            petBerryStock = Math.max(0, intent.getIntExtra("berryStock", petBerryStock) - pendingBerry);
        } else {
            petBerryStock = Math.max(0, syncPrefs.getInt("lastKnownBerryStock", petBerryStock) - pendingBerry);
        }
        if (intent.hasExtra("carrotStock")) {
            petCarrotStock = Math.max(0, intent.getIntExtra("carrotStock", petCarrotStock) - pendingCarrot);
        } else {
            petCarrotStock = Math.max(0, syncPrefs.getInt("lastKnownCarrotStock", petCarrotStock) - pendingCarrot);
        }
        if (intent.hasExtra("broccoliStock")) {
            petBroccoliStock = Math.max(0, intent.getIntExtra("broccoliStock", petBroccoliStock) - pendingBroccoli);
        } else {
            petBroccoliStock = Math.max(0, syncPrefs.getInt("lastKnownBroccoliStock", petBroccoliStock) - pendingBroccoli);
        }
        if (intent.hasExtra("bananaStock")) {
            petBananaStock = Math.max(0, intent.getIntExtra("bananaStock", petBananaStock) - pendingBanana);
        } else {
            petBananaStock = Math.max(0, syncPrefs.getInt("lastKnownBananaStock", petBananaStock) - pendingBanana);
        }
        if (intent.hasExtra("melonStock")) {
            petMelonStock = Math.max(0, intent.getIntExtra("melonStock", petMelonStock) - pendingMelon);
        } else {
            petMelonStock = Math.max(0, syncPrefs.getInt("lastKnownMelonStock", petMelonStock) - pendingMelon);
        }
        if (intent.hasExtra("fishStock")) {
            petFishStock = Math.max(0, intent.getIntExtra("fishStock", petFishStock) - pendingFish);
        } else {
            petFishStock = Math.max(0, syncPrefs.getInt("lastKnownFishStock", petFishStock) - pendingFish);
        }
        if (intent.hasExtra("lastFedFood")) {
            activeFoodKind = normalizeFoodKind(intent.getStringExtra("lastFedFood"));
        } else {
            activeFoodKind = normalizeFoodKind(syncPrefs.getString("activeFoodKind", activeFoodKind));
        }
        if (intent.hasExtra("vitaminStock")) {
            petVitaminStock = Math.max(0, intent.getIntExtra("vitaminStock", petVitaminStock) - pendingVit);
        } else {
            petVitaminStock = Math.max(0, syncPrefs.getInt("lastKnownVitStock", petVitaminStock) - pendingVit);
        }
        int pendingRecSmall = Math.max(0, syncPrefs.getInt("pendingRecoverySmallUsed", 0));
        int pendingRecMed = Math.max(0, syncPrefs.getInt("pendingRecoveryMediumUsed", 0));
        int pendingRecLarge = Math.max(0, syncPrefs.getInt("pendingRecoveryLargeUsed", 0));
        int pendingRecMax = Math.max(0, syncPrefs.getInt("pendingRecoveryMaxUsed", 0));
        if (intent.hasExtra("recoverySmallStock")) {
            petRecoverySmallStock = Math.max(0, intent.getIntExtra("recoverySmallStock", petRecoverySmallStock) - pendingRecSmall);
        } else {
            petRecoverySmallStock = Math.max(0, syncPrefs.getInt("lastKnownRecoverySmallStock", petRecoverySmallStock) - pendingRecSmall);
        }
        if (intent.hasExtra("recoveryMediumStock")) {
            petRecoveryMediumStock = Math.max(0, intent.getIntExtra("recoveryMediumStock", petRecoveryMediumStock) - pendingRecMed);
        } else {
            petRecoveryMediumStock = Math.max(0, syncPrefs.getInt("lastKnownRecoveryMediumStock", petRecoveryMediumStock) - pendingRecMed);
        }
        if (intent.hasExtra("recoveryLargeStock")) {
            petRecoveryLargeStock = Math.max(0, intent.getIntExtra("recoveryLargeStock", petRecoveryLargeStock) - pendingRecLarge);
        } else {
            petRecoveryLargeStock = Math.max(0, syncPrefs.getInt("lastKnownRecoveryLargeStock", petRecoveryLargeStock) - pendingRecLarge);
        }
        if (intent.hasExtra("recoveryMaxStock")) {
            petRecoveryMaxStock = Math.max(0, intent.getIntExtra("recoveryMaxStock", petRecoveryMaxStock) - pendingRecMax);
        } else {
            petRecoveryMaxStock = Math.max(0, syncPrefs.getInt("lastKnownRecoveryMaxStock", petRecoveryMaxStock) - pendingRecMax);
        }
        int totalPendingFood = pendingMeat + pendingSirloin + pendingMushroom + pendingBerry
            + pendingCarrot + pendingBroccoli + pendingBanana + pendingMelon + pendingFish;
        if (totalPendingFood > 0) {
            petHunger = Math.min(100, petHunger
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
                petEnergy = Math.min(100, petEnergy + energyGain);
            }
            if (lastOverlayMeatAtMs > incAnchor) {
                incAnchor = lastOverlayMeatAtMs;
            }
        }
        if (pendingVit > 0) {
            petEnergy = Math.min(100, petEnergy + pendingVit * 5);
            if (pendingVitOveruse > 0) {
                isPetSick = true;
            } else {
                isPetSick = false;
            }
        }
        if (pendingPoopCleaned) {
            petPoopCount = 0;
            if (lastOverlayPoopCleanAtMs > incPoopAnchor) {
                incPoopAnchor = lastOverlayPoopCleanAtMs;
            }
        }
        if (totalPendingFood > 0 || pendingVitOveruse > 0 || pendingPraise > 0 || pendingBallPlays > 0 || pendingRubs > 0 || pendingPoopCleaned) {
            int happyGain = pendingMeat * 10
                + pendingSirloin * 20
                + pendingBerry * 20
                + pendingCarrot * 12
                + pendingBroccoli * 6
                + pendingBanana * 16
                + pendingMelon * 24
                + pendingFish * 18
                + pendingPraise * 15
                + pendingBallPlays * 5
                + pendingRubs * 3
                + (pendingPoopCleaned ? 5 : 0);
            int happyLoss = pendingVitOveruse * 25;
            petHappiness = Math.max(0, Math.min(100, petHappiness + happyGain - happyLoss));
        }
        lastHungerDropAtMs = incAnchor;
        lastPoopAtMs = incPoopAnchor;

        String sName = intent.getStringExtra("speciesName");
        if (sName != null && !sName.isEmpty()) currentSpeciesName = sName;
        if (intent.hasExtra("speciesId")) {
            String sid = intent.getStringExtra("speciesId");
            if (sid != null && !sid.isEmpty()) currentSpeciesId = sid;
        }
        if (intent.hasExtra("attribute")) currentAttribute = nonNull(intent.getStringExtra("attribute"), currentAttribute);
        if (intent.hasExtra("speciesType")) currentSpeciesType = nonNull(intent.getStringExtra("speciesType"), currentSpeciesType);
        if (intent.hasExtra("description")) currentDescription = nonNull(intent.getStringExtra("description"), "");
        if (intent.hasExtra("signatureMove")) currentSignatureMove = nonNull(intent.getStringExtra("signatureMove"), "");
        if (intent.hasExtra("crestName")) currentCrestName = nonNull(intent.getStringExtra("crestName"), "");
        if (intent.hasExtra("tamerName")) currentTamerName = nonNull(intent.getStringExtra("tamerName"), "");
        if (intent.hasExtra("playerName")) currentPlayerName = nonNull(intent.getStringExtra("playerName"), "");
        if (intent.hasExtra("tamerProfileJson")) {
            String incProf = intent.getStringExtra("tamerProfileJson");
            if (incProf != null) currentTamerProfileJson = incProf;
        }
        if (intent.hasExtra("talkEndpointsJson")) {
            String incEndpoints = intent.getStringExtra("talkEndpointsJson");
            if (incEndpoints != null && !incEndpoints.isEmpty()) talkEndpointsJson = incEndpoints;
        }
        if (intent.hasExtra("speakEndpointsJson")) {
            String incSpeakEndpoints = intent.getStringExtra("speakEndpointsJson");
            if (incSpeakEndpoints != null && !incSpeakEndpoints.isEmpty()) speakEndpointsJson = incSpeakEndpoints;
        }
        if (intent.hasExtra("voicePresetTag")) {
            voicePresetTag = nonNull(intent.getStringExtra("voicePresetTag"), voicePresetTag);
        }
        if (intent.hasExtra("neuralVoiceName")) {
            neuralVoiceName = nonNull(intent.getStringExtra("neuralVoiceName"), "");
        }
        if (intent.hasExtra("neuralVoiceStyle")) {
            neuralVoiceStyle = nonNull(intent.getStringExtra("neuralVoiceStyle"), "");
        }
        if (intent.hasExtra("voicePitch")) {
            voicePitch = intent.getFloatExtra("voicePitch", voicePitch);
        }
        if (intent.hasExtra("voiceRate")) {
            voiceRate = intent.getFloatExtra("voiceRate", voiceRate);
        }
        if (intent.hasExtra("neuralPlaybackRate")) {
            neuralPlaybackRate = intent.getFloatExtra("neuralPlaybackRate", 1.0f);
        }
        if (intent.hasExtra("neuralPlaybackPitch")) {
            neuralPlaybackPitch = intent.getFloatExtra("neuralPlaybackPitch", 1.0f);
        }
        if (intent.hasExtra("voiceGender")) {
            voiceGender = nonNull(intent.getStringExtra("voiceGender"), voiceGender);
        }
        if (intent.hasExtra("overlayScale")) {
            overlayScale = Math.max(0.45f, Math.min(1.35f, intent.getFloatExtra("overlayScale", overlayScale)));
            applyPoopWindowsScale();
            applyBallWindowScale();
            applyCareHudScale();
        }
        int incMaxHp = intent.getIntExtra("playerMaxHp", syncPrefs.getInt("savedInvPlayerMaxHp", 0));
        if (incMaxHp > 0) {
            invPlayerMaxHp = Math.max(40, incMaxHp);
        }
        lastEnergyRegenAtMs = syncPrefs.getLong("lastEnergyRegenAtMs", lastEnergyRegenAtMs > 0L ? lastEnergyRegenAtMs : nowMs);
        lastHpRegenAtMs = syncPrefs.getLong("lastHpRegenAtMs", lastHpRegenAtMs > 0L ? lastHpRegenAtMs : nowMs);
        if (intent.hasExtra("playerHp") && intent.getIntExtra("playerMaxHp", 0) > 0) {
            int nextHp = Math.max(0, Math.min(invPlayerMaxHp, intent.getIntExtra("playerHp", invPlayerMaxHp)));
            if (nextHp != invPlayerHp) {
                lastHpRegenAtMs = nowMs;
            }
            invPlayerHp = nextHp;
            isPetUnconscious = !"egg".equalsIgnoreCase(petStage) && !isPetFrozen && invPlayerMaxHp > 0 && invPlayerHp <= 0;
            isPetInjured = invPlayerMaxHp > 0 && invPlayerHp <= Math.round(invPlayerMaxHp * 0.45f);
            syncPrefs.edit()
                .putBoolean("savedIsUnconscious", isPetUnconscious)
                .putInt("savedInvPlayerHp", invPlayerHp)
                .putBoolean("lastKnownIsInjured", isPetInjured)
                .putLong("lastHpRegenAtMs", lastHpRegenAtMs)
                .apply();
        } else if (syncPrefs.contains("savedInvPlayerHp")) {
            invPlayerHp = Math.max(0, Math.min(invPlayerMaxHp, syncPrefs.getInt("savedInvPlayerHp", invPlayerMaxHp)));
            isPetUnconscious = !"egg".equalsIgnoreCase(petStage) && !isPetFrozen && (syncPrefs.getBoolean("savedIsUnconscious", false) || (invPlayerMaxHp > 0 && invPlayerHp <= 0));
            if (invPlayerMaxHp > 0) {
                isPetInjured = invPlayerHp <= Math.round(invPlayerMaxHp * 0.45f);
            }
        } else if (invPlayerHp <= 0 && invPlayerMaxHp > 0) {
            invPlayerHp = invPlayerMaxHp;
            isPetUnconscious = false;
            isPetInjured = false;
        }
        int incOff = intent.getIntExtra("playerOffense", syncPrefs.getInt("savedInvPlayerOffense", 0));
        if (incOff > 0) invPlayerOffense = incOff;
        int incDef = intent.getIntExtra("playerDefense", syncPrefs.getInt("savedInvPlayerDefense", 0));
        if (incDef > 0) invPlayerDefense = incDef;
        int incSpd = intent.getIntExtra("playerSpeed", syncPrefs.getInt("savedInvPlayerSpeed", 0));
        if (incSpd > 0) invPlayerSpeed = incSpd;
        invPlayerMoveName = nonNull(intent.getStringExtra("playerMoveName"), syncPrefs.getString("savedInvPlayerMoveName", "Digi-Strike"));
        invPlayerMovePower = Math.max(38, intent.getIntExtra("playerMovePower", syncPrefs.getInt("savedInvPlayerMovePower", 48)));
        invPlayerMoveElement = nonNull(intent.getStringExtra("playerMoveElement"), syncPrefs.getString("savedInvPlayerMoveElement", "neutral"));
        invPlayerElement = nonNull(intent.getStringExtra("playerElement"), syncPrefs.getString("savedInvPlayerElement", "neutral"));
        invPlayerCritBonus = intent.getFloatExtra("playerCritBonus", syncPrefs.getFloat("savedInvPlayerCritBonus", 0f));
        invPlayerLifestealPct = intent.getFloatExtra("playerLifestealPct", syncPrefs.getFloat("savedInvPlayerLifestealPct", 0f));
        invPlayerBitsMult = Math.max(0.5f, intent.getFloatExtra("playerBitsMult", syncPrefs.getFloat("savedInvPlayerBitsMult", 1f)));
        String incPool = intent.getStringExtra("invasionPoolJson");
        if (incPool != null && !incPool.isEmpty()) {
            invasionPoolJson = incPool;
        } else {
            invasionPoolJson = nonNull(syncPrefs.getString("savedInvasionPoolJson", "[]"), "[]");
        }

        String qJson = intent.getStringExtra("quotesJson");
        if (qJson != null && !qJson.isEmpty()) currentQuotesJson = qJson;
        if (lastOffScreenAtMs == 0L) {
            lastOffScreenAtMs = nowMs;
        }
        advanceOverlayHungerClock(nowMs);
        updateHudStatsText();
        refreshNeedsBubbleState();
        if (hudVisible) {
            updateCareHudPositions();
        }

        String evoMsg = intent.getStringExtra("evolvedMessage");
        pendingEvolvedMessage = evoMsg != null ? evoMsg : "";

        String triggerStr = intent.getStringExtra("nextEvoTriggerMsStr");
        if (triggerStr != null && !triggerStr.isEmpty()) {
            try {
                nextEvoTriggerMs = Long.parseLong(triggerStr);
            } catch (Exception ignored) {
                nextEvoTriggerMs = 0L;
            }
        } else {
            nextEvoTriggerMs = 0L;
        }

        String evoPayload = intent.getStringExtra("nextEvoPayloadJson");
        nextEvoPayloadJson = evoPayload != null ? evoPayload : "";

        String ratiosJson = intent.getStringExtra("gridRowRatiosJson");
        if (ratiosJson != null && !ratiosJson.isEmpty()) {
            try {
                JSONArray arr = new JSONArray(ratiosJson);
                if (arr.length() > 0) {
                    double[] parsed = new double[arr.length()];
                    for (int i = 0; i < arr.length(); i++) {
                        double val = arr.optDouble(i, 0.90);
                        if (val < 0.12) val = 0.12;
                        if (val > 0.96) val = 0.96;
                        parsed[i] = val;
                    }
                    rowRatios = parsed;
                }
            } catch (Exception ignored) {
                // Keep default ratios
            }
        }
        refreshScreenMetrics();
    }

    private String nonNull(String val, String fallback) {
        return val != null ? val : fallback;
    }

    private void refreshScreenMetrics() {
        if (windowManager != null) {
            DisplayMetrics dm = new DisplayMetrics();
            windowManager.getDefaultDisplay().getRealMetrics(dm);
            if (dm.widthPixels > 100 && dm.heightPixels > 100) {
                screenW = dm.widthPixels;
                screenH = dm.heightPixels;
            }
        } else {
            DisplayMetrics dm = getResources().getDisplayMetrics();
            screenW = Math.max(320, dm.widthPixels);
            screenH = Math.max(480, dm.heightPixels);
        }

        if (!topOffsetCalibrated) {
            int statusResId = getResources().getIdentifier("status_bar_height", "dimen", "android");
            if (statusResId > 0) {
                topSystemOffsetPx = getResources().getDimensionPixelSize(statusResId);
            }
        }

        int minRow = dpToPx(72);
        int maxAppRowY = (int) Math.round(screenH * 0.78);
        List<Integer> filteredRows = new ArrayList<>();
        for (int i = 0; i < rowRatios.length; i++) {
            int y = (int) Math.round(rowRatios[i] * screenH);
            if (y < minRow) y = minRow;
            if (y <= maxAppRowY) {
                filteredRows.add(y);
            }
        }
        if (filteredRows.isEmpty()) {
            filteredRows.add(Math.max(minRow, maxAppRowY));
        }
        rowYs = new int[filteredRows.size()];
        for (int i = 0; i < filteredRows.size(); i++) {
            rowYs[i] = filteredRows.get(i);
        }
        if (currentRowIndex >= rowYs.length) {
            currentRowIndex = rowYs.length - 1;
        }
        if (currentRowIndex < 0) {
            currentRowIndex = 0;
        }
    }

    private float getTopYForFootY(float footY) {
        return footY - (viewH - footOffsetPx) - topSystemOffsetPx;
    }

    private float getFootYForTopY(float topY) {
        return topY + topSystemOffsetPx + (viewH - footOffsetPx);
    }

    private void scheduleTopOffsetCalibration() {
        if (floatingView == null) return;
        floatingView.post(new Runnable() {
            @Override
            public void run() {
                if (floatingView == null || params == null || isUserDragging) return;
                if (offScreenPhase == OffScreenPhase.HIDDEN || floatingView.getVisibility() != View.VISIBLE) return;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT && !floatingView.isAttachedToWindow()) return;
                int[] loc = new int[2];
                floatingView.getLocationOnScreen(loc);
                int measured = loc[1] - params.y;
                if (measured >= 0 && measured <= dpToPx(84) && params.y > 0) {
                    if (measured != topSystemOffsetPx) {
                        topSystemOffsetPx = measured;
                        if (!isFlyingPet && petState != PetState.OFF_SCREEN && petState != PetState.JUMPING) {
                            posY = getTopYForFootY(rowYs[currentRowIndex]);
                            applyWindowPosition();
                        }
                    }
                    topOffsetCalibrated = true;
                }
            }
        });
    }

    private void setupFloatingView(Intent intent) {
        windowManager = (WindowManager) getSystemService(WINDOW_SERVICE);
        refreshScreenMetrics();

        int layoutType;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            layoutType = WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY;
        } else {
            layoutType = WindowManager.LayoutParams.TYPE_PHONE;
        }

        // Tightly size overlay window to the rendered Digimon sprite bounds (expands automatically for large or sleeping sprites)
        viewW = dpToPx(184);
        viewH = dpToPx(184);
        footOffsetPx = dpToPx(6);
        webView = new WebView(this);
        // Render tiny overlay sprite on a dedicated software layer so it never shares or disrupts
        // MainActivity's Chromium GPU compositor surfaces (prevents battle white-screen flashes).
        webView.setLayerType(View.LAYER_TYPE_SOFTWARE, null);
        webView.setBackgroundColor(Color.TRANSPARENT);
        webView.setClickable(false);
        webView.setFocusable(false);
        webView.setOnTouchListener(new View.OnTouchListener() {
            @Override
            public boolean onTouch(View v, MotionEvent event) {
                return false;
            }
        });

        WebSettings webSettings = webView.getSettings();
        webSettings.setJavaScriptEnabled(true);
        webSettings.setDomStorageEnabled(true);
        webSettings.setAllowFileAccess(true);
        webSettings.setAllowContentAccess(false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.JELLY_BEAN) {
            webSettings.setAllowFileAccessFromFileURLs(false);
            webSettings.setAllowUniversalAccessFromFileURLs(false);
        }
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);
        webView.addJavascriptInterface(new NativeBubbleBridge(), "NativeBubbleBridge");

        boolean enterFromEdge = intent != null && intent.getBooleanExtra("enterFromEdge", false);
        boolean enterFromLeft = intent == null || intent.getBooleanExtra("enterFromLeft", true);
        boolean initialWalkEntry = enterFromEdge && !isPetSleeping && !isPetFrozen;

        loadWebViewFromIntent(intent, pendingEvolvedMessage, initialWalkEntry, enterFromLeft);
        pendingEvolvedMessage = "";
        int initTargetW = isPetSleeping ? sleepViewW : awakeViewW;
        int initTargetH = isPetSleeping ? sleepViewH : awakeViewH;
        if (initTargetW > 0 && initTargetH > 0) {
            viewW = initTargetW;
            viewH = initTargetH;
        }

        params = new WindowManager.LayoutParams(
            viewW,
            viewH,
            layoutType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE |
            WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL |
            WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        );

        params.gravity = Gravity.TOP | Gravity.START;
        currentRowIndex = Math.max(0, rowYs.length - 1);
        lastOffScreenAtMs = System.currentTimeMillis();
        if (initialWalkEntry) {
            facingRight = enterFromLeft;
            enterFromTop = false;
            carriedItem = "";
            clearItemAtMs = 0L;
            offScreenPhase = OffScreenPhase.ENTERING;
            petState = PetState.OFF_SCREEN;
            posY = isFlyingPet ? (screenH * 0.38f) : getTopYForFootY(rowYs[currentRowIndex]);
            targetY = posY;
            posX = enterFromLeft ? (-viewW - dpToPx(6)) : (screenW + dpToPx(6));
            targetX = enterFromLeft
                ? Math.max(dpToPx(36), Math.round((screenW - viewW) * 0.36f))
                : Math.max(dpToPx(36), Math.round((screenW - viewW) * 0.64f));
            lastJsAnimMode = "walk";
            lastJsFacingRight = facingRight;
        } else {
            facingRight = true;
            posX = Math.max(dpToPx(8), (screenW - viewW) * 0.5f);
            if (isPetSleeping) {
                posY = isFlyingPet ? (screenH * 0.45f) : getTopYForFootY(rowYs[currentRowIndex]);
                petState = PetState.IDLE;
                stateUntilMs = System.currentTimeMillis() + 1400L;
            } else if (isFlyingPet) {
                posY = screenH * 0.38f;
                petState = PetState.FLYING;
                pickNextFlyWaypoint();
            } else {
                posY = getTopYForFootY(rowYs[currentRowIndex]);
                petState = PetState.IDLE;
                stateUntilMs = System.currentTimeMillis() + 1400L;
            }
        }
        params.x = Math.round(posX);
        params.y = Math.round(posY);

        FrameLayout rootLayout = new FrameLayout(this) {
            @Override
            public boolean onInterceptTouchEvent(MotionEvent ev) {
                return true;
            }
        };
        rootLayout.setBackgroundColor(Color.TRANSPARENT);

        rootLayout.addView(webView, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));

        // Dragging & Tapping Touch Listener (pauses state machine during drag, supports double-tap to open app & drag-to-bottom to close)
        rootLayout.setOnTouchListener(new View.OnTouchListener() {
            private int initialX;
            private int initialY;
            private float initialTouchX;
            private float initialTouchY;
            private float lastRubX;
            private int lastRubDir;
            private int rubFlipCount;
            private boolean rubTriggered;
            private long touchStartTime;
            private boolean isDragging = false;

            @Override
            public boolean onTouch(View v, MotionEvent event) {
                if (offScreenPhase == OffScreenPhase.HIDDEN) {
                    return false;
                }
                switch (event.getAction()) {
                    case MotionEvent.ACTION_DOWN:
                        isUserDragging = true;
                        initialX = params.x;
                        initialY = params.y;
                        initialTouchX = event.getRawX();
                        initialTouchY = event.getRawY();
                        lastRubX = initialTouchX;
                        lastRubDir = 0;
                        rubFlipCount = 0;
                        rubTriggered = false;
                        touchStartTime = System.currentTimeMillis();
                        isDragging = false;
                        isOverDismissZone = false;
                        return true;

                    case MotionEvent.ACTION_MOVE:
                        int dx = (int) (event.getRawX() - initialTouchX);
                        int dy = (int) (event.getRawY() - initialTouchY);
                        if (!isDragging && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
                            isDragging = true;
                            physicsHandler.removeCallbacks(singleTapRunnable);
                            physicsHandler.removeCallbacks(doubleTapRunnable);
                            tapCount = 0;
                            lastTapUpMs = 0L;
                            setHudVisible(false);
                            setChatBarVisible(false);
                            syncVisualState("walk", dx >= 0, carriedItem, null);
                            setDismissTargetVisible(true, false);
                        }
                        if (isDragging) {
                            params.x = initialX + dx;
                            params.y = initialY + dy;
                            posX = params.x;
                            posY = params.y;
                            safeUpdateWindowLayout();
                            boolean inDismiss = isDragPointInDismissZone(event.getRawY());
                            if (inDismiss != isOverDismissZone) {
                                isOverDismissZone = inDismiss;
                                setDismissTargetVisible(true, inDismiss);
                                if (inDismiss && floatingView != null) {
                                    floatingView.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
                                }
                            }
                            if (!rubTriggered && !inDismiss && !isPetSleeping && !isPetFrozen) {
                                float stepDx = event.getRawX() - lastRubX;
                                if (Math.abs(stepDx) >= dpToPx(5)) {
                                    int nextDir = stepDx > 0f ? 1 : -1;
                                    if (lastRubDir != 0 && nextDir != lastRubDir && Math.abs(dx) < dpToPx(80) && Math.abs(dy) < dpToPx(80)) {
                                        rubFlipCount++;
                                        if (rubFlipCount >= 4) {
                                            rubTriggered = true;
                                            onOverlayPetRubbed(v);
                                        }
                                    }
                                    lastRubDir = nextDir;
                                    lastRubX = event.getRawX();
                                }
                            }
                        }
                        return true;

                    case MotionEvent.ACTION_UP:
                    case MotionEvent.ACTION_CANCEL:
                        isUserDragging = false;
                        boolean shouldCloseOverlay = isDragging && isOverDismissZone;
                        setDismissTargetVisible(false, false);
                        isOverDismissZone = false;

                        if (shouldCloseOverlay) {
                            setHudVisible(false);
                            setChatBarVisible(false);
                            stopFloatBall(false);
                            cleanupInvasionWindows();
                            hideNativeBubble();
                            hideNeedsBubbleWindow();
                            clearPoopWindows();
                            markOverlayShouldRun(false);
                            stopForegroundCompat();
                            stopSelf();
                            return true;
                        }

                        long duration = System.currentTimeMillis() - touchStartTime;
                        int diffX = (int) Math.abs(event.getRawX() - initialTouchX);
                        int diffY = (int) Math.abs(event.getRawY() - initialTouchY);

                        if (!isDragging && duration < 320 && diffX < 20 && diffY < 20) {
                            long now = System.currentTimeMillis();
                            physicsHandler.removeCallbacks(singleTapRunnable);
                            physicsHandler.removeCallbacks(doubleTapRunnable);
                            if (lastTapUpMs > 0L && (now - lastTapUpMs) <= 320L) {
                                tapCount++;
                            } else {
                                tapCount = 1;
                            }
                            lastTapUpMs = now;
                            if (tapCount >= 3) {
                                tapCount = 0;
                                lastTapUpMs = 0L;
                                setHudVisible(false);
                                setChatBarVisible(false);
                                openMainApp();
                            } else if (tapCount == 2) {
                                physicsHandler.postDelayed(doubleTapRunnable, 270L);
                            } else {
                                physicsHandler.postDelayed(singleTapRunnable, 290L);
                            }
                        } else if (isPetSleeping) {
                            if (!isFlyingPet) {
                                snapGroundedToNearestRow();
                            }
                            petState = PetState.IDLE;
                            syncVisualState("sleep", facingRight, "", null);
                        } else if (!isFlyingPet) {
                            // Snap grounded pet feet onto nearest surface row
                            snapGroundedToNearestRow();
                            petState = PetState.IDLE;
                            stateUntilMs = System.currentTimeMillis() + 3200L;
                        } else {
                            int maxFlyFootY = (rowYs.length > 0) ? rowYs[rowYs.length - 1] : Math.round(screenH * 0.78f);
                            int minFlyY = Math.max(dpToPx(4), dpToPx(42) - topSystemOffsetPx);
                            int maxFlyY = Math.max(minFlyY + 80, Math.round(getTopYForFootY(maxFlyFootY)));
                            if (posY > maxFlyY) {
                                posY = maxFlyY;
                                applyWindowPosition();
                            }
                            petState = PetState.IDLE;
                            stateUntilMs = System.currentTimeMillis() + 2600L;
                            pickNextFlyWaypoint();
                        }
                        return true;
                }
                return false;
            }
        });

        floatingView = rootLayout;
        windowManager.addView(floatingView, params);
        setupBubbleOverlay(layoutType);
        setupNeedsBubbleOverlay(layoutType);
        setupCareHudOverlay(layoutType);
        setupChatBarOverlay(layoutType);
        setupDismissOverlay(layoutType);
        scheduleTopOffsetCalibration();
        refreshNeedsBubbleState();
        syncPoopWindowsToCount(false);
    }

    private void openMainApp() {
        try {
            Intent openIntent = new Intent(this, MainActivity.class);
            openIntent.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK |
                Intent.FLAG_ACTIVITY_SINGLE_TOP |
                Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
            );
            startActivity(openIntent);
        } catch (Exception ignored) {
            // Safe ignore
        }
    }

    private boolean isDragPointInDismissZone(float rawY) {
        int thresholdRaw = screenH - dpToPx(135);
        float petBottom = params.y + viewH + topSystemOffsetPx;
        return rawY >= thresholdRaw || petBottom >= (screenH - dpToPx(110));
    }

    private void setupDismissOverlay(int layoutType) {
        if (windowManager == null || dismissContainer != null) return;

        dismissContainer = new LinearLayout(this);
        dismissContainer.setOrientation(LinearLayout.VERTICAL);
        dismissContainer.setGravity(Gravity.CENTER_HORIZONTAL);
        dismissContainer.setBackgroundColor(Color.TRANSPARENT);
        dismissContainer.setVisibility(View.GONE);
        int pad = dpToPx(8);
        dismissContainer.setPadding(pad, pad, pad, pad);

        dismissCircleView = new TextView(this);
        dismissCircleView.setText("✕");
        dismissCircleView.setTextColor(Color.WHITE);
        dismissCircleView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18f);
        dismissCircleView.setTypeface(Typeface.DEFAULT_BOLD);
        dismissCircleView.setGravity(Gravity.CENTER);
        int circleSize = dpToPx(48);
        LinearLayout.LayoutParams circleLp = new LinearLayout.LayoutParams(circleSize, circleSize);
        dismissContainer.addView(dismissCircleView, circleLp);

        dismissLabelView = new TextView(this);
        dismissLabelView.setText("DROP TO CLOSE");
        dismissLabelView.setTextColor(0xFFFDA4AF);
        dismissLabelView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 9.5f);
        dismissLabelView.setTypeface(Typeface.create(Typeface.MONOSPACE, Typeface.BOLD));
        dismissLabelView.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams labelLp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        labelLp.topMargin = dpToPx(4);
        dismissContainer.addView(dismissLabelView, labelLp);

        styleDismissTarget(false);

        dismissParams = new WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            layoutType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE |
            WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE |
            WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        );
        dismissParams.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL;
        dismissParams.x = 0;
        dismissParams.y = dpToPx(24);

        try {
            windowManager.addView(dismissContainer, dismissParams);
        } catch (Exception ignored) {
            dismissContainer = null;
        }
    }

    private void styleDismissTarget(boolean highlighted) {
        if (dismissCircleView != null) {
            GradientDrawable circleBg = new GradientDrawable();
            circleBg.setShape(GradientDrawable.OVAL);
            circleBg.setColor(highlighted ? 0xEEEF4444 : 0xCC0F172A);
            circleBg.setStroke(dpToPx(2), highlighted ? 0xFFFFFFFF : 0xFFFB7185);
            dismissCircleView.setBackground(circleBg);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                dismissCircleView.setElevation(dpToPx(highlighted ? 8 : 4));
            }
        }
        if (dismissLabelView != null) {
            dismissLabelView.setText(highlighted ? "RELEASE TO CLOSE" : "DROP TO CLOSE");
            dismissLabelView.setTextColor(highlighted ? 0xFFFFFFFF : 0xFFFDA4AF);
        }
        if (dismissContainer != null) {
            float scale = highlighted ? 1.18f : 1.0f;
            dismissContainer.setScaleX(scale);
            dismissContainer.setScaleY(scale);
        }
    }

    private void setDismissTargetVisible(boolean visible, boolean highlighted) {
        if (dismissContainer == null) return;
        if (visible) {
            styleDismissTarget(highlighted);
            if (!dismissVisible) {
                dismissVisible = true;
                dismissContainer.setVisibility(View.VISIBLE);
            }
        } else if (dismissVisible) {
            dismissVisible = false;
            dismissContainer.setVisibility(View.GONE);
        }
    }

    private void setupBubbleOverlay(int layoutType) {
        if (windowManager == null || bubbleContainer != null) return;

        bubbleContainer = new FrameLayout(this);
        bubbleContainer.setBackgroundColor(Color.TRANSPARENT);
        bubbleContainer.setVisibility(View.GONE);
        int padShadow = dpToPx(6);
        bubbleContainer.setPadding(padShadow, padShadow, padShadow, padShadow);

        bubbleTextView = new TextView(this);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xF7FFFFFF);
        bg.setCornerRadius(dpToPx(12));
        bg.setStroke(dpToPx(2), 0xFF0F172A);
        bubbleTextView.setBackground(bg);
        bubbleTextView.setTextColor(0xFF0F172A);
        bubbleTextView.setTypeface(Typeface.create(Typeface.MONOSPACE, Typeface.BOLD));
        bubbleTextView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11.5f);
        bubbleTextView.setGravity(Gravity.CENTER);
        bubbleTextView.setSingleLine(false);
        bubbleTextView.setEllipsize(null);
        bubbleTextView.setLineSpacing(dpToPx(1), 1.15f);
        bubbleTextView.setPadding(dpToPx(10), dpToPx(6), dpToPx(10), dpToPx(6));
        int maxBubbleW = Math.min(dpToPx(276), Math.max(dpToPx(180), screenW - dpToPx(24)));
        bubbleTextView.setMaxWidth(maxBubbleW);
        bubbleTextView.setMaxLines(12);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            bubbleTextView.setElevation(dpToPx(4));
        }

        bubbleContainer.addView(bubbleTextView, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.WRAP_CONTENT,
            FrameLayout.LayoutParams.WRAP_CONTENT
        ));

        bubbleParams = new WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            layoutType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE |
            WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE |
            WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        );
        bubbleParams.gravity = Gravity.TOP | Gravity.START;
        bubbleParams.x = 0;
        bubbleParams.y = 0;

        try {
            windowManager.addView(bubbleContainer, bubbleParams);
        } catch (Exception ignored) {
            bubbleContainer = null;
        }
    }

    private void showNativeBubble(String text, int durationMs, int spriteHeightDp) {
        if (bubbleContainer == null || bubbleTextView == null || text == null || text.trim().isEmpty()) {
            return;
        }
        if (offScreenPhase == OffScreenPhase.HIDDEN) {
            return;
        }
        if (spriteHeightDp > 16 && spriteHeightDp < 140) {
            bubbleSpriteHeightDp = spriteHeightDp;
        }
        int maxBubbleW = Math.min(dpToPx(276), Math.max(dpToPx(180), screenW - dpToPx(24)));
        bubbleTextView.setMaxWidth(maxBubbleW);
        bubbleTextView.setText(text.trim());
        bubbleVisible = true;
        bubbleContainer.setVisibility(View.VISIBLE);
        refreshNeedsBubblePresentation();
        updateBubblePosition();

        physicsHandler.removeCallbacks(hideBubbleRunnable);
        long safeDuration = Math.max(2400L, Math.min(14000L, durationMs));
        physicsHandler.postDelayed(hideBubbleRunnable, safeDuration);
    }

    private void hideNativeBubble() {
        bubbleVisible = false;
        if (bubbleContainer != null) {
            bubbleContainer.setVisibility(View.GONE);
        }
        refreshNeedsBubblePresentation();
    }

    private void updateBubblePosition() {
        if (!bubbleVisible || bubbleContainer == null || bubbleParams == null || params == null || windowManager == null) {
            return;
        }
        try {
            int maxWSpec = View.MeasureSpec.makeMeasureSpec(Math.max(dpToPx(180), screenW - dpToPx(16)), View.MeasureSpec.AT_MOST);
            int maxHSpec = View.MeasureSpec.makeMeasureSpec(Math.max(dpToPx(140), screenH / 2), View.MeasureSpec.AT_MOST);
            bubbleContainer.measure(maxWSpec, maxHSpec);
            int bw = Math.max(dpToPx(48), bubbleContainer.getMeasuredWidth());
            int bh = Math.max(dpToPx(28), bubbleContainer.getMeasuredHeight());

            int petWindowY = params.y;
            int petWindowX = params.x;

            int bx = Math.round(petWindowX + (viewW - bw) * 0.5f);
            int minBx = dpToPx(6);
            int maxBx = Math.max(minBx, screenW - bw - dpToPx(6));
            if (bx < minBx) bx = minBx;
            if (bx > maxBx) bx = maxBx;

            // Anchor right above the sprite's actual head inside the pet window (above stats HUD if visible)
            int spriteTopInWindow = Math.max(dpToPx(4), viewH - dpToPx(12 + bubbleSpriteHeightDp));
            int spriteTopY = petWindowY + spriteTopInWindow;
            int hudTopGap = hudVisible ? dpToPx(36) : 0;
            int by = spriteTopY - bh - dpToPx(2) - hudTopGap;

            // If near top of screen, flip bubble below the pet (or below buttons HUD if visible)
            if (by < dpToPx(8)) {
                by = petWindowY + viewH + (hudVisible ? dpToPx(64) : -dpToPx(2));
                int maxBy = Math.max(dpToPx(8), screenH - bh - dpToPx(16) - topSystemOffsetPx);
                if (by > maxBy) by = maxBy;
            }

            if (bubbleParams.x != bx || bubbleParams.y != by) {
                bubbleParams.x = bx;
                bubbleParams.y = by;
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.KITKAT || bubbleContainer.isAttachedToWindow()) {
                    windowManager.updateViewLayout(bubbleContainer, bubbleParams);
                }
            }
        } catch (Exception ignored) {
            // Safe guard during shutdown
        }
    }

    private void setupNeedsBubbleOverlay(int layoutType) {
        if (windowManager == null || needsBubbleContainer != null) return;

        needsBubbleContainer = new FrameLayout(this);
        needsBubbleContainer.setBackgroundColor(Color.TRANSPARENT);
        needsBubbleContainer.setVisibility(View.GONE);
        int pad = dpToPx(4);
        needsBubbleContainer.setPadding(pad, pad, pad, pad);

        needsBubbleView = new NeedsBubbleView(this);
        needsBubbleContainer.addView(needsBubbleView, new FrameLayout.LayoutParams(
            dpToPx(34),
            dpToPx(34)
        ));

        needsBubbleParams = new WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            layoutType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE |
            WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE |
            WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        );
        needsBubbleParams.gravity = Gravity.TOP | Gravity.START;
        needsBubbleParams.x = 0;
        needsBubbleParams.y = 0;

        try {
            windowManager.addView(needsBubbleContainer, needsBubbleParams);
        } catch (Exception ignored) {
            needsBubbleContainer = null;
        }
    }

    private void hideNeedsBubbleWindow() {
        needsBubbleVisible = false;
        if (needsBubbleContainer != null) {
            needsBubbleContainer.setVisibility(View.GONE);
        }
    }

    private String computeAmbientMoodKind() {
        if (isPetSleeping || isPetFrozen || "egg".equals(petStage)) return "";
        if (petHunger <= 40 || petHappiness <= 45) return "sweat";
        if (petHunger < 70 || petHappiness < 70) return "question";
        return "heart";
    }

    private void refreshNeedsBubbleState() {
        List<String> next = new ArrayList<>();
        boolean suppressedByState = isPetSleeping || isPetFrozen || "egg".equals(petStage);
        if (!suppressedByState) {
            if (isPetSick) next.add("needle");
            if (isPetInjured) next.add("bandaid");
            if (petPoopCount > 0) next.add("poop");
            if (petHunger <= 25) next.add("meat");
            if (petEnergy <= 25) next.add("sweat");
            if (isPetSleepy) next.add("zzz");
            if (petHappiness <= 20) next.add("fly");
            if (isCanEvolve) next.add("evo");
        }

        boolean changed = !next.equals(activeNeedsList);
        activeNeedsList.clear();
        activeNeedsList.addAll(next);

        if (changed) {
            needCycleIndex = 0;
            physicsHandler.removeCallbacks(needCycleRunnable);
            if (activeNeedsList.size() > 1) {
                physicsHandler.postDelayed(needCycleRunnable, 2600L);
            }
        }

        if (!activeNeedsList.isEmpty()) {
            ambientMoodPulseActive = false;
            nextAmbientPulseAtMs = 0L;
            physicsHandler.removeCallbacks(triggerAmbientMoodRunnable);
            physicsHandler.removeCallbacks(hideAmbientMoodRunnable);
        } else if (!suppressedByState) {
            long nowMs = System.currentTimeMillis();
            if (nextAmbientPulseAtMs <= 0L || nextAmbientPulseAtMs < nowMs - 30000L) {
                physicsHandler.removeCallbacks(triggerAmbientMoodRunnable);
                physicsHandler.postDelayed(triggerAmbientMoodRunnable, 3500L);
                nextAmbientPulseAtMs = nowMs + 3500L;
            }
        } else {
            ambientMoodPulseActive = false;
            nextAmbientPulseAtMs = 0L;
            physicsHandler.removeCallbacks(triggerAmbientMoodRunnable);
            physicsHandler.removeCallbacks(hideAmbientMoodRunnable);
        }

        refreshNeedsBubblePresentation();
    }

    private void refreshNeedsBubblePresentation() {
        if (needsBubbleContainer == null || needsBubbleView == null) return;
        boolean hiddenState =
            offScreenPhase == OffScreenPhase.HIDDEN ||
            isDepartingForBattle ||
            isPetSleeping ||
            isPetFrozen ||
            "egg".equals(petStage) ||
            bubbleVisible ||
            hudVisible;

        if (hiddenState) {
            currentActiveNeed = "";
            needsBubbleView.setNeedKind("", false);
            needsBubbleVisible = false;
            needsBubbleContainer.setVisibility(View.GONE);
            return;
        }

        String kind = "";
        boolean isUrgentNeed = false;
        if (!activeNeedsList.isEmpty()) {
            kind = activeNeedsList.get(needCycleIndex % activeNeedsList.size());
            isUrgentNeed = true;
        } else if (ambientMoodPulseActive && !currentAmbientMood.isEmpty()) {
            kind = currentAmbientMood;
        }

        if (kind.isEmpty()) {
            currentActiveNeed = "";
            needsBubbleView.setNeedKind("", false);
            needsBubbleVisible = false;
            needsBubbleContainer.setVisibility(View.GONE);
            return;
        }

        currentActiveNeed = kind;
        needsBubbleView.setNeedKind(kind, isUrgentNeed);
        needsBubbleVisible = true;
        needsBubbleContainer.setVisibility(View.VISIBLE);
        updateNeedsBubblePosition();
    }

    private void updateNeedsBubblePosition() {
        if (!needsBubbleVisible || needsBubbleContainer == null || needsBubbleParams == null || params == null || windowManager == null) {
            return;
        }
        try {
            int spec = View.MeasureSpec.makeMeasureSpec(dpToPx(64), View.MeasureSpec.AT_MOST);
            needsBubbleContainer.measure(spec, spec);
            int bw = Math.max(dpToPx(34), needsBubbleContainer.getMeasuredWidth());
            int bh = Math.max(dpToPx(34), needsBubbleContainer.getMeasuredHeight());

            int bx = Math.round(params.x + (viewW - bw) * 0.5f);
            int minBx = dpToPx(6);
            int maxBx = Math.max(minBx, screenW - bw - dpToPx(6));
            bx = Math.max(minBx, Math.min(maxBx, bx));

            int spriteTopInWindow = Math.max(dpToPx(4), viewH - dpToPx(12 + bubbleSpriteHeightDp));
            int spriteTopY = params.y + spriteTopInWindow;
            int by = spriteTopY - bh - dpToPx(2);

            if (needsBubbleParams.x != bx || needsBubbleParams.y != by) {
                needsBubbleParams.x = bx;
                needsBubbleParams.y = by;
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.KITKAT || needsBubbleContainer.isAttachedToWindow()) {
                    windowManager.updateViewLayout(needsBubbleContainer, needsBubbleParams);
                }
            }
        } catch (Exception ignored) {
            // Safe guard
        }
    }

    private static class NeedsBubbleView extends View {
        private final Paint paint = new Paint();
        private final Paint strokePaint = new Paint();
        private final Path tailPath = new Path();
        private final RectF bubbleRect = new RectF();
        private String needKind = "";
        private boolean isBubbleBox = true;

        public NeedsBubbleView(Context context) {
            super(context);
            paint.setStyle(Paint.Style.FILL);
            paint.setAntiAlias(false);
            strokePaint.setStyle(Paint.Style.STROKE);
            strokePaint.setAntiAlias(true);
        }

        public void setNeedKind(String kind, boolean urgentNeedBubble) {
            String safeKind = kind != null ? kind : "";
            boolean showBox = urgentNeedBubble;
            if (!safeKind.equals(this.needKind) || showBox != this.isBubbleBox) {
                this.needKind = safeKind;
                this.isBubbleBox = showBox;
                invalidate();
            }
        }

        private void px(Canvas c, float x0, float y0, float ps, int x, int y, int w, int h, int color) {
            paint.setColor(color);
            c.drawRect(
                x0 + x * ps,
                y0 + y * ps,
                x0 + (x + w) * ps,
                y0 + (y + h) * ps,
                paint
            );
        }

        @Override
        protected void onDraw(Canvas canvas) {
            super.onDraw(canvas);
            if (needKind.isEmpty()) return;

            float w = getWidth();
            float h = getHeight();
            float density = getResources().getDisplayMetrics().density;

            if (isBubbleBox) {
                int bgColor = 0xFFFFFBEB;
                int borderColor = 0xFF0F172A;
                if ("evo".equals(needKind)) {
                    bgColor = 0xFFFEF3C7;
                    borderColor = 0xFFB45309;
                } else if ("needle".equals(needKind) || "bandaid".equals(needKind)) {
                    bgColor = 0xFFFEF2F2;
                    borderColor = 0xFF881337;
                }

                float tailH = 4.5f * density;
                float strokeW = Math.max(1.5f, 1.8f * density);
                float pad = strokeW * 0.5f + 1f;
                bubbleRect.set(pad, pad, w - pad, h - tailH - pad);
                float radius = 6f * density;

                paint.setAntiAlias(true);
                paint.setColor(bgColor);
                canvas.drawRoundRect(bubbleRect, radius, radius, paint);

                strokePaint.setColor(borderColor);
                strokePaint.setStrokeWidth(strokeW);
                canvas.drawRoundRect(bubbleRect, radius, radius, strokePaint);

                float cx = w * 0.5f;
                float tailTop = bubbleRect.bottom - strokeW * 0.4f;
                float tailHalf = 4f * density;
                tailPath.reset();
                tailPath.moveTo(cx - tailHalf, tailTop);
                tailPath.lineTo(cx, h - 1f);
                tailPath.lineTo(cx + tailHalf, tailTop);
                tailPath.close();
                paint.setColor(bgColor);
                canvas.drawPath(tailPath, paint);

                tailPath.reset();
                tailPath.moveTo(cx - tailHalf, tailTop + strokeW * 0.25f);
                tailPath.lineTo(cx, h - 1f);
                tailPath.lineTo(cx + tailHalf, tailTop + strokeW * 0.25f);
                canvas.drawPath(tailPath, strokePaint);
                paint.setAntiAlias(false);
            }

            float iconSize = isBubbleBox ? Math.min(w, h) * 0.56f : Math.min(w, h) * 0.68f;
            float ps = iconSize / 16f;
            float x0 = (w - iconSize) * 0.5f;
            float y0 = isBubbleBox ? (bubbleRect.centerY() - iconSize * 0.5f) : ((h - iconSize) * 0.5f);

            if ("meat".equals(needKind)) {
                px(canvas, x0, y0, ps, 2, 5, 2, 5, 0xFFFEF3C7);
                px(canvas, x0, y0, ps, 1, 4, 2, 2, 0xFFFDE68A);
                px(canvas, x0, y0, ps, 1, 9, 2, 2, 0xFFFDE68A);
                px(canvas, x0, y0, ps, 4, 3, 9, 9, 0xFF9A3412);
                px(canvas, x0, y0, ps, 5, 4, 8, 7, 0xFFDC2626);
                px(canvas, x0, y0, ps, 11, 5, 3, 5, 0xFFEA580C);
                px(canvas, x0, y0, ps, 6, 5, 3, 2, 0xFFFCA5A5);
                px(canvas, x0, y0, ps, 6, 8, 2, 2, 0xFFFEF3C7);
            } else if ("poop".equals(needKind)) {
                px(canvas, x0, y0, ps, 7, 2, 2, 2, 0xFF78350F);
                px(canvas, x0, y0, ps, 5, 4, 6, 3, 0xFF92400E);
                px(canvas, x0, y0, ps, 6, 4, 2, 1, 0xFFD97706);
                px(canvas, x0, y0, ps, 3, 7, 10, 3, 0xFF78350F);
                px(canvas, x0, y0, ps, 4, 7, 3, 1, 0xFFB45309);
                px(canvas, x0, y0, ps, 2, 10, 12, 4, 0xFF451A03);
                px(canvas, x0, y0, ps, 3, 10, 10, 2, 0xFF92400E);
                px(canvas, x0, y0, ps, 5, 10, 1, 2, 0xFF0F172A);
                px(canvas, x0, y0, ps, 10, 10, 1, 2, 0xFF0F172A);
            } else if ("zzz".equals(needKind)) {
                px(canvas, x0, y0, ps, 2, 8, 5, 1, 0xFF0284C7);
                px(canvas, x0, y0, ps, 5, 9, 2, 1, 0xFF0284C7);
                px(canvas, x0, y0, ps, 4, 10, 2, 1, 0xFF0284C7);
                px(canvas, x0, y0, ps, 3, 11, 2, 1, 0xFF0284C7);
                px(canvas, x0, y0, ps, 2, 12, 5, 2, 0xFF0369A1);
                px(canvas, x0, y0, ps, 7, 4, 4, 1, 0xFF2563EB);
                px(canvas, x0, y0, ps, 9, 5, 1, 1, 0xFF2563EB);
                px(canvas, x0, y0, ps, 8, 6, 1, 1, 0xFF2563EB);
                px(canvas, x0, y0, ps, 7, 7, 4, 1, 0xFF1D4ED8);
                px(canvas, x0, y0, ps, 11, 1, 3, 1, 0xFF4F46E5);
                px(canvas, x0, y0, ps, 12, 2, 1, 1, 0xFF4F46E5);
                px(canvas, x0, y0, ps, 11, 3, 3, 1, 0xFF4338CA);
            } else if ("bandaid".equals(needKind)) {
                px(canvas, x0, y0, ps, 2, 5, 12, 6, 0xFF92400E);
                px(canvas, x0, y0, ps, 3, 6, 10, 4, 0xFFFCD34D);
                px(canvas, x0, y0, ps, 6, 6, 4, 4, 0xFFFEF3C7);
                px(canvas, x0, y0, ps, 7, 7, 2, 2, 0xFFEF4444);
                px(canvas, x0, y0, ps, 4, 7, 1, 1, 0xFFB45309);
                px(canvas, x0, y0, ps, 4, 9, 1, 1, 0xFFB45309);
                px(canvas, x0, y0, ps, 11, 7, 1, 1, 0xFFB45309);
                px(canvas, x0, y0, ps, 11, 9, 1, 1, 0xFFB45309);
            } else if ("needle".equals(needKind)) {
                px(canvas, x0, y0, ps, 1, 13, 2, 2, 0xFF64748B);
                px(canvas, x0, y0, ps, 3, 11, 2, 2, 0xFF94A3B8);
                px(canvas, x0, y0, ps, 5, 7, 5, 5, 0xFF0F172A);
                px(canvas, x0, y0, ps, 6, 8, 3, 3, 0xFFE2E8F0);
                px(canvas, x0, y0, ps, 6, 9, 2, 2, 0xFF22C55E);
                px(canvas, x0, y0, ps, 10, 4, 2, 3, 0xFFCBD5E1);
                px(canvas, x0, y0, ps, 11, 2, 3, 3, 0xFFEF4444);
                px(canvas, x0, y0, ps, 9, 6, 3, 1, 0xFF475569);
            } else if ("evo".equals(needKind)) {
                px(canvas, x0, y0, ps, 3, 2, 2, 3, 0xFF1E293B);
                px(canvas, x0, y0, ps, 11, 2, 2, 3, 0xFF1E293B);
                px(canvas, x0, y0, ps, 4, 4, 8, 7, 0xFF0F172A);
                px(canvas, x0, y0, ps, 5, 6, 2, 2, 0xFFFBBF24);
                px(canvas, x0, y0, ps, 9, 6, 2, 2, 0xFFFBBF24);
                px(canvas, x0, y0, ps, 3, 11, 10, 3, 0xFF0F172A);
                px(canvas, x0, y0, ps, 1, 5, 2, 2, 0xFFF59E0B);
                px(canvas, x0, y0, ps, 13, 5, 2, 2, 0xFFF59E0B);
            } else if ("fly".equals(needKind)) {
                px(canvas, x0, y0, ps, 2, 3, 4, 3, 0xFFCBD5E1);
                px(canvas, x0, y0, ps, 10, 3, 4, 3, 0xFFCBD5E1);
                px(canvas, x0, y0, ps, 3, 4, 2, 1, 0xFFFFFFFF);
                px(canvas, x0, y0, ps, 11, 4, 2, 1, 0xFFFFFFFF);
                px(canvas, x0, y0, ps, 6, 5, 4, 6, 0xFF0F172A);
                px(canvas, x0, y0, ps, 7, 6, 2, 2, 0xFFEF4444);
                px(canvas, x0, y0, ps, 4, 9, 2, 2, 0xFF334155);
                px(canvas, x0, y0, ps, 10, 9, 2, 2, 0xFF334155);
                px(canvas, x0, y0, ps, 1, 10, 2, 1, 0xFF64748B);
                px(canvas, x0, y0, ps, 13, 10, 2, 1, 0xFF64748B);
            } else if ("heart".equals(needKind)) {
                px(canvas, x0, y0, ps, 2, 2, 4, 2, 0xFF9F1239);
                px(canvas, x0, y0, ps, 10, 2, 4, 2, 0xFF9F1239);
                px(canvas, x0, y0, ps, 1, 4, 14, 4, 0xFFF43F5E);
                px(canvas, x0, y0, ps, 3, 3, 3, 2, 0xFFFB7185);
                px(canvas, x0, y0, ps, 10, 3, 3, 2, 0xFFFB7185);
                px(canvas, x0, y0, ps, 3, 4, 2, 2, 0xFFFFE4E6);
                px(canvas, x0, y0, ps, 2, 8, 12, 2, 0xFFE11D48);
                px(canvas, x0, y0, ps, 4, 10, 8, 2, 0xFFE11D48);
                px(canvas, x0, y0, ps, 6, 12, 4, 2, 0xFFBE123C);
                px(canvas, x0, y0, ps, 7, 14, 2, 1, 0xFF9F1239);
            } else if ("sweat".equals(needKind)) {
                px(canvas, x0, y0, ps, 7, 1, 2, 2, 0xFF0369A1);
                px(canvas, x0, y0, ps, 6, 3, 4, 2, 0xFF38BDF8);
                px(canvas, x0, y0, ps, 5, 5, 6, 3, 0xFF38BDF8);
                px(canvas, x0, y0, ps, 4, 8, 8, 4, 0xFF0EA5E9);
                px(canvas, x0, y0, ps, 5, 12, 6, 2, 0xFF0284C7);
                px(canvas, x0, y0, ps, 6, 14, 4, 1, 0xFF0369A1);
                px(canvas, x0, y0, ps, 6, 6, 2, 3, 0xFFE0F2FE);
            } else {
                px(canvas, x0, y0, ps, 2, 1, 12, 14, 0xE00F172A);
                px(canvas, x0, y0, ps, 5, 3, 6, 2, 0xFFFBBF24);
                px(canvas, x0, y0, ps, 9, 5, 2, 2, 0xFFFBBF24);
                px(canvas, x0, y0, ps, 7, 7, 2, 3, 0xFFFDE047);
                px(canvas, x0, y0, ps, 7, 11, 2, 2, 0xFFFDE047);
            }
        }
    }

    private static class PoopPileView extends View {
        private final Paint paint = new Paint();
        private final RectF shadowRect = new RectF();
        private int stinkStep = 0;

        private static final String[] POOP_GRID = new String[] {
            "................",
            "................",
            "........KK......",
            ".......KHHK.....",
            "......KHHLLK....",
            "......KHLLMK....",
            "....KKKKLMKKKK..",
            "...KHHHHLLLLMMK.",
            "..KHHLLLLLLMMMDK",
            "..KLLMMMMMMMDDDK",
            ".KKKMMMMMMMMDDKK",
            "KHHHLLLLLLLLMMDK",
            "KHLLLLLMMMMMMMDK",
            "KLLMMMMDDDDDDDDK",
            ".KKKKKKKKKKKKKK.",
            "................",
        };

        public PoopPileView(Context context) {
            super(context);
            paint.setStyle(Paint.Style.FILL);
            paint.setAntiAlias(false);
        }

        public void setStinkStep(int step) {
            if (this.stinkStep != step) {
                this.stinkStep = step;
                invalidate();
            }
        }

        private int colorForChar(char ch) {
            switch (ch) {
                case 'K': return 0xFF3B2109;
                case 'H': return 0xFFF3C16E;
                case 'L': return 0xFFD99A44;
                case 'M': return 0xFFB5752B;
                case 'D': return 0xFF865018;
                default: return 0;
            }
        }

        @Override
        protected void onDraw(Canvas canvas) {
            super.onDraw(canvas);
            float w = getWidth();
            float h = getHeight();
            if (w <= 0f || h <= 0f) return;

            float density = getResources().getDisplayMetrics().density;
            float drawScale = Math.min(w / (42f * density), h / (46f * density));
            float topStinkSpace = 7f * density * drawScale;
            float iconSize = Math.min(w - 4f * density * drawScale, h - topStinkSpace - 3f * density * drawScale);
            if (iconSize <= 0f) return;
            float ps = iconSize / 16f;
            float x0 = (w - iconSize) * 0.5f;
            float y0 = h - iconSize - 2f * density * drawScale;

            // Ground shadow beneath pile
            paint.setAntiAlias(true);
            paint.setColor(0x66000000);
            shadowRect.set(x0 + iconSize * 0.14f, h - 4.5f * density * drawScale, x0 + iconSize * 0.86f, h - 0.5f * density * drawScale);
            canvas.drawOval(shadowRect, paint);
            paint.setAntiAlias(false);

            // Subtle rising pixel stink wisps
            float wispOffsetA = (stinkStep % 2 == 0) ? 0f : -1.5f * density * drawScale;
            float wispOffsetB = (stinkStep % 2 == 0) ? -1.5f * density * drawScale : 0f;
            paint.setColor(0xCCA3E635);
            canvas.drawRect(x0 + iconSize * 0.30f, y0 - 4f * density * drawScale + wispOffsetA, x0 + iconSize * 0.30f + 2.2f * density * drawScale, y0 - 0.5f * density * drawScale + wispOffsetA, paint);
            paint.setColor(0xCCFCD34D);
            canvas.drawRect(x0 + iconSize * 0.64f, y0 - 5f * density * drawScale + wispOffsetB, x0 + iconSize * 0.64f + 2.2f * density * drawScale, y0 - 1.2f * density * drawScale + wispOffsetB, paint);

            // Crisp 16x16 pixel poop coil
            for (int r = 0; r < POOP_GRID.length; r++) {
                String row = POOP_GRID[r];
                for (int c = 0; c < row.length(); c++) {
                    int color = colorForChar(row.charAt(c));
                    if (color == 0) continue;
                    paint.setColor(color);
                    canvas.drawRect(
                        x0 + c * ps,
                        y0 + r * ps,
                        x0 + (c + 1) * ps,
                        y0 + (r + 1) * ps,
                        paint
                    );
                }
            }
        }
    }

    private static class PixelToyBallView extends View {
        private final Paint paint = new Paint();
        private float ballRotation = 0f;

        private static final String[] BALL_GRID = new String[] {
            "....kkkkkk....",
            "..kkwwwwyykk..",
            ".kwwwwwyyyyyk.",
            ".kccccwwyyyrrk",
            "kccccccwyyrrrk",
            "kcccbbccyrrrrk",
            "kccbbbbccrrrdk",
            "kcbbbbbbccsssk",
            ".kbbbbbccsssk.",
            ".kbbbccsssssk.",
            "..kksssssskk..",
            "....kkkkkk...."
        };

        public PixelToyBallView(Context context) {
            super(context);
            paint.setStyle(Paint.Style.FILL);
            paint.setAntiAlias(false);
        }

        public void setBallRotation(float deg) {
            this.ballRotation = deg;
            invalidate();
        }

        private int colorForChar(char ch) {
            switch (ch) {
                case 'k': return 0xFF0F172A;
                case 'w': return 0xFFFFFFFF;
                case 'c': return 0xFF22D3EE;
                case 'b': return 0xFF0284C7;
                case 'r': return 0xFFF43F5E;
                case 'd': return 0xFFBE123C;
                case 'y': return 0xFFFDE047;
                case 's': return 0xFFCBD5E1;
                default: return 0;
            }
        }

        @Override
        protected void onDraw(Canvas canvas) {
            super.onDraw(canvas);
            float w = getWidth();
            float h = getHeight();
            if (w <= 0f || h <= 0f) return;

            float drawArea = Math.min(w, h) * (36f / 44f);
            if (drawArea <= 0f) return;

            int cols = BALL_GRID[0].length();
            int rows = BALL_GRID.length;
            float ps = drawArea / Math.max(cols, rows);
            float gridW = cols * ps;
            float gridH = rows * ps;
            float x0 = (w - gridW) * 0.5f;
            float y0 = (h - gridH) * 0.5f;

            canvas.save();
            canvas.rotate(ballRotation, w * 0.5f, h * 0.5f);
            for (int r = 0; r < rows; r++) {
                String row = BALL_GRID[r];
                for (int c = 0; c < row.length(); c++) {
                    int color = colorForChar(row.charAt(c));
                    if (color == 0) continue;
                    paint.setColor(color);
                    canvas.drawRect(
                        x0 + c * ps,
                        y0 + r * ps,
                        x0 + (c + 1) * ps,
                        y0 + (r + 1) * ps,
                        paint
                    );
                }
            }
            canvas.restore();
        }
    }

    private void clearPoopWindows() {
        if (windowManager != null) {
            for (PoopWindowItem item : poopWindows) {
                if (item != null && item.container != null) {
                    try {
                        windowManager.removeView(item.container);
                    } catch (Exception ignored) {}
                }
            }
        }
        poopWindows.clear();
        lastSyncedPoopCount = 0;
    }

    private int getOverlayWindowLayoutType() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            return WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY;
        }
        return WindowManager.LayoutParams.TYPE_PHONE;
    }

    private float[] clampPoopWindowCoords(float rawX, float rawY, int boxW, int boxH) {
        int minX = dpToPx(10);
        int maxX = Math.max(minX + 20, screenW - boxW - dpToPx(10));
        int minY = Math.max(dpToPx(24), dpToPx(64) - topSystemOffsetPx);
        int maxY = Math.max(minY + 40, screenH - boxH - dpToPx(22) - topSystemOffsetPx);
        float cx = Math.max(minX, Math.min(maxX, rawX));
        float cy = Math.max(minY, Math.min(maxY, rawY));
        return new float[] { cx, cy };
    }

    private float[] pickScatteredPoopCoords(int boxW, int boxH, int[] outRowIdx) {
        int minX = dpToPx(14);
        int maxX = Math.max(minX + 24, screenW - boxW - dpToPx(14));
        float bestX = minX;
        float bestY = Math.max(dpToPx(80), screenH * 0.65f);
        int bestRow = -1;
        float bestDist = -1f;

        for (int attempt = 0; attempt < 18; attempt++) {
            int candRow = -1;
            float rawY;
            if (!isFlyingPet && rowYs != null && rowYs.length > 0) {
                candRow = random.nextInt(rowYs.length);
                rawY = rowYs[candRow] - boxH - topSystemOffsetPx;
            } else {
                float minFlyY = Math.max(dpToPx(60), screenH * 0.42f);
                float maxFlyY = Math.max(minFlyY + 40f, screenH - boxH - dpToPx(30) - topSystemOffsetPx);
                rawY = minFlyY + random.nextFloat() * (maxFlyY - minFlyY);
            }
            float rawX = minX + random.nextFloat() * (maxX - minX);
            float[] clamped = clampPoopWindowCoords(rawX, rawY, boxW, boxH);

            float minDist = Float.MAX_VALUE;
            for (PoopWindowItem existing : poopWindows) {
                float d = (float) Math.hypot(clamped[0] - existing.x, clamped[1] - existing.y);
                if (d < minDist) minDist = d;
            }
            if (minDist > bestDist) {
                bestDist = minDist;
                bestX = clamped[0];
                bestY = clamped[1];
                bestRow = candRow;
            }
            if (minDist >= dpToPx(56)) break;
        }
        outRowIdx[0] = bestRow;
        return new float[] { bestX, bestY };
    }

    private void syncPoopWindowsToCount(boolean preferDropAtPet) {
        if (windowManager == null) return;
        int targetCount = Math.max(0, Math.min(4, petPoopCount));
        if (targetCount == 0 || isDepartingForBattle) {
            if (!poopWindows.isEmpty()) {
                clearPoopWindows();
            }
            lastSyncedPoopCount = targetCount;
            return;
        }

        refreshScreenMetrics();
        float ps = getPropScaleFactor();
        int boxW = scaledDpToPx(42f, ps);
        int boxH = scaledDpToPx(46f, ps);

        while (poopWindows.size() > targetCount) {
            PoopWindowItem removed = poopWindows.remove(poopWindows.size() - 1);
            if (removed != null && removed.container != null) {
                try {
                    windowManager.removeView(removed.container);
                } catch (Exception ignored) {}
            }
        }

        int layoutType = getOverlayWindowLayoutType();
        boolean droppedAtPet = false;
        while (poopWindows.size() < targetCount) {
            float px;
            float py;
            int rowIdx = -1;

            if (preferDropAtPet && !droppedAtPet && floatingView != null && offScreenPhase != OffScreenPhase.HIDDEN && !isPetSleeping) {
                int dropOff = scaledDpToPx(8f, ps);
                float rawX = facingRight ? (posX - dropOff) : (posX + viewW - boxW + dropOff);
                float rawY = getFootYForTopY(posY) - topSystemOffsetPx - boxH;
                float[] clamped = clampPoopWindowCoords(rawX, rawY, boxW, boxH);
                px = clamped[0];
                py = clamped[1];
                rowIdx = isFlyingPet ? -1 : currentRowIndex;
                droppedAtPet = true;
            } else {
                int[] rowHolder = new int[] { -1 };
                float[] picked = pickScatteredPoopCoords(boxW, boxH, rowHolder);
                px = picked[0];
                py = picked[1];
                rowIdx = rowHolder[0];
            }

            FrameLayout container = new FrameLayout(this);
            container.setBackgroundColor(Color.TRANSPARENT);
            PoopPileView pileView = new PoopPileView(this);
            pileView.setContentDescription("Clean Digimon poop");
            container.addView(pileView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            ));
            container.setClickable(true);
            container.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    v.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
                    onOverlayPoopTapped();
                }
            });

            WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                boxW,
                boxH,
                layoutType,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE |
                WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL |
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                PixelFormat.TRANSLUCENT
            );
            lp.gravity = Gravity.TOP | Gravity.START;
            lp.x = Math.round(px);
            lp.y = Math.round(py);

            try {
                windowManager.addView(container, lp);
                PoopWindowItem item = new PoopWindowItem();
                item.container = container;
                item.view = pileView;
                item.lp = lp;
                item.x = px;
                item.y = py;
                item.rowIndex = rowIdx;
                poopWindows.add(item);
            } catch (Exception ignored) {
                break;
            }
        }
        lastSyncedPoopCount = targetCount;
    }

    private void onOverlayPoopTapped() {
        clearPoopWindows();
        long nowMs = System.currentTimeMillis();
        petPoopCount = 0;
        lastPoopAtMs = nowMs;
        petHappiness = Math.min(100, petHappiness + 5);

        SharedPreferences prefs = getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE);
        prefs.edit()
            .putBoolean("pendingPoopCleaned", true)
            .putInt("pendingPoopCleanCount", prefs.getInt("pendingPoopCleanCount", 0) + 1)
            .putLong("lastOverlayPoopCleanAtMs", nowMs)
            .putInt("lastKnownPoopCount", 0)
            .putLong("lastPoopAtMs", nowMs)
            .putInt("lastKnownHappiness", petHappiness)
            .apply();

        OverlayPlugin.reschedulePoopAlarmsFromOverlay(this, 0, poopIntervalMs, nowMs);
        updateHudStatsText();
        refreshNeedsBubbleState();
        triggerHudHopFeedback("All clean! Feels fresh! ✨");
    }

    private void setupCareHudOverlay(int layoutType) {
        if (windowManager == null || hudStatsContainer != null) return;

        // 1. Top Stats Pill (Hunger Hearts + Happiness Stars)
        hudStatsContainer = new LinearLayout(this);
        hudStatsContainer.setOrientation(LinearLayout.HORIZONTAL);
        hudStatsContainer.setGravity(Gravity.CENTER);
        hudStatsContainer.setVisibility(View.GONE);
        GradientDrawable statsBg = new GradientDrawable();
        statsBg.setColor(0xEB0F172A);
        statsBg.setCornerRadius(dpToPx(12));
        statsBg.setStroke(dpToPx(1), 0xFF38BDF8);
        hudStatsContainer.setBackground(statsBg);
        hudStatsContainer.setPadding(dpToPx(10), dpToPx(4), dpToPx(10), dpToPx(4));
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            hudStatsContainer.setElevation(dpToPx(6));
        }

        hudStatsTextView = new TextView(this);
        hudStatsTextView.setTypeface(Typeface.create(Typeface.MONOSPACE, Typeface.BOLD));
        hudStatsTextView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f);
        hudStatsTextView.setGravity(Gravity.CENTER);
        hudStatsTextView.setSingleLine(true);
        hudStatsContainer.addView(hudStatsTextView, new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ));

        hudStatsParams = new WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            layoutType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE |
            WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE |
            WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        );
        hudStatsParams.gravity = Gravity.TOP | Gravity.START;
        hudStatsParams.x = 0;
        hudStatsParams.y = 0;

        try {
            windowManager.addView(hudStatsContainer, hudStatsParams);
        } catch (Exception ignored) {
            hudStatsContainer = null;
        }

        // 2. Bottom 5-Button Care Bar (MEAT, VIT, PRAISE, BALL, CHAT)
        hudButtonsContainer = new LinearLayout(this);
        hudButtonsContainer.setOrientation(LinearLayout.HORIZONTAL);
        hudButtonsContainer.setGravity(Gravity.CENTER);
        hudButtonsContainer.setVisibility(View.GONE);
        GradientDrawable barBg = new GradientDrawable();
        barBg.setColor(0xEB0F172A);
        barBg.setCornerRadius(dpToPx(14));
        barBg.setStroke(dpToPx(1), 0xFF334155);
        hudButtonsContainer.setBackground(barBg);
        hudButtonsContainer.setPadding(dpToPx(4), dpToPx(5), dpToPx(4), dpToPx(5));
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            hudButtonsContainer.setElevation(dpToPx(8));
        }
        hudButtonsContainer.setOnTouchListener(new View.OnTouchListener() {
            @Override
            public boolean onTouch(View v, MotionEvent event) {
                if (event.getAction() == MotionEvent.ACTION_DOWN) {
                    resetHudAutoHide();
                }
                return false;
            }
        });

        hudMeatBtn = createHudActionButton("🍖", "MEAT", 0xFFFDBA74, 0xFFEA580C, true);
        hudFoodIconLabel = (TextView) hudMeatBtn.getChildAt(0);
        hudMeatLabel = (TextView) hudMeatBtn.getChildAt(1);
        hudMeatBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                v.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
                onHudMeatClicked();
            }
        });

        hudVitBtn = createHudActionButton("💊", "VIT", 0xFF7DD3FC, 0xFF0284C7, false);
        hudVitLabel = (TextView) hudVitBtn.getChildAt(1);
        hudVitBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                v.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
                onHudVitClicked();
            }
        });

        hudPraiseBtn = createHudActionButton("💖", "PRAISE", 0xFFFDA4AF, 0xFFE11D48, false);
        hudPraiseBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                v.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
                onHudPraiseClicked();
            }
        });

        hudBallBtn = createHudActionButton("⚽", "BALL", 0xFF67E8F9, 0xFF06B6D4, false);
        hudBallIconLabel = (TextView) hudBallBtn.getChildAt(0);
        hudBallLabel = (TextView) hudBallBtn.getChildAt(1);
        hudBallBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                v.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
                onHudBallClicked();
            }
        });

        hudChatBtn = createHudActionButton("💬", "CHAT", 0xFF93C5FD, 0xFF2563EB, false);
        hudChatBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                v.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
                onHudChatClicked();
            }
        });

        hudMedBtn = createHudActionButton("🛡️", "MED 0", 0xFF6EE7B7, 0xFF10B981, true);
        hudMedLabel = (TextView) hudMedBtn.getChildAt(1);
        hudMedBtn.getLayoutParams().width = dpToPx(74);
        hudMedBtn.setVisibility(View.GONE);
        hudMedBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                v.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
                onHudEmergencyMedClicked();
            }
        });

        hudOpenAppBtn = createHudActionButton("📱", "OPEN APP", 0xFFFECDD3, 0xFFF43F5E, false);
        hudOpenAppBtn.getLayoutParams().width = dpToPx(74);
        hudOpenAppBtn.setVisibility(View.GONE);
        hudOpenAppBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                v.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
                onHudOpenAppClicked();
            }
        });

        hudButtonsContainer.addView(hudMeatBtn);
        hudButtonsContainer.addView(hudVitBtn);
        hudButtonsContainer.addView(hudPraiseBtn);
        hudButtonsContainer.addView(hudBallBtn);
        hudButtonsContainer.addView(hudChatBtn);
        hudButtonsContainer.addView(hudMedBtn);
        hudButtonsContainer.addView(hudOpenAppBtn);

        hudButtonsParams = new WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            layoutType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE |
            WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL |
            WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        );
        hudButtonsParams.gravity = Gravity.TOP | Gravity.START;
        hudButtonsParams.x = 0;
        hudButtonsParams.y = 0;

        try {
            windowManager.addView(hudButtonsContainer, hudButtonsParams);
        } catch (Exception ignored) {
            hudButtonsContainer = null;
        }

        updateHudStatsText();
        applyCareHudScale();
    }

    private float getPropScaleFactor() {
        float clamped = Math.max(0.45f, Math.min(1.35f, overlayScale));
        return Math.max(0.48f, Math.min(1.25f, clamped / 0.85f));
    }

    private float getMenuScaleFactor() {
        float clamped = Math.max(0.45f, Math.min(1.35f, overlayScale));
        return Math.max(0.50f, Math.min(1.15f, clamped / 0.85f));
    }

    private int scaledDpToPx(float dp, float factor) {
        float density = getResources().getDisplayMetrics().density;
        return Math.max(1, Math.round(dp * density * factor));
    }

    private void applyPoopWindowsScale() {
        if (windowManager == null || poopWindows.isEmpty()) return;
        refreshScreenMetrics();
        float ps = getPropScaleFactor();
        int boxW = scaledDpToPx(42f, ps);
        int boxH = scaledDpToPx(46f, ps);
        for (int i = 0; i < poopWindows.size(); i++) {
            PoopWindowItem item = poopWindows.get(i);
            if (item == null || item.container == null || item.lp == null) continue;
            float[] clamped = clampPoopWindowCoords(item.x, item.y, boxW, boxH);
            item.x = clamped[0];
            item.y = clamped[1];
            item.lp.width = boxW;
            item.lp.height = boxH;
            item.lp.x = Math.round(item.x);
            item.lp.y = Math.round(item.y);
            try {
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.KITKAT || item.container.isAttachedToWindow()) {
                    windowManager.updateViewLayout(item.container, item.lp);
                }
            } catch (Exception ignored) {}
            if (item.view != null) {
                item.view.invalidate();
            }
        }
    }

    private void applyBallWindowScale() {
        float ps = getPropScaleFactor();
        ballBoxSizePx = scaledDpToPx(44f, ps);
        if (windowManager == null || ballContainer == null || ballParams == null) return;
        refreshScreenMetrics();
        int minBallX = dpToPx(6);
        int maxBallX = Math.max(minBallX + 20, screenW - ballBoxSizePx - dpToPx(6));
        int minBallY = Math.max(dpToPx(24), dpToPx(58) - topSystemOffsetPx);
        int maxBallY = Math.max(minBallY + 40, screenH - ballBoxSizePx - dpToPx(24) - topSystemOffsetPx);
        ballX = Math.max(minBallX, Math.min(maxBallX, ballX));
        ballY = Math.max(minBallY, Math.min(maxBallY, ballY));
        ballParams.width = ballBoxSizePx;
        ballParams.height = ballBoxSizePx;
        ballParams.x = Math.round(ballX);
        ballParams.y = Math.round(ballY);
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.KITKAT || ballContainer.isAttachedToWindow()) {
                windowManager.updateViewLayout(ballContainer, ballParams);
            }
        } catch (Exception ignored) {}
        if (ballView != null) {
            ballView.invalidate();
        }
    }

    private void applyScaledHudButton(LinearLayout btn, float baseWidthDp, boolean isFirst, float ms) {
        if (btn == null) return;
        Object tag = btn.getTag();
        int borderColor = (tag instanceof Integer) ? (Integer) tag : 0xFF334155;
        boolean isActiveBall = (btn == hudBallBtn && ballActive);
        GradientDrawable btnBg = new GradientDrawable();
        btnBg.setColor(isActiveBall ? 0xEE083344 : 0xD91E293B);
        btnBg.setCornerRadius(scaledDpToPx(10f, ms));
        btnBg.setStroke(Math.max(1, scaledDpToPx(1f, ms)), isActiveBall ? 0xFF22D3EE : borderColor);
        btn.setBackground(btnBg);
        btn.setPadding(scaledDpToPx(5f, ms), scaledDpToPx(4f, ms), scaledDpToPx(5f, ms), scaledDpToPx(4f, ms));
        ViewGroup.LayoutParams rawLp = btn.getLayoutParams();
        if (rawLp instanceof LinearLayout.LayoutParams) {
            LinearLayout.LayoutParams lp = (LinearLayout.LayoutParams) rawLp;
            lp.width = scaledDpToPx(baseWidthDp, ms);
            lp.leftMargin = isFirst ? 0 : scaledDpToPx(3f, ms);
            btn.setLayoutParams(lp);
        }
        if (btn.getChildCount() >= 2) {
            View c0 = btn.getChildAt(0);
            View c1 = btn.getChildAt(1);
            if (c0 instanceof TextView) {
                ((TextView) c0).setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f * ms);
            }
            if (c1 instanceof TextView) {
                ((TextView) c1).setTextSize(TypedValue.COMPLEX_UNIT_SP, 8f * ms);
            }
        }
    }

    private void applyCareHudScale() {
        float ms = getMenuScaleFactor();
        if (hudStatsContainer != null) {
            GradientDrawable statsBg = new GradientDrawable();
            statsBg.setColor(0xEB0F172A);
            statsBg.setCornerRadius(scaledDpToPx(12f, ms));
            statsBg.setStroke(Math.max(1, scaledDpToPx(1f, ms)), 0xFF38BDF8);
            hudStatsContainer.setBackground(statsBg);
            hudStatsContainer.setPadding(scaledDpToPx(10f, ms), scaledDpToPx(4f, ms), scaledDpToPx(10f, ms), scaledDpToPx(4f, ms));
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                hudStatsContainer.setElevation(scaledDpToPx(6f, ms));
            }
        }
        if (hudStatsTextView != null) {
            hudStatsTextView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f * ms);
        }
        if (hudButtonsContainer != null) {
            GradientDrawable barBg = new GradientDrawable();
            barBg.setColor(0xEB0F172A);
            barBg.setCornerRadius(scaledDpToPx(14f, ms));
            barBg.setStroke(Math.max(1, scaledDpToPx(1f, ms)), 0xFF334155);
            hudButtonsContainer.setBackground(barBg);
            hudButtonsContainer.setPadding(scaledDpToPx(4f, ms), scaledDpToPx(5f, ms), scaledDpToPx(4f, ms), scaledDpToPx(5f, ms));
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                hudButtonsContainer.setElevation(scaledDpToPx(8f, ms));
            }
        }
        applyScaledHudButton(hudMeatBtn, 48f, true, ms);
        applyScaledHudButton(hudVitBtn, 48f, false, ms);
        applyScaledHudButton(hudPraiseBtn, 48f, false, ms);
        applyScaledHudButton(hudBallBtn, 48f, false, ms);
        applyScaledHudButton(hudChatBtn, 48f, false, ms);
        applyScaledHudButton(hudMedBtn, 74f, true, ms);
        applyScaledHudButton(hudOpenAppBtn, 74f, false, ms);
        if (hudVisible) {
            updateCareHudPositions();
        }
    }

    private LinearLayout createHudActionButton(String icon, String label, int textColor, int borderColor, boolean isFirst) {
        float ms = getMenuScaleFactor();
        LinearLayout btn = new LinearLayout(this);
        btn.setOrientation(LinearLayout.VERTICAL);
        btn.setGravity(Gravity.CENTER);
        btn.setClickable(true);
        btn.setFocusable(false);
        btn.setTag(borderColor);
        GradientDrawable btnBg = new GradientDrawable();
        btnBg.setColor(0xD91E293B);
        btnBg.setCornerRadius(scaledDpToPx(10f, ms));
        btnBg.setStroke(Math.max(1, scaledDpToPx(1f, ms)), borderColor);
        btn.setBackground(btnBg);
        btn.setPadding(scaledDpToPx(5f, ms), scaledDpToPx(4f, ms), scaledDpToPx(5f, ms), scaledDpToPx(4f, ms));

        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
            scaledDpToPx(48f, ms),
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        if (!isFirst) {
            lp.leftMargin = scaledDpToPx(3f, ms);
        }
        btn.setLayoutParams(lp);

        TextView iconTv = new TextView(this);
        iconTv.setText(icon);
        iconTv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f);
        iconTv.setGravity(Gravity.CENTER);
        btn.addView(iconTv);

        TextView labelTv = new TextView(this);
        labelTv.setText(label);
        labelTv.setTextColor(textColor);
        labelTv.setTypeface(Typeface.create(Typeface.MONOSPACE, Typeface.BOLD));
        labelTv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 8f);
        labelTv.setGravity(Gravity.CENTER);
        labelTv.setSingleLine(true);
        btn.addView(labelTv);

        return btn;
    }

    private void updateHudStatsText() {
        int filledHearts = petHunger <= 0 ? 0 : Math.min(4, (int) Math.ceil((petHunger / 100.0) * 4.0));
        int filledStars = petHappiness <= 0 ? 0 : Math.min(4, (int) Math.ceil((petHappiness / 100.0) * 4.0));

        if (hudStatsTextView != null) {
            if (isPetUnconscious) {
                SpannableStringBuilder koSb = new SpannableStringBuilder();
                koSb.append("💫 UNCONSCIOUS · HP 0/" + Math.max(1, invPlayerMaxHp));
                koSb.setSpan(new ForegroundColorSpan(0xFFFECDD3), 0, koSb.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
                hudStatsTextView.setText(koSb);
            } else {
                SpannableStringBuilder sb = new SpannableStringBuilder();
                int start = sb.length();
                sb.append("H:");
                sb.setSpan(new ForegroundColorSpan(0xFFFCD34D), start, sb.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);

                for (int i = 0; i < 4; i++) {
                    boolean f = i < filledHearts;
                    int s = sb.length();
                    sb.append(f ? "♥" : "♡");
                    sb.setSpan(new ForegroundColorSpan(f ? 0xFFFB7185 : 0xFF475569), s, sb.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
                }

                int sepStart = sb.length();
                sb.append("  ");
                sb.setSpan(new ForegroundColorSpan(0xFF64748B), sepStart, sb.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);

                int starPrefixStart = sb.length();
                sb.append("S:");
                sb.setSpan(new ForegroundColorSpan(0xFF7DD3FC), starPrefixStart, sb.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);

                for (int i = 0; i < 4; i++) {
                    boolean f = i < filledStars;
                    int s = sb.length();
                    sb.append(f ? "★" : "☆");
                    sb.setSpan(new ForegroundColorSpan(f ? 0xFFFACC15 : 0xFF475569), s, sb.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
                }

                hudStatsTextView.setText(sb);
            }
        }

        int totalMedStock = getTotalRecoveryDiskStock();
        int normalVis = isPetUnconscious ? View.GONE : View.VISIBLE;
        int emergVis = isPetUnconscious ? View.VISIBLE : View.GONE;
        if (hudMeatBtn != null) hudMeatBtn.setVisibility(normalVis);
        if (hudVitBtn != null) hudVitBtn.setVisibility(normalVis);
        if (hudPraiseBtn != null) hudPraiseBtn.setVisibility(normalVis);
        if (hudBallBtn != null) hudBallBtn.setVisibility(normalVis);
        if (hudChatBtn != null) hudChatBtn.setVisibility(normalVis);
        if (hudMedBtn != null) hudMedBtn.setVisibility(emergVis);
        if (hudOpenAppBtn != null) hudOpenAppBtn.setVisibility(emergVis);
        if (hudMedLabel != null) {
            hudMedLabel.setText("MED " + totalMedStock);
            hudMedLabel.setTextColor(totalMedStock > 0 ? 0xFF6EE7B7 : 0xFF94A3B8);
        }

        int activeStock = getStockForFoodKind(activeFoodKind);
        String foodIconEmoji = getEmojiForFoodKind(activeFoodKind);
        String foodShortLabel = getShortLabelForFoodKind(activeFoodKind);
        int foodActiveColor = getLabelColorForFoodKind(activeFoodKind);
        if (hudFoodIconLabel != null) {
            hudFoodIconLabel.setText(foodIconEmoji);
        }
        if (hudMeatLabel != null) {
            hudMeatLabel.setText(foodShortLabel + " " + activeStock);
            hudMeatLabel.setTextColor(activeStock > 0 ? foodActiveColor : 0xFF94A3B8);
        }
        if (hudVitLabel != null) {
            hudVitLabel.setText(petVitaminStock > 0 ? ("VIT " + petVitaminStock) : "VIT 0");
            hudVitLabel.setTextColor(petVitaminStock > 0 ? 0xFF7DD3FC : 0xFF94A3B8);
        }
        if (hudBallBtn != null && hudBallLabel != null) {
            float ms = getMenuScaleFactor();
            GradientDrawable ballBtnBg = new GradientDrawable();
            ballBtnBg.setColor(ballActive ? 0xEE083344 : 0xD91E293B);
            ballBtnBg.setCornerRadius(scaledDpToPx(10f, ms));
            ballBtnBg.setStroke(Math.max(1, scaledDpToPx(1f, ms)), ballActive ? 0xFF22D3EE : 0xFF06B6D4);
            hudBallBtn.setBackground(ballBtnBg);
            hudBallLabel.setText(ballActive ? "STOP" : "BALL");
            hudBallLabel.setTextColor(ballActive ? 0xFFA5F3FC : 0xFF67E8F9);
        }
        if (webView != null) {
            webView.evaluateJavascript(
                "window.setPetMood && window.setPetMood(" + petHunger + "," + petHappiness + "," + (isPetSleeping ? "true" : "false") + ");"
                + "if(window.setPetUnconscious)window.setPetUnconscious(" + (isPetUnconscious ? "true" : "false") + ");",
                null
            );
        }
    }

    private void toggleCareHud() {
        setHudVisible(!hudVisible);
    }

    private void setHudVisible(boolean visible) {
        if (hudStatsContainer == null || hudButtonsContainer == null) return;
        if (visible && offScreenPhase == OffScreenPhase.HIDDEN) return;

        hudVisible = visible;
        physicsHandler.removeCallbacks(hudAutoHideRunnable);
        if (visible) {
            setChatBarVisible(false);
            advanceOverlayHungerClock(System.currentTimeMillis());
            updateHudStatsText();
            hudStatsContainer.setVisibility(View.VISIBLE);
            hudButtonsContainer.setVisibility(View.VISIBLE);
            updateCareHudPositions();
            if (bubbleVisible) {
                updateBubblePosition();
            }
            refreshNeedsBubblePresentation();
            if (webView != null) {
                webView.evaluateJavascript("window.setPetMoodSuppressed && window.setPetMoodSuppressed(true);", null);
            }
            resetHudAutoHide();
        } else {
            hudStatsContainer.setVisibility(View.GONE);
            hudButtonsContainer.setVisibility(View.GONE);
            if (bubbleVisible) {
                updateBubblePosition();
            }
            refreshNeedsBubblePresentation();
            if (webView != null) {
                webView.evaluateJavascript("window.setPetMoodSuppressed && window.setPetMoodSuppressed(false);", null);
            }
        }
    }

    private void resetHudAutoHide() {
        physicsHandler.removeCallbacks(hudAutoHideRunnable);
        if (hudVisible) {
            physicsHandler.postDelayed(hudAutoHideRunnable, 3000L);
        }
    }

    private void updateCareHudPositions() {
        if (!hudVisible || hudStatsContainer == null || hudButtonsContainer == null || params == null || windowManager == null) {
            return;
        }
        try {
            int maxWSpec = View.MeasureSpec.makeMeasureSpec(Math.max(dpToPx(200), screenW - dpToPx(16)), View.MeasureSpec.AT_MOST);
            int maxHSpec = View.MeasureSpec.makeMeasureSpec(dpToPx(120), View.MeasureSpec.AT_MOST);

            float ms = getMenuScaleFactor();
            hudStatsContainer.measure(maxWSpec, maxHSpec);
            int sw = Math.max(scaledDpToPx(80f, ms), hudStatsContainer.getMeasuredWidth());
            int sh = Math.max(scaledDpToPx(24f, ms), hudStatsContainer.getMeasuredHeight());

            hudButtonsContainer.measure(maxWSpec, maxHSpec);
            int bw = Math.max(scaledDpToPx(180f, ms), hudButtonsContainer.getMeasuredWidth());
            int bh = Math.max(scaledDpToPx(42f, ms), hudButtonsContainer.getMeasuredHeight());

            int petCenterX = Math.round(params.x + viewW * 0.5f);
            int spriteTopInWindow = Math.max(dpToPx(4), viewH - dpToPx(12 + bubbleSpriteHeightDp));
            int spriteTopY = params.y + spriteTopInWindow;

            int sx = Math.round(petCenterX - sw * 0.5f);
            int minSx = dpToPx(6);
            int maxSx = Math.max(minSx, screenW - sw - dpToPx(6));
            sx = Math.max(minSx, Math.min(maxSx, sx));

            int bx = Math.round(petCenterX - bw * 0.5f);
            int minBx = dpToPx(6);
            int maxBx = Math.max(minBx, screenW - bw - dpToPx(6));
            bx = Math.max(minBx, Math.min(maxBx, bx));

            int sy = spriteTopY - sh - scaledDpToPx(6f, ms);
            int by = params.y + viewH - scaledDpToPx(2f, ms);

            // Keep inside vertical screen bounds cleanly
            if (sy < dpToPx(12)) {
                sy = params.y + viewH - scaledDpToPx(2f, ms);
                by = sy + sh + scaledDpToPx(4f, ms);
            }
            int maxBy = Math.max(dpToPx(16), screenH - bh - dpToPx(16) - topSystemOffsetPx);
            if (by > maxBy) {
                by = maxBy;
            }

            if (hudStatsParams.x != sx || hudStatsParams.y != sy) {
                hudStatsParams.x = sx;
                hudStatsParams.y = sy;
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.KITKAT || hudStatsContainer.isAttachedToWindow()) {
                    windowManager.updateViewLayout(hudStatsContainer, hudStatsParams);
                }
            }

            if (hudButtonsParams.x != bx || hudButtonsParams.y != by) {
                hudButtonsParams.x = bx;
                hudButtonsParams.y = by;
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.KITKAT || hudButtonsContainer.isAttachedToWindow()) {
                    windowManager.updateViewLayout(hudButtonsContainer, hudButtonsParams);
                }
            }
        } catch (Exception ignored) {
            // Safe guard
        }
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

    private int getStockForFoodKind(String kind) {
        if ("sirloin".equals(kind)) return petSirloinStock;
        if ("mushroom".equals(kind)) return petMushroomStock;
        if ("berry".equals(kind)) return petBerryStock;
        if ("carrot".equals(kind)) return petCarrotStock;
        if ("broccoli".equals(kind)) return petBroccoliStock;
        if ("banana".equals(kind)) return petBananaStock;
        if ("melon".equals(kind)) return petMelonStock;
        if ("fish".equals(kind)) return petFishStock;
        return petBigMeatStock;
    }

    private static String getEmojiForFoodKind(String kind) {
        if ("sirloin".equals(kind)) return "🥩";
        if ("mushroom".equals(kind)) return "🍄";
        if ("berry".equals(kind)) return "🍓";
        if ("carrot".equals(kind)) return "🥕";
        if ("broccoli".equals(kind)) return "🥦";
        if ("banana".equals(kind)) return "🍌";
        if ("melon".equals(kind)) return "🍉";
        if ("fish".equals(kind)) return "🐟";
        return "🍖";
    }

    private static String getShortLabelForFoodKind(String kind) {
        if ("sirloin".equals(kind)) return "SIRLOIN";
        if ("mushroom".equals(kind)) return "SHROOM";
        if ("berry".equals(kind)) return "BERRY";
        if ("carrot".equals(kind)) return "CARROT";
        if ("broccoli".equals(kind)) return "BROCC";
        if ("banana".equals(kind)) return "BANANA";
        if ("melon".equals(kind)) return "MELON";
        if ("fish".equals(kind)) return "FISH";
        return "MEAT";
    }

    private static String getDisplayNameForFoodKind(String kind) {
        if ("sirloin".equals(kind)) return "Prime Sirloin";
        if ("mushroom".equals(kind)) return "Digi-Mushroom";
        if ("berry".equals(kind)) return "Digi-Berry";
        if ("carrot".equals(kind)) return "Digi-Carrot";
        if ("broccoli".equals(kind)) return "Digi-Broccoli";
        if ("banana".equals(kind)) return "Digi-Banana";
        if ("melon".equals(kind)) return "Digi-Melon";
        if ("fish".equals(kind)) return "Digi-Fish";
        return "Big Meat";
    }

    private static int getLabelColorForFoodKind(String kind) {
        if ("sirloin".equals(kind)) return 0xFFFCA5A5;
        if ("mushroom".equals(kind)) return 0xFFFDE047;
        if ("berry".equals(kind)) return 0xFFF9A8D4;
        if ("carrot".equals(kind)) return 0xFFFB923C;
        if ("broccoli".equals(kind)) return 0xFF4ADE80;
        if ("banana".equals(kind)) return 0xFFFACC15;
        if ("melon".equals(kind)) return 0xFFFB7185;
        if ("fish".equals(kind)) return 0xFF38BDF8;
        return 0xFFFDBA74;
    }

    private void recordCareSyncDelta(
        String foodKindUsed,
        int foodDelta,
        int vitDelta,
        boolean vitOverused,
        boolean vitHealed,
        long vitTsMs,
        int praiseDelta,
        long foodAtMs
    ) {
        SharedPreferences prefs = getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE);
        SharedPreferences.Editor editor = prefs.edit();
        if (foodDelta != 0) {
            if ("sirloin".equals(foodKindUsed)) {
                editor.putInt("pendingSirloinUsed", prefs.getInt("pendingSirloinUsed", 0) + foodDelta);
            } else if ("mushroom".equals(foodKindUsed)) {
                editor.putInt("pendingMushroomUsed", prefs.getInt("pendingMushroomUsed", 0) + foodDelta);
            } else if ("berry".equals(foodKindUsed)) {
                editor.putInt("pendingBerryUsed", prefs.getInt("pendingBerryUsed", 0) + foodDelta);
            } else if ("carrot".equals(foodKindUsed)) {
                editor.putInt("pendingCarrotUsed", prefs.getInt("pendingCarrotUsed", 0) + foodDelta);
            } else if ("broccoli".equals(foodKindUsed)) {
                editor.putInt("pendingBroccoliUsed", prefs.getInt("pendingBroccoliUsed", 0) + foodDelta);
            } else if ("banana".equals(foodKindUsed)) {
                editor.putInt("pendingBananaUsed", prefs.getInt("pendingBananaUsed", 0) + foodDelta);
            } else if ("melon".equals(foodKindUsed)) {
                editor.putInt("pendingMelonUsed", prefs.getInt("pendingMelonUsed", 0) + foodDelta);
            } else if ("fish".equals(foodKindUsed)) {
                editor.putInt("pendingFishUsed", prefs.getInt("pendingFishUsed", 0) + foodDelta);
            } else {
                editor.putInt("pendingMeatUsed", prefs.getInt("pendingMeatUsed", 0) + foodDelta);
            }
            if (foodAtMs > 0L) {
                editor.putLong("lastOverlayMeatAtMs", foodAtMs);
            }
        }
        if (vitDelta != 0) {
            editor.putInt("pendingVitUsed", prefs.getInt("pendingVitUsed", 0) + vitDelta);
            if (vitHealed) {
                editor.putInt("pendingVitHealCount", prefs.getInt("pendingVitHealCount", 0) + 1);
            }
            if (vitOverused) {
                editor.putInt("pendingVitOveruseCount", prefs.getInt("pendingVitOveruseCount", 0) + 1);
            }
            if (vitTsMs > 0L) {
                try {
                    JSONArray pendingArr = new JSONArray(prefs.getString("pendingVitTimestampsJson", "[]"));
                    pendingArr.put(vitTsMs);
                    editor.putString("pendingVitTimestampsJson", pendingArr.toString());
                } catch (Exception ignored) {
                    JSONArray fallback = new JSONArray();
                    fallback.put(vitTsMs);
                    editor.putString("pendingVitTimestampsJson", fallback.toString());
                }
            }
        }
        if (praiseDelta != 0) {
            editor.putInt("pendingPraiseCount", prefs.getInt("pendingPraiseCount", 0) + praiseDelta);
        }
        editor.putInt("lastKnownHunger", petHunger);
        editor.putInt("lastKnownHappiness", petHappiness);
        editor.putInt("lastKnownEnergy", petEnergy);
        editor.putBoolean("lastKnownIsSick", isPetSick);
        editor.putInt("lastKnownMeatStock", petBigMeatStock);
        editor.putInt("lastKnownSirloinStock", petSirloinStock);
        editor.putInt("lastKnownMushroomStock", petMushroomStock);
        editor.putInt("lastKnownBerryStock", petBerryStock);
        editor.putInt("lastKnownCarrotStock", petCarrotStock);
        editor.putInt("lastKnownBroccoliStock", petBroccoliStock);
        editor.putInt("lastKnownBananaStock", petBananaStock);
        editor.putInt("lastKnownMelonStock", petMelonStock);
        editor.putInt("lastKnownFishStock", petFishStock);
        editor.putString("activeFoodKind", activeFoodKind);
        editor.putInt("lastKnownVitStock", petVitaminStock);
        editor.putLong("lastHungerDropAtMs", lastHungerDropAtMs);
        editor.apply();
    }

    private void recordBallPlaySyncDelta(int ballDelta) {
        if (ballDelta <= 0) return;
        SharedPreferences prefs = getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE);
        prefs.edit()
            .putInt("pendingBallPlayCount", prefs.getInt("pendingBallPlayCount", 0) + ballDelta)
            .putInt("lastKnownHappiness", petHappiness)
            .apply();
    }

    private void onOverlayPetRubbed(View v) {
        if (v != null) {
            v.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
        }
        petHappiness = Math.min(100, petHappiness + 3);
        SharedPreferences prefs = getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE);
        prefs.edit()
            .putInt("pendingRubCount", prefs.getInt("pendingRubCount", 0) + 1)
            .putInt("lastKnownHappiness", petHappiness)
            .apply();
        updateHudStatsText();
        refreshNeedsBubbleState();
        triggerHudHopFeedback("Purring~ that feels cozy! 💕");
    }

    private void triggerHudHopFeedback(String msg) {
        int dur = msg != null
            ? Math.max(3200, Math.min(13000, 2600 + msg.length() * 48))
            : 3200;
        showNativeBubble(msg, dur, bubbleSpriteHeightDp);
        if (webView != null) {
            webView.evaluateJavascript(
                "(function(){var p=document.getElementById('petWrap');if(p){p.classList.remove('hopping');void p.offsetWidth;p.classList.add('hopping');}})();",
                null
            );
        }
    }

    private void triggerHudEatFeedback(String itemKind, String msg) {
        if (
            "vitamin".equals(itemKind) ||
            "sirloin".equals(itemKind) ||
            "mushroom".equals(itemKind) ||
            "berry".equals(itemKind) ||
            "carrot".equals(itemKind) ||
            "broccoli".equals(itemKind) ||
            "banana".equals(itemKind) ||
            "melon".equals(itemKind) ||
            "fish".equals(itemKind)
        ) {
            activeEatItem = itemKind;
        } else {
            activeEatItem = "meat";
        }
        eatAnimUntilMs = System.currentTimeMillis() + 1950L;
        int dur = msg != null
            ? Math.max(3200, Math.min(13000, 2600 + msg.length() * 48))
            : 3200;
        showNativeBubble(msg, dur, bubbleSpriteHeightDp);
        syncVisualState("eat", facingRight, "eat:" + activeEatItem, null);
    }

    private void onHudMeatClicked() {
        resetHudAutoHide();
        if (isPetFrozen) {
            triggerHudHopFeedback("❄️ Cold Mode (Paused) — unfreeze in app first!");
            return;
        }
        if (isPetSleeping) {
            triggerHudHopFeedback("Zzz... Wake me up in the app before feeding!");
            return;
        }
        long nowMs = System.currentTimeMillis();
        advanceOverlayHungerClock(nowMs);
        String foodKind = normalizeFoodKind(activeFoodKind);
        int stock = getStockForFoodKind(foodKind);
        if (stock <= 0) {
            triggerHudHopFeedback("Out of " + getDisplayNameForFoodKind(foodKind) + "! Buy more in Shop.");
            return;
        }

        String bubbleMsg;
        if ("sirloin".equals(foodKind)) {
            petSirloinStock--;
            petHunger = Math.min(100, petHunger + 50);
            petHappiness = Math.min(100, petHappiness + 20);
            bubbleMsg = "Mmm!! Prime Sirloin!! (+50 Hunger)";
        } else if ("mushroom".equals(foodKind)) {
            petMushroomStock--;
            petHunger = Math.min(100, petHunger + 18);
            petEnergy = Math.min(100, petEnergy + 15);
            bubbleMsg = "Yum! Digi-Mushroom! (+18 Hunger, +15 EN)";
        } else if ("berry".equals(foodKind)) {
            petBerryStock--;
            petHunger = Math.min(100, petHunger + 12);
            petHappiness = Math.min(100, petHappiness + 20);
            bubbleMsg = "Sweet Digi-Berry! (+12 Hunger, +20 Happy)";
        } else if ("carrot".equals(foodKind)) {
            petCarrotStock--;
            petHunger = Math.min(100, petHunger + 14);
            petEnergy = Math.min(100, petEnergy + 8);
            petHappiness = Math.min(100, petHappiness + 12);
            bubbleMsg = "Crunch! Digi-Carrot! (+14 Hunger, +8 EN, +12 Happy)";
        } else if ("broccoli".equals(foodKind)) {
            petBroccoliStock--;
            petHunger = Math.min(100, petHunger + 16);
            petEnergy = Math.min(100, petEnergy + 12);
            petHappiness = Math.min(100, petHappiness + 6);
            bubbleMsg = "Crisp Digi-Broccoli! (+16 Hunger, +12 EN)";
        } else if ("banana".equals(foodKind)) {
            petBananaStock--;
            petHunger = Math.min(100, petHunger + 14);
            petEnergy = Math.min(100, petEnergy + 14);
            petHappiness = Math.min(100, petHappiness + 16);
            bubbleMsg = "Yummy Digi-Banana! (+14 Hunger, +14 EN, +16 Happy)";
        } else if ("melon".equals(foodKind)) {
            petMelonStock--;
            petHunger = Math.min(100, petHunger + 15);
            petEnergy = Math.min(100, petEnergy + 8);
            petHappiness = Math.min(100, petHappiness + 24);
            bubbleMsg = "Juicy Digi-Melon! (+15 Hunger, +24 Happy)";
        } else if ("fish".equals(foodKind)) {
            petFishStock--;
            petHunger = Math.min(100, petHunger + 30);
            petEnergy = Math.min(100, petEnergy + 10);
            petHappiness = Math.min(100, petHappiness + 18);
            bubbleMsg = "Fresh Digi-Fish! (+30 Hunger, +10 EN, +18 Happy)";
        } else {
            petBigMeatStock--;
            petHunger = Math.min(100, petHunger + 25);
            petHappiness = Math.min(100, petHappiness + 10);
            bubbleMsg = "Yum!! Big Meat hits the spot! (+25 Hunger)";
        }

        lastHungerDropAtMs = nowMs;
        recordCareSyncDelta(foodKind, 1, 0, false, false, 0L, 0, nowMs);
        OverlayPlugin.rescheduleHungerAlarmsFromOverlay(this, petHunger, hungerHeartMs, lastHungerDropAtMs);
        updateHudStatsText();
        refreshNeedsBubbleState();
        triggerHudEatFeedback(foodKind, bubbleMsg);
    }

    private void onHudVitClicked() {
        resetHudAutoHide();
        if (isPetFrozen) {
            triggerHudHopFeedback("❄️ Cold Mode (Paused) — unfreeze in app first!");
            return;
        }
        if (isPetSleeping) {
            triggerHudHopFeedback("Zzz... Let me sleep first!");
            return;
        }
        if (petVitaminStock <= 0) {
            triggerHudHopFeedback("Out of Vitamins! Grab some in Shop.");
            return;
        }
        long nowMs = System.currentTimeMillis();
        long cutoff = nowMs - 15L * 60_000L;
        SharedPreferences prefs = getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE);
        List<Long> recentDoses = new ArrayList<>();
        try {
            JSONArray hist = new JSONArray(prefs.getString("lastKnownVitHistoryJson", "[]"));
            for (int i = 0; i < hist.length(); i++) {
                long ts = hist.optLong(i, 0L);
                if (ts >= cutoff && ts <= nowMs + 60_000L) {
                    recentDoses.add(ts);
                }
            }
        } catch (Exception ignored) {}
        recentDoses.add(nowMs);
        JSONArray nextHist = new JSONArray();
        int histStart = Math.max(0, recentDoses.size() - 8);
        for (int i = histStart; i < recentDoses.size(); i++) {
            nextHist.put(recentDoses.get(i));
        }
        prefs.edit().putString("lastKnownVitHistoryJson", nextHist.toString()).apply();

        boolean wasSick = isPetSick;
        boolean overused = recentDoses.size() > 3;
        petVitaminStock--;
        petEnergy = Math.min(100, petEnergy + 5);
        if (overused) {
            isPetSick = true;
            petHappiness = Math.max(0, petHappiness - 25);
        } else {
            isPetSick = false;
        }
        recordCareSyncDelta("meat", 0, 1, overused, !overused && wasSick, nowMs, 0, 0L);
        updateHudStatsText();
        refreshNeedsBubbleState();
        if (overused) {
            triggerHudEatFeedback("vitamin", "Ugh... too many vitamins! My tummy hurts... 🤢");
        } else {
            triggerHudEatFeedback("vitamin", "Vitamin boost! (+5 Energy)");
        }
    }

    private void onHudPraiseClicked() {
        resetHudAutoHide();
        if (isPetFrozen) {
            triggerHudHopFeedback("❄️ Cold Mode (Paused) — staying fresh!");
            return;
        }
        if (isPetSleeping) {
            triggerHudHopFeedback("Zzz... *happy sleep noises* ♥");
            return;
        }
        petHappiness = Math.min(100, petHappiness + 15);
        recordCareSyncDelta("meat", 0, 0, false, false, 0L, 1, 0L);
        updateHudStatsText();
        refreshNeedsBubbleState();
        String caller = (currentPlayerName != null && !currentPlayerName.trim().isEmpty())
            ? currentPlayerName.trim()
            : "Tamer";
        triggerHudHopFeedback("Yay! Thanks for praising me, " + caller + "! ♥");
    }

    private void onHudBallClicked() {
        if (ballActive) {
            stopFloatBall(true);
            setHudVisible(false);
            triggerHudHopFeedback("Put away the Digi-Ball! ⚽");
            return;
        }
        if (isPetFrozen) {
            resetHudAutoHide();
            triggerHudHopFeedback("❄️ Cold Mode (Paused) — unfreeze in app first!");
            return;
        }
        if (isPetSleeping) {
            resetHudAutoHide();
            triggerHudHopFeedback("Zzz... Play ball after waking up!");
            return;
        }
        setHudVisible(false);
        tossFloatBall();
    }

    private int getTotalRecoveryDiskStock() {
        return Math.max(0, petRecoverySmallStock)
            + Math.max(0, petRecoveryMediumStock)
            + Math.max(0, petRecoveryLargeStock)
            + Math.max(0, petRecoveryMaxStock);
    }

    private void onHudEmergencyMedClicked() {
        resetHudAutoHide();
        if (!isPetUnconscious) {
            setHudVisible(false);
            return;
        }
        String usedKey = null;
        String usedName = "";
        int healAmt = 0;
        int safeMax = Math.max(40, invPlayerMaxHp);
        boolean curesSick = false;
        if (petRecoverySmallStock > 0) {
            petRecoverySmallStock--;
            usedKey = "pendingRecoverySmallUsed";
            usedName = "HP Floppy S";
            healAmt = Math.max(15, Math.round(safeMax * 0.12f));
        } else if (petRecoveryMediumStock > 0) {
            petRecoveryMediumStock--;
            usedKey = "pendingRecoveryMediumUsed";
            usedName = "Recovery Disk";
            healAmt = Math.max(35, Math.round(safeMax * 0.25f));
        } else if (petRecoveryLargeStock > 0) {
            petRecoveryLargeStock--;
            usedKey = "pendingRecoveryLargeUsed";
            usedName = "Hyper Disk";
            healAmt = Math.max(75, Math.round(safeMax * 0.45f));
        } else if (petRecoveryMaxStock > 0) {
            petRecoveryMaxStock--;
            usedKey = "pendingRecoveryMaxUsed";
            usedName = "Omega Omni-Disk";
            healAmt = Math.max(140, Math.round(safeMax * 0.70f));
            curesSick = true;
        }
        if (usedKey == null) {
            showNativeBubble("No Recovery Disks! Tap OPEN APP to heal me.", 3600, bubbleSpriteHeightDp);
            return;
        }
        invPlayerHp = Math.min(safeMax, Math.max(1, invPlayerHp + healAmt));
        isPetUnconscious = false;
        isPetInjured = invPlayerHp <= Math.round(safeMax * 0.45f);
        if (curesSick) {
            isPetSick = false;
        }
        lastHpRegenAtMs = System.currentTimeMillis();
        SharedPreferences prefs = getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE);
        SharedPreferences.Editor ed = prefs.edit()
            .putInt(usedKey, prefs.getInt(usedKey, 0) + 1)
            .putInt("lastKnownRecoverySmallStock", petRecoverySmallStock)
            .putInt("lastKnownRecoveryMediumStock", petRecoveryMediumStock)
            .putInt("lastKnownRecoveryLargeStock", petRecoveryLargeStock)
            .putInt("lastKnownRecoveryMaxStock", petRecoveryMaxStock)
            .putInt("savedInvPlayerHp", invPlayerHp)
            .putLong("lastHpRegenAtMs", lastHpRegenAtMs)
            .putBoolean("savedIsUnconscious", false)
            .putBoolean("lastKnownIsInjured", isPetInjured);
        if (curesSick) {
            ed.putBoolean("lastKnownIsSick", false);
        }
        ed.apply();

        setHudVisible(false);
        updateHudStatsText();
        refreshNeedsBubbleState();
        triggerHudHopFeedback("Revived with " + usedName + "! (" + invPlayerHp + "/" + safeMax + " HP) ♥");
    }

    private void onHudOpenAppClicked() {
        setHudVisible(false);
        openMainApp();
    }

    private void tossFloatBall() {
        if (windowManager == null) return;
        stopFloatBall(false);
        refreshScreenMetrics();

        if (offScreenPhase == OffScreenPhase.HIDDEN) {
            setOverlayHidden(false);
        }
        offScreenPhase = OffScreenPhase.NONE;

        float ps = getPropScaleFactor();
        ballBoxSizePx = scaledDpToPx(44f, ps);
        int minBallX = dpToPx(8);
        int maxBallX = Math.max(minBallX + 20, screenW - ballBoxSizePx - dpToPx(8));
        int minBallY = Math.max(dpToPx(24), dpToPx(58) - topSystemOffsetPx);
        int maxBallY = Math.max(minBallY + 40, screenH - ballBoxSizePx - dpToPx(24) - topSystemOffsetPx);

        boolean tossRight = posX < (screenW * 0.5f);
        int startOff = scaledDpToPx(8f, ps);
        float rawStartX = posX + (tossRight ? viewW - startOff : -ballBoxSizePx + startOff);
        float rawStartY = posY + viewH * 0.35f;

        ballX = Math.max(minBallX, Math.min(maxBallX, rawStartX));
        ballY = Math.max(minBallY, Math.min(maxBallY, rawStartY));
        ballVx = tossRight ? dpToPx(5) : -dpToPx(5);
        ballVy = -dpToPx(7);
        ballRotation = 0f;
        ballDragging = false;
        ballLastKickAtMs = 0L;
        ballLastActiveAtMs = System.currentTimeMillis();

        ballContainer = new FrameLayout(this);
        ballContainer.setBackgroundColor(Color.TRANSPARENT);
        ballView = new PixelToyBallView(this);
        ballView.setContentDescription("Grab & flick Digi-Ball");
        ballContainer.addView(ballView, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));

        ballContainer.setOnTouchListener(new View.OnTouchListener() {
            private float lastRawX;
            private float lastRawY;
            private long lastMoveMs;
            private float totalDragDist;
            private float vxSample;
            private float vySample;

            @Override
            public boolean onTouch(View v, MotionEvent event) {
                long now = System.currentTimeMillis();
                switch (event.getAction()) {
                    case MotionEvent.ACTION_DOWN:
                        ballDragging = true;
                        ballVx = 0f;
                        ballVy = 0f;
                        ballLastActiveAtMs = now;
                        lastRawX = event.getRawX();
                        lastRawY = event.getRawY();
                        lastMoveMs = now;
                        totalDragDist = 0f;
                        vxSample = 0f;
                        vySample = 0f;
                        v.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
                        return true;

                    case MotionEvent.ACTION_MOVE: {
                        if (!ballDragging) return false;
                        float rx = event.getRawX();
                        float ry = event.getRawY();
                        float dx = rx - lastRawX;
                        float dy = ry - lastRawY;
                        long dt = Math.max(8L, now - lastMoveMs);

                        float instVx = (dx / dt) * FRAME_MS;
                        float instVy = (dy / dt) * FRAME_MS;
                        vxSample = vxSample * 0.45f + instVx * 0.55f;
                        vySample = vySample * 0.45f + instVy * 0.55f;

                        totalDragDist += (float) Math.hypot(dx, dy);
                        lastRawX = rx;
                        lastRawY = ry;
                        lastMoveMs = now;
                        ballLastActiveAtMs = now;

                        int bMinX = dpToPx(6);
                        int bMaxX = Math.max(bMinX + 20, screenW - ballBoxSizePx - dpToPx(6));
                        int bMinY = Math.max(dpToPx(24), dpToPx(58) - topSystemOffsetPx);
                        int bMaxY = Math.max(bMinY + 40, screenH - ballBoxSizePx - dpToPx(24) - topSystemOffsetPx);
                        ballX = Math.max(bMinX, Math.min(bMaxX, ballX + dx));
                        ballY = Math.max(bMinY, Math.min(bMaxY, ballY + dy));
                        ballRotation = (ballRotation + dx * 2.2f) % 360f;
                        if (ballView != null) {
                            ballView.setBallRotation(ballRotation);
                        }
                        if (ballParams != null && windowManager != null && ballContainer != null) {
                            ballParams.x = Math.round(ballX);
                            ballParams.y = Math.round(ballY);
                            try {
                                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.KITKAT || ballContainer.isAttachedToWindow()) {
                                    windowManager.updateViewLayout(ballContainer, ballParams);
                                }
                            } catch (Exception ignored) {}
                        }
                        return true;
                    }

                    case MotionEvent.ACTION_UP:
                    case MotionEvent.ACTION_CANCEL:
                        ballDragging = false;
                        ballLastActiveAtMs = now;
                        if (totalDragDist < dpToPx(8)) {
                            ballVx = (random.nextBoolean() ? 1f : -1f) * dpToPx(5);
                            ballVy = -dpToPx(9);
                        } else {
                            float maxVx = dpToPx(24);
                            float maxVy = dpToPx(26);
                            ballVx = Math.max(-maxVx, Math.min(maxVx, vxSample));
                            ballVy = Math.max(-maxVy, Math.min(maxVy, vySample));
                        }
                        return true;
                }
                return false;
            }
        });

        ballParams = new WindowManager.LayoutParams(
            ballBoxSizePx,
            ballBoxSizePx,
            getOverlayWindowLayoutType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE |
            WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL |
            WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        );
        ballParams.gravity = Gravity.TOP | Gravity.START;
        ballParams.x = Math.round(ballX);
        ballParams.y = Math.round(ballY);

        try {
            windowManager.addView(ballContainer, ballParams);
            ballActive = true;
            updateHudStatsText();
            triggerHudHopFeedback("Grab & flick the ball! ⚽");
        } catch (Exception ignored) {
            ballContainer = null;
            ballView = null;
            ballParams = null;
            ballActive = false;
        }
    }

    private void stopFloatBall(boolean snapPetBack) {
        boolean wasActive = ballActive || ballContainer != null;
        ballActive = false;
        ballDragging = false;
        if (ballContainer != null && windowManager != null) {
            try {
                windowManager.removeView(ballContainer);
            } catch (Exception ignored) {}
        }
        ballContainer = null;
        ballView = null;
        ballParams = null;
        if (wasActive && snapPetBack && !isFlyingPet && !isDepartingForBattle && floatingView != null && params != null) {
            snapGroundedToNearestRow();
            petState = PetState.IDLE;
            stateUntilMs = System.currentTimeMillis() + 1400L;
            syncVisualState(isPetSleeping ? "sleep" : "idle", facingRight, carriedItem, null);
        }
        if (wasActive) {
            updateHudStatsText();
        }
    }

    private boolean stepFloatBall(long nowMs, boolean canChase) {
        if (!ballActive || ballContainer == null || ballParams == null || windowManager == null) {
            return false;
        }
        if (!ballDragging && nowMs - ballLastActiveAtMs > 26000L) {
            stopFloatBall(true);
            return false;
        }

        float density = getResources().getDisplayMetrics().density;
        int minBallX = dpToPx(6);
        int maxBallX = Math.max(minBallX + 20, screenW - ballBoxSizePx - dpToPx(6));
        int minBallY = Math.max(dpToPx(24), dpToPx(58) - topSystemOffsetPx);
        int maxBallY = Math.max(minBallY + 40, screenH - ballBoxSizePx - dpToPx(24) - topSystemOffsetPx);

        if (!ballDragging) {
            ballVy += 0.65f * density;
            ballX += ballVx;
            ballY += ballVy;

            if (ballX < minBallX) {
                ballX = minBallX;
                ballVx = Math.abs(ballVx) * 0.84f;
            } else if (ballX > maxBallX) {
                ballX = maxBallX;
                ballVx = -Math.abs(ballVx) * 0.84f;
            }

            if (ballY <= minBallY) {
                ballY = minBallY;
                ballVy = Math.abs(ballVy) * 0.72f;
            } else if (ballY >= maxBallY) {
                ballY = maxBallY;
                if (Math.abs(ballVy) > 2.2f * density) {
                    ballVy = -Math.abs(ballVy) * 0.72f;
                } else {
                    ballVy = 0f;
                }
                ballVx *= 0.95f;
                if (Math.abs(ballVx) < 0.08f * density) {
                    ballVx = 0f;
                }
            }
            ballRotation = (ballRotation + ballVx * 4.5f) % 360f;
        }

        boolean chasedBall = false;
        if (canChase) {
            float petCx = posX + viewW * 0.5f;
            float petCy = posY + viewH * 0.58f;
            float ballCx = ballX + ballBoxSizePx * 0.5f;
            float ballCy = ballY + ballBoxSizePx * 0.5f;
            float dx = ballCx - petCx;
            float dy = ballCy - petCy;
            float dist = (float) Math.hypot(dx, dy);

            int kickRadius = Math.max(dpToPx(24), scaledDpToPx(44f, getPropScaleFactor()));
            if (!ballDragging && dist < kickRadius && nowMs - ballLastKickAtMs >= 850L) {
                float kickDir = petCx < dpToPx(64)
                    ? 1f
                    : (petCx > screenW - dpToPx(64) ? -1f : (dx >= 0f ? 1f : -1f));
                ballVx = kickDir * (dpToPx(7) + random.nextFloat() * dpToPx(4));
                ballVy = -(dpToPx(8) + random.nextFloat() * dpToPx(4));
                ballLastKickAtMs = nowMs;
                ballLastActiveAtMs = nowMs;
                facingRight = kickDir > 0f;
                chasedBall = true;
                syncVisualState("idle", facingRight, carriedItem, null);
                if (floatingView != null) {
                    floatingView.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
                }
                if (webView != null) {
                    webView.evaluateJavascript(
                        "(function(){var p=document.getElementById('petWrap');if(p){p.classList.remove('hopping');void p.offsetWidth;p.classList.add('hopping');}})();",
                        null
                    );
                }
                if (nowMs - ballLastRewardAtMs >= 3800L) {
                    ballLastRewardAtMs = nowMs;
                    petHappiness = Math.min(100, petHappiness + 5);
                    recordBallPlaySyncDelta(1);
                    updateHudStatsText();
                    refreshNeedsBubbleState();
                    showNativeBubble("Kicked it! Flick it back! ⚽", 2400, bubbleSpriteHeightDp);
                }
            } else if (dist > dpToPx(28)) {
                float chaseSpeed = dpToPx(ballDragging ? 3 : 4);
                float stepX = dx > 0f ? Math.min(chaseSpeed, dx) : Math.max(-chaseSpeed, dx);
                float stepY = dy > 0f ? Math.min(chaseSpeed * 0.85f, dy) : Math.max(-chaseSpeed * 0.85f, dy);
                int minPetX = dpToPx(6);
                int maxPetX = Math.max(minPetX + 20, screenW - viewW - dpToPx(6));
                int minPetY = Math.max(dpToPx(12), dpToPx(48) - topSystemOffsetPx);
                int maxPetY = Math.max(minPetY + 40, screenH - viewH - dpToPx(16) - topSystemOffsetPx);
                posX = Math.max(minPetX, Math.min(maxPetX, posX + stepX));
                posY = Math.max(minPetY, Math.min(maxPetY, posY + stepY));
                facingRight = dx >= 0f;
                applyWindowPosition();
                syncVisualState("walk", facingRight, carriedItem, null);
                chasedBall = true;
            } else if (ballDragging) {
                facingRight = dx >= 0f;
                syncVisualState("idle", facingRight, carriedItem, null);
                chasedBall = true;
            }
        }

        if (ballView != null) {
            ballView.setBallRotation(ballRotation);
        }
        ballParams.x = Math.round(ballX);
        ballParams.y = Math.round(ballY);
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.KITKAT || ballContainer.isAttachedToWindow()) {
                windowManager.updateViewLayout(ballContainer, ballParams);
            }
        } catch (Exception ignored) {}

        return chasedBall;
    }

    private void onHudChatClicked() {
        setHudVisible(false);
        setChatBarVisible(true);
    }

    private void setupChatBarOverlay(int layoutType) {
        if (windowManager == null || chatContainer != null) return;

        chatContainer = new LinearLayout(this);
        chatContainer.setOrientation(LinearLayout.HORIZONTAL);
        chatContainer.setGravity(Gravity.CENTER_VERTICAL);
        chatContainer.setVisibility(View.GONE);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xF20F172A);
        bg.setCornerRadius(dpToPx(16));
        bg.setStroke(dpToPx(2), 0xFF38BDF8);
        chatContainer.setBackground(bg);
        chatContainer.setPadding(dpToPx(10), dpToPx(6), dpToPx(8), dpToPx(6));
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            chatContainer.setElevation(dpToPx(10));
        }

        chatEditText = new EditText(this);
        chatEditText.setHint("Talk to " + currentSpeciesName + "...");
        chatEditText.setHintTextColor(0xFF94A3B8);
        chatEditText.setTextColor(0xFFFFFFFF);
        chatEditText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f);
        chatEditText.setSingleLine(true);
        chatEditText.setImeOptions(EditorInfo.IME_ACTION_SEND);
        chatEditText.setBackgroundColor(Color.TRANSPARENT);
        chatEditText.setPadding(dpToPx(4), dpToPx(6), dpToPx(6), dpToPx(6));
        LinearLayout.LayoutParams editLp = new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f);
        chatContainer.addView(chatEditText, editLp);

        chatEditText.setOnEditorActionListener(new TextView.OnEditorActionListener() {
            @Override
            public boolean onEditorAction(TextView v, int actionId, KeyEvent event) {
                if (actionId == EditorInfo.IME_ACTION_SEND ||
                    (event != null && event.getKeyCode() == KeyEvent.KEYCODE_ENTER && event.getAction() == KeyEvent.ACTION_DOWN)) {
                    submitNativeChat();
                    return true;
                }
                return false;
            }
        });

        TextView sendBtn = new TextView(this);
        sendBtn.setText("SEND");
        sendBtn.setTextColor(0xFF0F172A);
        sendBtn.setTypeface(Typeface.create(Typeface.MONOSPACE, Typeface.BOLD));
        sendBtn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10.5f);
        sendBtn.setGravity(Gravity.CENTER);
        GradientDrawable sendBg = new GradientDrawable();
        sendBg.setColor(0xFF38BDF8);
        sendBg.setCornerRadius(dpToPx(10));
        sendBtn.setBackground(sendBg);
        sendBtn.setPadding(dpToPx(10), dpToPx(6), dpToPx(10), dpToPx(6));
        LinearLayout.LayoutParams sendLp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        sendLp.leftMargin = dpToPx(6);
        chatContainer.addView(sendBtn, sendLp);
        sendBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                submitNativeChat();
            }
        });

        TextView closeBtn = new TextView(this);
        closeBtn.setText("✕");
        closeBtn.setTextColor(0xFF94A3B8);
        closeBtn.setTypeface(Typeface.DEFAULT_BOLD);
        closeBtn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f);
        closeBtn.setGravity(Gravity.CENTER);
        closeBtn.setPadding(dpToPx(8), dpToPx(4), dpToPx(4), dpToPx(4));
        LinearLayout.LayoutParams closeLp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        closeLp.leftMargin = dpToPx(2);
        chatContainer.addView(closeBtn, closeLp);
        closeBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                setChatBarVisible(false);
            }
        });

        chatParams = new WindowManager.LayoutParams(
            Math.min(dpToPx(340), Math.max(dpToPx(240), screenW - dpToPx(28))),
            WindowManager.LayoutParams.WRAP_CONTENT,
            layoutType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE |
            WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
            PixelFormat.TRANSLUCENT
        );
        chatParams.softInputMode = WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE;
        chatParams.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL;
        chatParams.x = 0;
        chatParams.y = dpToPx(26);

        try {
            windowManager.addView(chatContainer, chatParams);
        } catch (Exception ignored) {
            chatContainer = null;
        }
    }

    private void setChatBarVisible(boolean visible) {
        if (chatContainer == null || chatParams == null || windowManager == null) return;
        chatVisible = visible;
        try {
            if (visible) {
                if (chatEditText != null) {
                    chatEditText.setHint("Talk to " + currentSpeciesName + "...");
                    chatEditText.setText("");
                }
                chatParams.width = Math.min(dpToPx(340), Math.max(dpToPx(240), screenW - dpToPx(28)));
                chatParams.flags &= ~WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE;
                chatContainer.setVisibility(View.VISIBLE);
                windowManager.updateViewLayout(chatContainer, chatParams);
                if (chatEditText != null) {
                    chatEditText.requestFocus();
                    chatEditText.postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            if (chatEditText != null && chatVisible) {
                                InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
                                if (imm != null) {
                                    imm.showSoftInput(chatEditText, InputMethodManager.SHOW_IMPLICIT);
                                }
                            }
                        }
                    }, 80L);
                }
            } else {
                chatParams.flags |= WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE;
                if (chatEditText != null) {
                    InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
                    if (imm != null) {
                        imm.hideSoftInputFromWindow(chatEditText.getWindowToken(), 0);
                    }
                    chatEditText.clearFocus();
                }
                chatContainer.setVisibility(View.GONE);
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.KITKAT || chatContainer.isAttachedToWindow()) {
                    windowManager.updateViewLayout(chatContainer, chatParams);
                }
            }
        } catch (Exception ignored) {
            // Safe guard
        }
    }

    private void onNativePetTapped() {
        if (invasionActive && !invasionResolved) {
            triggerNativeInvasionAssist();
            return;
        }
        if (isPetUnconscious) {
            String msg = getTotalRecoveryDiskStock() > 0
                ? "💫 Unconscious... Open app or double-tap for an emergency Med!"
                : "💫 Unconscious... No Recovery Disks! Open app to check on me.";
            showNativeBubble(msg, 3800, bubbleSpriteHeightDp);
            return;
        }
        String speech = pickContextualTapSpeech();
        if (isPetSleeping) {
            showNativeBubble(speech, 2800, bubbleSpriteHeightDp);
            return;
        }
        triggerHudHopFeedback(speech);
        speakOverlayMessage(speech);
    }

    private String pickContextualTapSpeech() {
        String caller = (currentPlayerName != null && !currentPlayerName.trim().isEmpty())
            ? currentPlayerName.trim()
            : "Tamer";
        if (isPetFrozen) {
            return "❄️ Cold Mode (Paused) — staying fresh for " + caller + "!";
        }
        if (isPetSleeping) {
            return "Zzz... dreaming peacefully with " + caller + "... 💤";
        }
        if (isPetSick) {
            return "Ugh... feeling sick, " + caller + "! Please give me a Vitamin! 💊";
        }
        if (isPetInjured) {
            return "Ouch! My battle HP is low, " + caller + "... need healing! 🩹";
        }
        if (petPoopCount > 0) {
            return "Whoa, " + caller + "! Tap the poop on screen to flush it! 💩";
        }
        if (petHunger <= 25) {
            return "Tummy's growling so loud, " + caller + "! Got any Big Meat? 🍖";
        }
        if (petEnergy <= 25) {
            return "*panting* Low on energy, " + caller + "... need rest soon! 💧";
        }
        if (isCanEvolve) {
            return "✨ I'm glowing! Ready to Digivolve in the Digivice, " + caller + "!";
        }
        try {
            JSONArray arr = new JSONArray(currentQuotesJson);
            if (arr.length() > 0) {
                return arr.optString(random.nextInt(arr.length()), "Exploring your home screen with you, " + caller + "!");
            }
        } catch (Exception ignored) {
            // Fallback below
        }
        return "Hey " + caller + "! Exploring your home screen with you!";
    }

    private void submitNativeChat() {
        if (chatEditText == null) return;
        String input = chatEditText.getText() != null ? chatEditText.getText().toString().trim() : "";
        setChatBarVisible(false);
        if (input.isEmpty()) return;

        if (isPetFrozen) {
            triggerHudHopFeedback("❄️ Cold Mode (Paused) — unfreeze me in the Digivice to chat!");
            return;
        }

        recordPendingUserChatAndFacts(input);
        final long reqId = ++activeChatRequestId;
        showNativeBubble("💭 " + currentSpeciesName + " is thinking...", 15000, bubbleSpriteHeightDp);

        final String requestPayloadJson = buildTalkRequestBodyJson(input);
        final List<String> candidates = resolveNativeTalkEndpoints();
        final String speciesKeyForHistory = (currentSpeciesId != null && !currentSpeciesId.isEmpty())
            ? currentSpeciesId
            : currentSpeciesName;

        new Thread(new Runnable() {
            @Override
            public void run() {
                String aiReply = null;
                for (String urlStr : candidates) {
                    String candidateReply = postTalkRequest(urlStr, requestPayloadJson);
                    if (candidateReply != null && !candidateReply.trim().isEmpty()) {
                        aiReply = candidateReply.trim();
                        break;
                    }
                }

                final boolean isAiSuccess = aiReply != null;
                final String finalReply = isAiSuccess ? aiReply : buildRichOfflineChatReply(input);
                if (isAiSuccess) {
                    appendNativeChatHistory(speciesKeyForHistory, input, finalReply);
                }

                physicsHandler.post(new Runnable() {
                    @Override
                    public void run() {
                        if (!isRunning || reqId != activeChatRequestId) {
                            return;
                        }
                        if (isAiSuccess && !isPetSleeping) {
                            triggerHudHopFeedback(finalReply);
                        } else {
                            int dur = Math.max(3600, Math.min(13000, 2800 + finalReply.length() * 52));
                            showNativeBubble(finalReply, dur, bubbleSpriteHeightDp);
                        }
                        if (!isPetSleeping) {
                            speakOverlayMessage(finalReply);
                        }
                    }
                });
            }
        }).start();
    }

    private void recordPendingUserChatAndFacts(String userText) {
        try {
            SharedPreferences prefs = getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE);
            String existingPending = prefs.getString("pendingUserChatJson", "[]");
            JSONArray pendingArr = new JSONArray(existingPending != null && !existingPending.isEmpty() ? existingPending : "[]");
            pendingArr.put(userText);
            while (pendingArr.length() > 16) {
                pendingArr.remove(0);
            }

            // Update local tamerProfile JSON immediately so multi-turn floating chat remembers new facts right away
            if (!userText.endsWith("?")) {
                JSONObject profObj = (currentTamerProfileJson != null && !currentTamerProfileJson.isEmpty())
                    ? new JSONObject(currentTamerProfileJson)
                    : new JSONObject();
                boolean changed = false;

                Matcher foodM = Pattern.compile("(?:my favorite food is|favorite snack is|i love eating|i really love|craving)\\s+([a-zA-Z0-9\\s'-]{2,28})", Pattern.CASE_INSENSITIVE).matcher(userText);
                if (foodM.find()) {
                    String val = foodM.group(1).replaceAll("[.!,]+$", "").trim();
                    if (val.length() >= 2) {
                        profObj.put("favoriteFood", val);
                        changed = true;
                    }
                }
                Matcher colorM = Pattern.compile("(?:my favorite color is|i love the color)\\s+([a-zA-Z\\s-]{2,20})", Pattern.CASE_INSENSITIVE).matcher(userText);
                if (colorM.find()) {
                    String val = colorM.group(1).replaceAll("[.!,]+$", "").trim();
                    if (!val.isEmpty()) {
                        profObj.put("favoriteColor", val);
                        changed = true;
                    }
                }
                Matcher hobbyM = Pattern.compile("(?:i like to|i love to|my hobby is|my hobbies are|i enjoy)\\s+([a-zA-Z0-9\\s,'-]{3,36})", Pattern.CASE_INSENSITIVE).matcher(userText);
                if (hobbyM.find()) {
                    String val = hobbyM.group(1).replaceAll("[.!]+$", "").trim();
                    if (!val.isEmpty()) {
                        JSONArray hobbies = profObj.optJSONArray("hobbies");
                        if (hobbies == null) hobbies = new JSONArray();
                        boolean dup = false;
                        for (int i = 0; i < hobbies.length(); i++) {
                            if (val.equalsIgnoreCase(hobbies.optString(i))) {
                                dup = true;
                                break;
                            }
                        }
                        if (!dup) {
                            JSONArray updatedHobbies = new JSONArray();
                            updatedHobbies.put(val);
                            for (int i = 0; i < Math.min(3, hobbies.length()); i++) {
                                updatedHobbies.put(hobbies.optString(i));
                            }
                            profObj.put("hobbies", updatedHobbies);
                            changed = true;
                        }
                    }
                }
                Matcher moodM = Pattern.compile("(?:today i feel|i'm feeling|i feel|my day (?:is|was))\\s+([a-zA-Z0-9\\s'-]{3,28})", Pattern.CASE_INSENSITIVE).matcher(userText);
                if (moodM.find()) {
                    String val = moodM.group(1).replaceAll("[.!,]+$", "").trim();
                    if (!val.isEmpty()) {
                        profObj.put("moodNote", val);
                        changed = true;
                    }
                }
                if (changed) {
                    currentTamerProfileJson = profObj.toString();
                }
            }

            prefs.edit()
                .putString("pendingUserChatJson", pendingArr.toString())
                .putString("savedTamerProfileJson", currentTamerProfileJson != null ? currentTamerProfileJson : "")
                .apply();
        } catch (Exception ignored) {
            // Safe guard
        }
    }

    private List<String> resolveNativeTalkEndpoints() {
        List<String> list = new ArrayList<>();
        if (talkEndpointsJson != null && !talkEndpointsJson.isEmpty()) {
            try {
                JSONArray arr = new JSONArray(talkEndpointsJson);
                for (int i = 0; i < arr.length(); i++) {
                    String u = arr.optString(i, "").trim();
                    if ((u.startsWith("https://") || u.startsWith("http://")) && !u.contains("localhost") && !u.contains("127.0.0.1") && !list.contains(u)) {
                        list.add(u);
                    }
                }
            } catch (Exception ignored) {}
        }
        String[] fallbacks = new String[] { DEFAULT_CLOUD_RUN_TALK_URL, DEFAULT_SHARED_TALK_URL, DEFAULT_DEV_TALK_URL };
        for (String fb : fallbacks) {
            if (!list.contains(fb)) {
                list.add(fb);
            }
        }
        return list;
    }

    private String buildTalkRequestBodyJson(String userInput) {
        try {
            JSONObject body = new JSONObject();
            body.put("speciesName", currentSpeciesName);
            body.put("speciesId", currentSpeciesId);
            body.put("stage", petStage);
            body.put("attribute", currentAttribute);
            body.put("type", currentSpeciesType);
            body.put("description", currentDescription);
            body.put("signatureMove", currentSignatureMove);
            body.put("crestName", currentCrestName);
            body.put("tamerName", currentTamerName);

            String cleanPlayer = currentPlayerName != null ? currentPlayerName.trim() : "";
            if (!cleanPlayer.isEmpty()) {
                body.put("playerName", cleanPlayer);
            }
            if (currentTamerProfileJson != null && !currentTamerProfileJson.isEmpty()) {
                try {
                    body.put("tamerProfile", new JSONObject(currentTamerProfileJson));
                } catch (Exception ignored) {}
            }

            body.put("hunger", petHunger);
            body.put("happiness", petHappiness);
            body.put("energy", petEnergy);
            body.put("strength", petStrength);
            body.put("weight", petWeight);
            body.put("isSick", isPetSick);
            body.put("poopCount", petPoopCount);
            body.put("battlesWon", petBattlesWon);
            body.put("battlesTotal", petBattlesTotal);
            body.put("careMistakes", petCareMistakes);

            StringBuilder ctxNotes = new StringBuilder();
            ctxNotes.append("Currently roaming as a floating companion on the user's Android screen.");
            if (isPetSleeping) ctxNotes.append(" Currently asleep and dreaming gently.");
            if (isPetInjured) ctxNotes.append(" Injured with low battle HP.");
            if (isPetSleepy && !isPetSleeping) ctxNotes.append(" Feeling sleepy (bedtime).");
            if (isCanEvolve) ctxNotes.append(" Glowing and ready to Digivolve!");
            body.put("actionContext", ctxNotes.toString());
            body.put("voiceMode", true);
            JSONObject voicePersona = new JSONObject();
            if (voicePresetTag != null && !voicePresetTag.isEmpty()) {
                voicePersona.put("presetTag", voicePresetTag);
            }
            if (neuralVoiceStyle != null && !neuralVoiceStyle.isEmpty()) {
                voicePersona.put("tone", neuralVoiceStyle);
            }
            body.put("voicePersona", voicePersona);

            body.put("userMessage", userInput);

            JSONArray historyArr = new JSONArray();
            if (!cleanPlayer.isEmpty()) {
                JSONObject h1 = new JSONObject();
                h1.put("role", "user");
                h1.put("text", "My name is " + cleanPlayer + ". Remember to address me directly by " + cleanPlayer + ".");
                historyArr.put(h1);

                JSONObject h2 = new JSONObject();
                h2.put("role", "model");
                h2.put("text", "Got it, " + cleanPlayer + "! I will always call you " + cleanPlayer + ".");
                historyArr.put(h2);
            }

            String speciesKey = (currentSpeciesId != null && !currentSpeciesId.isEmpty()) ? currentSpeciesId : currentSpeciesName;
            SharedPreferences prefs = getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE);
            String rawHist = prefs.getString("overlayChatHistory_" + speciesKey, "[]");
            try {
                JSONArray savedHist = new JSONArray(rawHist != null && !rawHist.isEmpty() ? rawHist : "[]");
                int startIdx = Math.max(0, savedHist.length() - 8);
                for (int i = startIdx; i < savedHist.length(); i++) {
                    JSONObject turn = savedHist.optJSONObject(i);
                    if (turn != null && !turn.optString("text", "").isEmpty()) {
                        historyArr.put(turn);
                    }
                }
            } catch (Exception ignored) {}

            body.put("history", historyArr);
            return body.toString();
        } catch (Exception e) {
            return "{\"speciesName\":\"" + currentSpeciesName + "\",\"userMessage\":" + JSONObject.quote(userInput) + "}";
        }
    }

    private void appendNativeChatHistory(String speciesKey, String userText, String modelReply) {
        try {
            SharedPreferences prefs = getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE);
            String rawHist = prefs.getString("overlayChatHistory_" + speciesKey, "[]");
            JSONArray arr = new JSONArray(rawHist != null && !rawHist.isEmpty() ? rawHist : "[]");

            JSONObject uTurn = new JSONObject();
            uTurn.put("role", "user");
            uTurn.put("text", userText);
            arr.put(uTurn);

            JSONObject mTurn = new JSONObject();
            mTurn.put("role", "model");
            mTurn.put("text", modelReply);
            arr.put(mTurn);

            while (arr.length() > 16) {
                arr.remove(0);
            }
            prefs.edit().putString("overlayChatHistory_" + speciesKey, arr.toString()).apply();
        } catch (Exception ignored) {}
    }

    private String postTalkRequest(String targetUrl, String bodyJson) {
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
                conn.setConnectTimeout(10000);
                conn.setReadTimeout(24000);
                conn.setDoOutput(true);
                byte[] outBytes = (bodyJson != null ? bodyJson : "{}").getBytes("UTF-8");
                conn.setFixedLengthStreamingMode(outBytes.length);
                try (OutputStream os = conn.getOutputStream()) {
                    os.write(outBytes);
                    os.flush();
                }

                code = conn.getResponseCode();
                if (code >= 300 && code < 400) {
                    String location = conn.getHeaderField("Location");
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
                    return null;
                }
                break;
            }

            if (conn == null || code < 200 || code >= 300) {
                return null;
            }

            String contentType = conn.getContentType();
            if (contentType != null && contentType.toLowerCase().contains("text/html")) {
                return null;
            }

            InputStream stream = conn.getInputStream();
            if (stream == null) return null;
            StringBuilder sb = new StringBuilder();
            BufferedReader reader = new BufferedReader(new InputStreamReader(stream, "UTF-8"));
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line);
            }
            reader.close();

            String raw = sb.toString().trim();
            if (raw.isEmpty() || raw.startsWith("<")) return null;
            JSONObject obj = new JSONObject(raw);
            String text = obj.optString("text", "").trim();
            return text.isEmpty() ? null : text;
        } catch (Exception ignored) {
            return null;
        } finally {
            if (conn != null) {
                try {
                    conn.disconnect();
                } catch (Exception ignored) {}
            }
        }
    }

    private String buildRichOfflineChatReply(String userText) {
        String caller = (currentPlayerName != null && !currentPlayerName.trim().isEmpty())
            ? currentPlayerName.trim()
            : "Tamer";
        if (isPetSleeping) {
            return "Zzz... heard you in my dream, " + caller + "... 💤";
        }
        String lower = userText.toLowerCase();
        if (lower.contains("meat") || lower.contains("food") || lower.contains("hungry") || lower.contains("eat")) {
            if (petHunger < 45) return "My tummy is roaring, " + caller + "! Some Big Meat would be amazing! 🍖";
            return "Always ready for a Digi-snack with you, " + caller + "! 😋";
        }
        if (lower.contains("attack") || lower.contains("move") || lower.contains("battle") || lower.contains("fight")) {
            if (currentSignatureMove != null && !currentSignatureMove.isEmpty()) {
                return "My " + currentSignatureMove + " is charged up, " + caller + "! Triple-tap me for battle! ⚔️";
            }
            return "Ready to battle anytime, " + caller + "! Triple-tap me to enter the Colosseum! ⚔️";
        }
        if (lower.contains("how are") || lower.contains("feeling") || lower.contains("status")) {
            if (isPetSick) return "Feeling pretty dizzy, " + caller + "... could really use a Vitamin! 💊";
            if (isPetInjured) return "A bit banged up from battle, " + caller + " — need some healing! 🩹";
            if (petPoopCount > 0) return "Need a toilet flush back in the Digivice, " + caller + "! 💩";
            if (petHunger < 40) return "Getting hungry out here on screen, " + caller + "! 🍖";
            if (petEnergy < 30) return "Feeling tired, " + caller + "... might need a rest soon! 💧";
            return "Feeling great right here on your screen, " + caller + "! ★";
        }
        try {
            JSONArray arr = new JSONArray(currentQuotesJson);
            if (arr.length() > 0) {
                return arr.optString(random.nextInt(arr.length()), "I'm right here with you, " + caller + "!");
            }
        } catch (Exception ignored) {
            // Fallback
        }
        return "Right by your side, " + caller + "! (Offline mode — check network for full AI chat) ✨";
    }

    private void snapGroundedToNearestRow() {
        refreshScreenMetrics();
        int minX = -dpToPx(12);
        int maxX = screenW - viewW + dpToPx(12);
        posX = Math.max(minX, Math.min(maxX, params.x));
        float footY = getFootYForTopY(params.y);
        int bestIdx = 0;
        float bestDist = Math.abs(footY - rowYs[0]);
        for (int i = 1; i < rowYs.length; i++) {
            float d = Math.abs(footY - rowYs[i]);
            if (d < bestDist) {
                bestDist = d;
                bestIdx = i;
            }
        }
        currentRowIndex = bestIdx;
        posY = getTopYForFootY(rowYs[currentRowIndex]);
        params.x = Math.round(posX);
        params.y = Math.round(posY);
        safeUpdateWindowLayout();
    }

    /**
     * In-place update when the React side evolves the Digimon or changes settings,
     * keeping the floating window open smoothly at its exact current position!
     */
    private void updateFloatingView(Intent intent) {
        if (intent == null || webView == null || isDepartingForBattle) return;

        // Clear any pending native-side evo marker since app pushed authoritative state
        getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE)
            .edit()
            .remove("pendingSpeciesId")
            .remove("pendingEvolvedAt")
            .apply();

        String sName = intent.getStringExtra("speciesName") != null
            ? intent.getStringExtra("speciesName")
            : "Digimon";
        String sUrl = intent.getStringExtra("spriteUrl") != null
            ? intent.getStringExtra("spriteUrl")
            : "assets/digidestined/agumon.webp";
        String newKey = sName + "|" + sUrl;
        boolean hasEvoMessage = pendingEvolvedMessage != null && !pendingEvolvedMessage.isEmpty();

        if (!newKey.equals(loadedSpeciesKey) || hasEvoMessage) {
            lastJsAnimMode = "";
            loadWebViewFromIntent(intent, pendingEvolvedMessage, false, facingRight);
            pendingEvolvedMessage = "";
            // Ensure visible when evolving in-place unless actively hidden off-screen
            if (offScreenPhase == OffScreenPhase.HIDDEN && (hasEvoMessage || isPetSleeping)) {
                setOverlayHidden(false);
                offScreenPhase = OffScreenPhase.NONE;
            }
            if (isPetSleeping) {
                if (!isFlyingPet) {
                    snapGroundedToNearestRow();
                }
                petState = PetState.IDLE;
                carriedItem = "";
            } else if (isFlyingPet && petState != PetState.OFF_SCREEN) {
                petState = PetState.FLYING;
                pickNextFlyWaypoint();
            } else if (!isFlyingPet && petState == PetState.FLYING) {
                snapGroundedToNearestRow();
                petState = PetState.IDLE;
                stateUntilMs = System.currentTimeMillis() + 1400L;
            }
        } else {
            if (!isFlyingPet && petState != PetState.OFF_SCREEN && petState != PetState.JUMPING) {
                // Grid preset ratios or manual line adjustment updated
                if (pendingPreviewRowIndex >= 0 && pendingPreviewRowIndex < rowYs.length) {
                    currentRowIndex = pendingPreviewRowIndex;
                    pendingPreviewRowIndex = -1;
                    petState = PetState.IDLE;
                    stateUntilMs = System.currentTimeMillis() + 2600L;
                } else {
                    currentRowIndex = Math.max(0, Math.min(currentRowIndex, rowYs.length - 1));
                }
                posY = getTopYForFootY(rowYs[currentRowIndex]);
                applyWindowPosition();
            }

            if (isPetSleeping) {
                applyWindowDimensionsForSleepState(true);
                if (offScreenPhase == OffScreenPhase.HIDDEN) {
                    setOverlayHidden(false);
                    posX = Math.max(dpToPx(20), (screenW - viewW) * 0.5f);
                    posY = isFlyingPet ? (screenH * 0.45f) : getTopYForFootY(rowYs[currentRowIndex]);
                    applyWindowPosition();
                }
                offScreenPhase = OffScreenPhase.NONE;
                if (!isFlyingPet && petState == PetState.JUMPING) {
                    snapGroundedToNearestRow();
                }
                petState = PetState.IDLE;
                carriedItem = "";
                syncVisualState("sleep", facingRight, "", null);
            } else if ("sleep".equals(lastJsAnimMode)) {
                applyWindowDimensionsForSleepState(false);
                if (isFlyingPet) {
                    petState = PetState.FLYING;
                    pickNextFlyWaypoint();
                    syncVisualState("walk", facingRight, carriedItem, null);
                } else {
                    petState = PetState.IDLE;
                    stateUntilMs = System.currentTimeMillis() + 1000L;
                    syncVisualState("idle", facingRight, carriedItem, null);
                }
            }
        }
        syncPoopWindowsToCount(petPoopCount > lastSyncedPoopCount);
    }

    private void performNativeMorningWake(long nowMs) {
        long sleepAnchor = lastEnergyRegenAtMs > 0L ? lastEnergyRegenAtMs : (lastHungerDropAtMs > 0L ? lastHungerDropAtMs : nowMs);
        long sleepElapsed = Math.max(0L, Math.min(nowMs - sleepAnchor, 12L * 3_600_000L));
        int energyGain = Math.max(10, (int) ((sleepElapsed / 60_000L) * 4L));
        petEnergy = Math.min(100, petEnergy + energyGain);

        if (invPlayerMaxHp > 0 && invPlayerHp < invPlayerMaxHp) {
            long hpAnchor = lastHpRegenAtMs > 0L ? lastHpRegenAtMs : sleepAnchor;
            long hpElapsed = Math.max(0L, Math.min(nowMs - hpAnchor, 12L * 3_600_000L));
            long hpInterval = isPetSick ? HP_REGEN_AWAKE_INTERVAL_MS : HP_REGEN_SLEEP_INTERVAL_MS;
            int hpTicks = (int) (hpElapsed / hpInterval);
            if (hpTicks > 0) {
                int hpPerTick = Math.max(1, Math.round(invPlayerMaxHp * 0.01f));
                invPlayerHp = Math.min(invPlayerMaxHp, invPlayerHp + hpTicks * hpPerTick);
            }
        }
        isPetUnconscious = !"egg".equalsIgnoreCase(petStage) && !isPetFrozen && invPlayerMaxHp > 0 && invPlayerHp <= 0;
        if (invPlayerMaxHp > 0) {
            isPetInjured = invPlayerHp <= Math.round(invPlayerMaxHp * 0.45f);
        }

        isPetSleeping = false;
        sleepWakeAtMs = 0L;
        lastHungerDropAtMs = nowMs;
        lastPoopAtMs = nowMs;
        lastEnergyRegenAtMs = nowMs;
        lastHpRegenAtMs = nowMs;
        getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE)
            .edit()
            .putBoolean("savedIsSleeping", false)
            .putString("savedSleepWakeAtMsStr", "0")
            .putInt("lastKnownEnergy", petEnergy)
            .putInt("savedInvPlayerHp", invPlayerHp)
            .putBoolean("lastKnownIsInjured", isPetInjured)
            .putBoolean("savedIsUnconscious", isPetUnconscious)
            .putLong("lastHungerDropAtMs", nowMs)
            .putLong("lastPoopAtMs", nowMs)
            .putLong("lastEnergyRegenAtMs", nowMs)
            .putLong("lastHpRegenAtMs", nowMs)
            .apply();
        applyWindowDimensionsForSleepState(isPetUnconscious);
        if (isFlyingPet) {
            petState = PetState.FLYING;
            pickNextFlyWaypoint();
        } else {
            snapGroundedToNearestRow();
            petState = PetState.IDLE;
            stateUntilMs = nowMs + 2600L;
        }
        updateHudStatsText();
        refreshNeedsBubbleState();
        if (isRunning && floatingView != null && offScreenPhase != OffScreenPhase.HIDDEN) {
            syncVisualState("idle", facingRight, "", "Good morning! ☀️");
        }
    }

    private void advanceOverlayVitalsRegen(long nowMs, boolean sleeping) {
        boolean vitalsChanged = false;
        boolean prefTouched = false;
        SharedPreferences.Editor ed = getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE).edit();

        long energyInterval = sleeping ? ENERGY_SLEEP_REGEN_MS : ENERGY_AWAKE_REGEN_MS;
        if (petEnergy >= 100) {
            if (petEnergy != 100) {
                petEnergy = 100;
                ed.putInt("lastKnownEnergy", petEnergy);
                vitalsChanged = true;
                prefTouched = true;
            }
            if (lastEnergyRegenAtMs != nowMs) {
                lastEnergyRegenAtMs = nowMs;
                ed.putLong("lastEnergyRegenAtMs", lastEnergyRegenAtMs);
                prefTouched = true;
            }
        } else if (lastEnergyRegenAtMs <= 0L) {
            lastEnergyRegenAtMs = nowMs;
            ed.putLong("lastEnergyRegenAtMs", lastEnergyRegenAtMs);
            prefTouched = true;
        } else {
            long energyElapsed = Math.max(0L, Math.min(nowMs - lastEnergyRegenAtMs, 12L * 3_600_000L));
            int pointsToGain = (int) (energyElapsed / energyInterval);
            if (pointsToGain > 0) {
                int nextEnergy = Math.min(100, petEnergy + pointsToGain);
                lastEnergyRegenAtMs = (nextEnergy >= 100 || energyElapsed >= 12L * 3_600_000L)
                    ? nowMs
                    : (lastEnergyRegenAtMs + pointsToGain * energyInterval);
                if (nextEnergy != petEnergy) {
                    petEnergy = nextEnergy;
                    ed.putInt("lastKnownEnergy", petEnergy);
                    vitalsChanged = true;
                }
                ed.putLong("lastEnergyRegenAtMs", lastEnergyRegenAtMs);
                prefTouched = true;
            }
        }

        if (invPlayerMaxHp > 0) {
            long hpInterval = sleeping
                ? (isPetSick ? HP_REGEN_AWAKE_INTERVAL_MS : HP_REGEN_SLEEP_INTERVAL_MS)
                : (isPetSick ? HP_REGEN_AWAKE_INTERVAL_MS * 2L : HP_REGEN_AWAKE_INTERVAL_MS);
            if (invPlayerHp >= invPlayerMaxHp) {
                invPlayerHp = invPlayerMaxHp;
                if (lastHpRegenAtMs != nowMs) {
                    lastHpRegenAtMs = nowMs;
                    ed.putLong("lastHpRegenAtMs", lastHpRegenAtMs);
                    prefTouched = true;
                }
            } else if (lastHpRegenAtMs <= 0L) {
                lastHpRegenAtMs = nowMs;
                ed.putLong("lastHpRegenAtMs", lastHpRegenAtMs);
                prefTouched = true;
            } else if (!invasionActive) {
                long hpElapsed = Math.max(0L, Math.min(nowMs - lastHpRegenAtMs, 12L * 3_600_000L));
                int hpTicks = (int) (hpElapsed / hpInterval);
                if (hpTicks > 0) {
                    int hpPerTick = Math.max(1, Math.round(invPlayerMaxHp * 0.01f));
                    int nextHp = Math.min(invPlayerMaxHp, invPlayerHp + hpTicks * hpPerTick);
                    lastHpRegenAtMs = (nextHp >= invPlayerMaxHp || hpElapsed >= 12L * 3_600_000L)
                        ? nowMs
                        : (lastHpRegenAtMs + hpTicks * hpInterval);
                    if (nextHp != invPlayerHp) {
                        invPlayerHp = nextHp;
                        ed.putInt("savedInvPlayerHp", invPlayerHp);
                        vitalsChanged = true;
                    }
                    ed.putLong("lastHpRegenAtMs", lastHpRegenAtMs);
                    prefTouched = true;
                }
            }

            boolean nextInjured = invPlayerHp <= Math.round(invPlayerMaxHp * 0.45f);
            boolean nextUnconscious = !"egg".equalsIgnoreCase(petStage) && !isPetFrozen && invPlayerHp <= 0;
            if (nextInjured != isPetInjured) {
                isPetInjured = nextInjured;
                ed.putBoolean("lastKnownIsInjured", isPetInjured);
                vitalsChanged = true;
                prefTouched = true;
            }
            if (nextUnconscious != isPetUnconscious) {
                isPetUnconscious = nextUnconscious;
                ed.putBoolean("savedIsUnconscious", isPetUnconscious);
                vitalsChanged = true;
                prefTouched = true;
                if (!isPetUnconscious && webView != null) {
                    try {
                        webView.evaluateJavascript("if(window.setPetUnconscious)window.setPetUnconscious(false);", null);
                    } catch (Exception ignored) {}
                }
            }
        }

        if (prefTouched) {
            ed.apply();
        }
        if (vitalsChanged) {
            updateHudStatsText();
            refreshNeedsBubbleState();
        }
    }

    private void advanceOverlayHungerClock(long nowMs) {
        if (isPetSleeping && !isPetFrozen && !"egg".equals(petStage) && !"fresh".equals(petStage)
            && sleepWakeAtMs > 0L && nowMs >= sleepWakeAtMs) {
            performNativeMorningWake(nowMs);
            return;
        }
        if (isPetFrozen || "egg".equals(petStage)) {
            boolean touched = false;
            SharedPreferences.Editor ed = getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE).edit();
            if (lastHungerDropAtMs != nowMs) {
                lastHungerDropAtMs = nowMs;
                ed.putLong("lastHungerDropAtMs", lastHungerDropAtMs);
                touched = true;
            }
            if (lastPoopAtMs != nowMs) {
                lastPoopAtMs = nowMs;
                ed.putLong("lastPoopAtMs", lastPoopAtMs);
                touched = true;
            }
            if (lastEnergyRegenAtMs != nowMs) {
                lastEnergyRegenAtMs = nowMs;
                ed.putLong("lastEnergyRegenAtMs", lastEnergyRegenAtMs);
                touched = true;
            }
            if (lastHpRegenAtMs != nowMs) {
                lastHpRegenAtMs = nowMs;
                ed.putLong("lastHpRegenAtMs", lastHpRegenAtMs);
                touched = true;
            }
            if (touched) ed.apply();
            return;
        }
        if (isPetSleeping) {
            boolean touched = false;
            SharedPreferences.Editor ed = getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE).edit();
            if (lastHungerDropAtMs != nowMs) {
                lastHungerDropAtMs = nowMs;
                ed.putLong("lastHungerDropAtMs", lastHungerDropAtMs);
                touched = true;
            }
            if (lastPoopAtMs != nowMs) {
                lastPoopAtMs = nowMs;
                ed.putLong("lastPoopAtMs", lastPoopAtMs);
                touched = true;
            }
            if (touched) ed.apply();
            advanceOverlayVitalsRegen(nowMs, true);
            return;
        }
        if (hungerHeartMs > 0L) {
            if (lastHungerDropAtMs <= 0L) {
                lastHungerDropAtMs = nowMs;
            } else {
                long msPerPoint = Math.max(1000L, hungerHeartMs / 25L);
                long elapsed = Math.min(4L * 3_600_000L, Math.max(0L, nowMs - lastHungerDropAtMs));
                int pointsToDrop = (int) (elapsed / msPerPoint);
                if (pointsToDrop > 0) {
                    int nextHunger = Math.max(0, petHunger - pointsToDrop);
                    lastHungerDropAtMs = (elapsed >= 4L * 3_600_000L)
                        ? nowMs
                        : (lastHungerDropAtMs + pointsToDrop * msPerPoint);
                    boolean changed = nextHunger != petHunger;
                    petHunger = nextHunger;
                    getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE)
                        .edit()
                        .putInt("lastKnownHunger", petHunger)
                        .putLong("lastHungerDropAtMs", lastHungerDropAtMs)
                        .apply();
                    if (changed) {
                        updateHudStatsText();
                        refreshNeedsBubbleState();
                    }
                }
            }
        }

        advanceOverlayVitalsRegen(nowMs, false);

        if (petPoopCount >= 4) {
            lastPoopAtMs = nowMs;
        } else if (poopIntervalMs > 0L) {
            if (lastPoopAtMs <= 0L) {
                lastPoopAtMs = nowMs;
            } else {
                long poopElapsed = Math.min(4L * 3_600_000L, Math.max(0L, nowMs - lastPoopAtMs));
                int newPiles = (int) (poopElapsed / poopIntervalMs);
                if (newPiles > 0) {
                    int nextPoop = Math.min(4, petPoopCount + newPiles);
                    boolean added = nextPoop > petPoopCount;
                    petPoopCount = nextPoop;
                    lastPoopAtMs = petPoopCount >= 4 ? nowMs : (lastPoopAtMs + newPiles * poopIntervalMs);
                    if (petPoopCount >= 4) {
                        isPetSick = true;
                    }
                    getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE)
                        .edit()
                        .putInt("lastKnownPoopCount", petPoopCount)
                        .putLong("lastPoopAtMs", lastPoopAtMs)
                        .putBoolean("lastKnownIsSick", isPetSick)
                        .putBoolean("pendingPoopCleaned", false)
                        .apply();
                    if (added) {
                        syncPoopWindowsToCount(true);
                        updateHudStatsText();
                        refreshNeedsBubbleState();
                        if (isRunning && floatingView != null && offScreenPhase != OffScreenPhase.HIDDEN) {
                            showNativeBubble("Oops... needed to go! 💩", 3200, bubbleSpriteHeightDp);
                        }
                    }
                }
            }
        }
    }

    private void performNativeBackgroundEvolution(long nowMs) {
        String rawPayload = nextEvoPayloadJson;
        nextEvoTriggerMs = 0L;
        nextEvoPayloadJson = "";
        if (rawPayload == null || rawPayload.isEmpty()) return;

        try {
            JSONObject obj = new JSONObject(rawPayload);
            String targetSpeciesId = obj.optString("speciesId", "");
            String targetName = obj.optString("speciesName", "Digimon");
            String spriteUrl = obj.optString("spriteUrl", "assets/digidestined/agumon.webp");
            String evolvedMsg = obj.optString("evolvedMessage", "Digivolved into " + targetName + "!");
            boolean nextFlying = obj.optBoolean("isFlying", isFlyingPet);
            String nextStage = obj.optString("stage", petStage);
            long nextHeartMs = obj.optLong("hungerHeartMs", hungerHeartMs);

            if (!targetSpeciesId.isEmpty()) {
                SharedPreferences prefs = getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE);
                prefs.edit()
                    .putString("pendingSpeciesId", targetSpeciesId)
                    .putLong("pendingEvolvedAt", nowMs)
                    .apply();
            }

            currentSpeciesName = targetName;
            if (!targetSpeciesId.isEmpty()) currentSpeciesId = targetSpeciesId;
            currentAttribute = obj.optString("attribute", currentAttribute);
            currentSpeciesType = obj.optString("speciesType", currentSpeciesType);
            currentDescription = obj.optString("description", currentDescription);
            currentSignatureMove = obj.optString("signatureMove", currentSignatureMove);
            currentCrestName = obj.optString("crestName", currentCrestName);
            currentTamerName = obj.optString("tamerName", currentTamerName);
            if (obj.has("voicePresetTag")) voicePresetTag = obj.optString("voicePresetTag", voicePresetTag);
            if (obj.has("neuralVoiceName")) neuralVoiceName = obj.optString("neuralVoiceName", "");
            if (obj.has("neuralVoiceStyle")) neuralVoiceStyle = obj.optString("neuralVoiceStyle", "");
            if (obj.has("voicePitch")) voicePitch = (float) obj.optDouble("voicePitch", -1.0);
            if (obj.has("voiceRate")) voiceRate = (float) obj.optDouble("voiceRate", -1.0);
            if (obj.has("neuralPlaybackRate")) neuralPlaybackRate = (float) obj.optDouble("neuralPlaybackRate", 1.0);
            if (obj.has("neuralPlaybackPitch")) neuralPlaybackPitch = (float) obj.optDouble("neuralPlaybackPitch", 1.0);
            if (obj.has("voiceGender")) voiceGender = obj.optString("voiceGender", "");
            String evolvedQuotes = obj.optString("quotesJson", "");
            if (!evolvedQuotes.isEmpty()) {
                currentQuotesJson = evolvedQuotes;
            }

            isFlyingPet = nextFlying;
            if (nextStage != null && !nextStage.isEmpty()) {
                petStage = nextStage;
            }
            if (nextHeartMs > 0L) {
                hungerHeartMs = nextHeartMs;
            }
            petHappiness = 100;
            isCanEvolve = false;
            lastHungerDropAtMs = nowMs;
            lastJsAnimMode = "";
            loadedSpeciesKey = targetName + "|" + spriteUrl;
            updateHudStatsText();
            refreshNeedsBubbleState();

            lastDimFaintJson = obj.optString("faintFramesJson", "[]");
            loadWebViewFromFields(
                spriteUrl,
                obj.optInt("sheetWidth", 200),
                obj.optInt("sheetHeight", 200),
                obj.optInt("stageWidth", 0),
                obj.optInt("stageHeight", 0),
                obj.optInt("groundOffset", 0),
                obj.optInt("frameX", 2),
                obj.optInt("frameY", 2),
                obj.optInt("frameW", 48),
                obj.optInt("frameH", 48),
                obj.optInt("frameRotate", 0),
                obj.optString("standingFramesJson", "[]"),
                obj.optString("walkingFramesJson", "[]"),
                obj.optString("sleepingFramesJson", "[]"),
                obj.optString("eatingFramesJson", "[]"),
                obj.optString("quotesJson", "[]"),
                evolvedMsg,
                isPetSleeping
            );

            if (offScreenPhase == OffScreenPhase.HIDDEN) {
                setOverlayHidden(false);
                offScreenPhase = OffScreenPhase.NONE;
                posX = Math.max(dpToPx(20), (screenW - viewW) * 0.5f);
                if (isFlyingPet) {
                    posY = screenH * 0.42f;
                } else {
                    currentRowIndex = Math.max(0, rowYs.length - 1);
                    posY = getTopYForFootY(rowYs[currentRowIndex]);
                }
                applyWindowPosition();
            }

            if (isPetSleeping) {
                if (!isFlyingPet) {
                    snapGroundedToNearestRow();
                }
                petState = PetState.IDLE;
                syncVisualState("sleep", facingRight, "", null);
            } else if (isFlyingPet) {
                petState = PetState.FLYING;
                pickNextFlyWaypoint();
            } else {
                snapGroundedToNearestRow();
                petState = PetState.IDLE;
                stateUntilMs = nowMs + 2600L;
            }
        } catch (Exception ignored) {
            // Non-fatal guard
        }
    }

    private void stepPhysics(long nowMs) {
        if (nowMs - lastHungerClockStepMs >= 5000L) {
            lastHungerClockStepMs = nowMs;
            advanceOverlayHungerClock(nowMs);
        }

        if (isUserDragging) {
            eatAnimUntilMs = 0L;
            if (ballActive) {
                stepFloatBall(nowMs, false);
            }
            return;
        }

        // Cold Mode (Fridge): pause roaming/evolution timer just like the Digivice
        if (isPetFrozen && !isDepartingForBattle) {
            eatAnimUntilMs = 0L;
            if (ballActive) {
                stopFloatBall(false);
            }
            if (offScreenPhase == OffScreenPhase.HIDDEN) {
                setOverlayHidden(false);
                posX = Math.max(dpToPx(20), (screenW - viewW) * 0.5f);
                posY = isFlyingPet ? (screenH * 0.45f) : getTopYForFootY(rowYs[currentRowIndex]);
                applyWindowPosition();
            }
            offScreenPhase = OffScreenPhase.NONE;
            petState = PetState.IDLE;
            syncVisualState("idle", facingRight, carriedItem, null);
            return;
        }

        // Unconscious after losing a wild invasion: stay still until revived via minimenu Med or main app
        if (isPetUnconscious && !isDepartingForBattle && !invasionActive) {
            eatAnimUntilMs = 0L;
            if (ballActive) {
                stopFloatBall(false);
            }
            if (offScreenPhase == OffScreenPhase.HIDDEN) {
                setOverlayHidden(false);
                posX = Math.max(dpToPx(20), (screenW - viewW) * 0.5f);
                posY = isFlyingPet ? (screenH * 0.45f) : getTopYForFootY(rowYs[currentRowIndex]);
                applyWindowPosition();
            }
            offScreenPhase = OffScreenPhase.NONE;
            petState = PetState.IDLE;
            syncVisualState("idle", facingRight, "", null);
            return;
        }

        // Check autonomous natural evolution timer even when main app is backgrounded
        if (nextEvoTriggerMs > 0L && nowMs >= nextEvoTriggerMs && nextEvoPayloadJson != null && !nextEvoPayloadJson.isEmpty()) {
            performNativeBackgroundEvolution(nowMs);
        }

        // Sleep state synced from Digivice: stay on-screen, stationary, and show sleeping animation + Zzz
        if (isPetSleeping && !isDepartingForBattle) {
            eatAnimUntilMs = 0L;
            if (ballActive) {
                stopFloatBall(false);
            }
            if (offScreenPhase == OffScreenPhase.HIDDEN) {
                refreshScreenMetrics();
                setOverlayHidden(false);
                posX = Math.max(dpToPx(20), (screenW - viewW) * 0.5f);
                if (isFlyingPet) {
                    posY = screenH * 0.45f;
                } else {
                    currentRowIndex = Math.max(0, Math.min(currentRowIndex, rowYs.length - 1));
                    posY = getTopYForFootY(rowYs[currentRowIndex]);
                }
                applyWindowPosition();
            } else if (offScreenPhase == OffScreenPhase.EXITING || offScreenPhase == OffScreenPhase.ENTERING) {
                posX = Math.max(dpToPx(8), Math.min(screenW - viewW - dpToPx(8), posX));
                if (!isFlyingPet) {
                    snapGroundedToNearestRow();
                } else {
                    applyWindowPosition();
                }
            } else if (!isFlyingPet && petState == PetState.JUMPING) {
                snapGroundedToNearestRow();
            }
            offScreenPhase = OffScreenPhase.NONE;
            petState = PetState.IDLE;
            carriedItem = "";
            clearItemAtMs = 0L;
            syncVisualState("sleep", facingRight, "", null);
            return;
        }

        // Active eating / vitamin chomp sequence from Care HUD
        if (eatAnimUntilMs > 0L && nowMs < eatAnimUntilMs && !isDepartingForBattle) {
            if (ballActive) {
                stepFloatBall(nowMs, false);
            }
            syncVisualState("eat", facingRight, "eat:" + activeEatItem, null);
            return;
        }
        eatAnimUntilMs = 0L;

        // Hold position steady while Care HUD, Chat Bar, or Wild Invasion is active
        if ((hudVisible || chatVisible || invasionActive) && !isDepartingForBattle) {
            if (ballActive && !invasionActive) {
                stepFloatBall(nowMs, false);
            }
            if (!invasionActive) {
                syncVisualState("idle", facingRight, carriedItem, null);
            }
            return;
        }

        // Occasional Wild Digimon Invasion auto-battle (mirrors web FloatingOverlay cadence)
        if (!isDepartingForBattle && offScreenPhase == OffScreenPhase.NONE && !ballActive) {
            checkAndStartNativeInvasion(nowMs);
            if (invasionActive) {
                return;
            }
        }

        // Clear carried forage item badge cleanly after arrival showcase
        if (!carriedItem.isEmpty() && clearItemAtMs > 0L && nowMs >= clearItemAtMs) {
            carriedItem = "";
            clearItemAtMs = 0L;
        }

        int minX = -dpToPx(10);
        int maxX = Math.max(minX + 40, screenW - viewW + dpToPx(10));

        boolean chasedBall = ballActive && stepFloatBall(nowMs, !isDepartingForBattle && offScreenPhase == OffScreenPhase.NONE);
        if (!chasedBall) {
        switch (petState) {
            case WALKING_GRID: {
                float speed = dpToPx(2);
                float dx = targetX - posX;
                if (Math.abs(dx) <= speed) {
                    posX = targetX;
                    posY = getTopYForFootY(rowYs[currentRowIndex]);
                    applyWindowPosition();
                    onActionCycleComplete(nowMs);
                } else {
                    facingRight = dx > 0f;
                    posX += dx > 0f ? speed : -speed;
                    posY = getTopYForFootY(rowYs[currentRowIndex]);
                    applyWindowPosition();
                    syncVisualState("walk", facingRight, carriedItem, null);
                }
                break;
            }

            case JUMPING: {
                float t = (nowMs - jumpStartMs) / (float) JUMP_DURATION_MS;
                if (t >= 1f) {
                    posX = jumpEndX;
                    posY = jumpEndY;
                    currentRowIndex = jumpTargetRow;
                    applyWindowPosition();
                    onActionCycleComplete(nowMs);
                } else {
                    float linearX = jumpStartX + (jumpEndX - jumpStartX) * t;
                    float linearY = jumpStartY + (jumpEndY - jumpStartY) * t;
                    float arcH = dpToPx(56);
                    float arcOffset = 4f * arcH * t * (1f - t);
                    posX = linearX;
                    posY = linearY - arcOffset;
                    applyWindowPosition();
                    syncVisualState("walk", facingRight, carriedItem, null);
                }
                break;
            }

            case FLYING: {
                float speed = dpToPx(2) + 0.5f;
                float dx = targetX - posX;
                float dy = targetY - posY;
                float dist = (float) Math.hypot(dx, dy);
                hoverPhase += 0.14f;
                float hoverWave = (float) (Math.sin(hoverPhase) * dpToPx(4));

                if (dist <= speed || dist < 2f) {
                    posX = targetX;
                    posY = targetY;
                    applyWindowPosition();
                    onActionCycleComplete(nowMs);
                } else {
                    facingRight = dx >= 0f;
                    posX += (dx / dist) * speed;
                    posY += (dy / dist) * speed;
                    params.x = Math.round(posX);
                    params.y = Math.round(posY + hoverWave);
                    safeUpdateWindowLayout();
                    syncVisualState("walk", facingRight, carriedItem, null);
                }
                break;
            }

            case IDLE: {
                if (isFlyingPet) {
                    hoverPhase += 0.1f;
                    params.x = Math.round(posX);
                    params.y = Math.round(posY + (float) Math.sin(hoverPhase) * dpToPx(4));
                    safeUpdateWindowLayout();
                }
                syncVisualState("idle", facingRight, carriedItem, null);
                if (nowMs >= stateUntilMs) {
                    chooseNextActiveBehavior(nowMs);
                }
                break;
            }

            case OFF_SCREEN: {
                stepOffScreen(nowMs, minX, maxX);
                break;
            }
        }
        }

        if (needsBubbleVisible && needsBubbleView != null) {
            float bobY = (float) (Math.sin(nowMs * 0.0044) * dpToPx(2));
            float buzzX = "fly".equals(currentActiveNeed)
                ? (float) (Math.sin(nowMs * 0.015) * dpToPx(2))
                : 0f;
            needsBubbleView.setTranslationX(buzzX);
            needsBubbleView.setTranslationY(bobY);
        }

        if (!poopWindows.isEmpty()) {
            int stinkStep = (int) ((nowMs / 480L) % 2L);
            float wiggle = (float) (Math.sin(nowMs * 0.0052) * 3.0);
            for (PoopWindowItem item : poopWindows) {
                if (item != null && item.view != null) {
                    item.view.setStinkStep(stinkStep);
                    item.view.setRotation(wiggle);
                }
            }
        }
    }

    private void onActionCycleComplete(long nowMs) {
        cyclesSinceForage++;
        long elapsedSinceOffScreen = lastOffScreenAtMs > 0L ? (nowMs - lastOffScreenAtMs) : Long.MAX_VALUE;
        boolean shouldForage = false;
        if (petHunger < 40 && cyclesSinceForage >= 14 && elapsedSinceOffScreen >= OFF_SCREEN_NEEDY_COOLDOWN_MS && random.nextFloat() < 0.18f) {
            shouldForage = true;
            pendingForageKind = "meat";
        } else if (petHappiness < 45 && cyclesSinceForage >= 14 && elapsedSinceOffScreen >= OFF_SCREEN_NEEDY_COOLDOWN_MS && random.nextFloat() < 0.15f) {
            shouldForage = true;
            pendingForageKind = "friends";
        } else if (cyclesSinceForage >= 28 && elapsedSinceOffScreen >= OFF_SCREEN_MIN_COOLDOWN_MS && random.nextFloat() < 0.10f) {
            shouldForage = true;
            pendingForageKind = random.nextFloat() < 0.55f ? "meat" : "friends";
        }

        if (shouldForage) {
            startOffScreenSequence(nowMs);
            return;
        }

        if (random.nextFloat() < 0.78f) {
            petState = PetState.IDLE;
            stateUntilMs = nowMs + 5500L + random.nextInt(6000);
        } else {
            chooseNextActiveBehavior(nowMs);
        }
    }

    private void chooseNextActiveBehavior(long nowMs) {
        refreshScreenMetrics();
        int minX = dpToPx(4);
        int maxX = Math.max(minX + 40, screenW - viewW - dpToPx(4));

        if (isFlyingPet) {
            petState = PetState.FLYING;
            pickNextFlyWaypoint();
            return;
        }

        if (rowYs.length > 1 && random.nextFloat() < 0.42f) {
            int nextRow = currentRowIndex;
            if (currentRowIndex == 0) {
                nextRow = 1;
            } else if (currentRowIndex == rowYs.length - 1) {
                nextRow = currentRowIndex - 1;
            } else {
                nextRow = random.nextBoolean() ? currentRowIndex - 1 : currentRowIndex + 1;
            }

            jumpStartX = posX;
            jumpStartY = posY;
            jumpTargetRow = nextRow;
            jumpEndX = minX + random.nextFloat() * (maxX - minX);
            jumpEndY = getTopYForFootY(rowYs[nextRow]);
            facingRight = jumpEndX >= jumpStartX;
            jumpStartMs = nowMs;
            petState = PetState.JUMPING;
        } else {
            petState = PetState.WALKING_GRID;
            targetX = minX + random.nextFloat() * (maxX - minX);
            if (Math.abs(targetX - posX) < dpToPx(32)) {
                targetX = posX < (screenW * 0.45f) ? maxX - dpToPx(12) : minX + dpToPx(12);
            }
            targetY = getTopYForFootY(rowYs[currentRowIndex]);
            facingRight = targetX >= posX;
        }
    }

    private void pickNextFlyWaypoint() {
        int minX = dpToPx(4);
        int maxX = Math.max(minX + 40, screenW - viewW - dpToPx(4));
        int minY = Math.max(dpToPx(4), dpToPx(42) - topSystemOffsetPx);
        int maxAppFootY = (rowYs.length > 0) ? rowYs[rowYs.length - 1] : Math.round(screenH * 0.78f);
        int maxY = Math.max(minY + 120, Math.round(getTopYForFootY(maxAppFootY)));
        targetX = minX + random.nextFloat() * (maxX - minX);
        targetY = minY + random.nextFloat() * (maxY - minY);
        facingRight = targetX >= posX;
    }

    private void startBattleDepartureSequence(String reason) {
        if (!isRunning || floatingView == null || params == null) {
            markOverlayShouldRun(false);
            stopForegroundCompat();
            stopSelf();
            return;
        }
        if (isDepartingForBattle) {
            return;
        }
        if (offScreenPhase == OffScreenPhase.HIDDEN || floatingView.getVisibility() != View.VISIBLE) {
            markOverlayShouldRun(false);
            stopForegroundCompat();
            stopSelf();
            return;
        }
        isDepartingForBattle = true;
        isUserDragging = false;
        physicsHandler.removeCallbacks(singleTapRunnable);
        physicsHandler.removeCallbacks(doubleTapRunnable);
        tapCount = 0;
        lastTapUpMs = 0L;
        setHudVisible(false);
        setChatBarVisible(false);
        stopFloatBall(false);
        setDismissTargetVisible(false, false);
        clearPoopWindows();

        if (isPetSleeping) {
            isPetSleeping = false;
            applyWindowDimensionsForSleepState(false);
        }

        refreshScreenMetrics();
        float centerX = posX + viewW * 0.5f;
        exitToRight = centerX >= (screenW * 0.5f);
        facingRight = exitToRight;
        carriedItem = "";
        clearItemAtMs = 0L;
        petState = PetState.OFF_SCREEN;
        offScreenPhase = OffScreenPhase.EXITING;
        targetX = exitToRight ? (screenW + dpToPx(16)) : (-viewW - dpToPx(16));
        battleDepartWalkAtMs = System.currentTimeMillis() + 550L;

        String departMsg;
        if ("training".equals(reason)) {
            int pick = random.nextInt(3);
            if (pick == 0) {
                departMsg = "Going to Training! 🏋️";
            } else if (pick == 1) {
                departMsg = "Off to the Dojo to train! 💪";
            } else {
                departMsg = "Time to train! Wish me luck! 💪";
            }
        } else if ("adventure".equals(reason)) {
            departMsg = random.nextBoolean()
                ? "Going on an adventure! 🗺️"
                : "Heading out on an adventure! ⚔️";
        } else {
            int pick = random.nextInt(3);
            if (pick == 0) {
                departMsg = "Going for a battle! ⚔️";
            } else if (pick == 1) {
                departMsg = "Going on an adventure! 🗺️";
            } else {
                departMsg = "Off for a battle! Wish me luck! ⚔️";
            }
        }
        syncVisualState("idle", facingRight, "", departMsg);
    }

    private void startOffScreenSequence(long nowMs) {
        cyclesSinceForage = 0;
        lastOffScreenAtMs = nowMs;
        petState = PetState.OFF_SCREEN;
        offScreenPhase = OffScreenPhase.EXITING;
        exitToRight = posX > (screenW * 0.4f);
        facingRight = exitToRight;
        targetX = exitToRight ? (screenW + dpToPx(16)) : (-viewW - dpToPx(16));
        String leaveMsg = "meat".equals(pendingForageKind)
            ? "Going foraging for food! 🍖"
            : "Visiting Digi-friends! 👋";
        syncVisualState("walk", facingRight, "", leaveMsg);
    }

    private void stepOffScreen(long nowMs, int minX, int maxX) {
        float speed = dpToPx(3);
        switch (offScreenPhase) {
            case EXITING: {
                if (isDepartingForBattle && nowMs < battleDepartWalkAtMs) {
                    syncVisualState("idle", exitToRight, "", null);
                    break;
                }
                float exitSpeed = isDepartingForBattle ? dpToPx(6) : speed;
                posX += exitToRight ? exitSpeed : -exitSpeed;
                applyWindowPosition();
                syncVisualState("walk", exitToRight, carriedItem, null);
                boolean exitedRight = exitToRight && posX >= screenW + dpToPx(8);
                boolean exitedLeft = !exitToRight && posX <= -viewW - dpToPx(8);
                if (exitedRight || exitedLeft) {
                    if (isDepartingForBattle) {
                        isDepartingForBattle = false;
                        hideNativeBubble();
                        hideNeedsBubbleWindow();
                        if (floatingView != null) {
                            floatingView.setAlpha(0f);
                            floatingView.setVisibility(View.GONE);
                        }
                        markOverlayShouldRun(false);
                        stopForegroundCompat();
                        stopSelf();
                    } else {
                        offScreenPhase = OffScreenPhase.HIDDEN;
                        offScreenWakeMs = nowMs + 20000L + random.nextInt(15001);
                        setOverlayHidden(true);
                    }
                }
                break;
            }

            case HIDDEN: {
                if (nowMs >= offScreenWakeMs) {
                    refreshScreenMetrics();
                    setOverlayHidden(false);
                    offScreenPhase = OffScreenPhase.ENTERING;
                    enterFromTop = random.nextFloat() < 0.38f;
                    carriedItem = "meat".equals(pendingForageKind) ? "meat" : "";

                    if (enterFromTop) {
                        posX = Math.max(dpToPx(20), Math.min(screenW - viewW - dpToPx(20), random.nextFloat() * (screenW - viewW)));
                        posY = -viewH;
                        targetX = posX;
                        if (isFlyingPet) {
                            targetY = screenH * (0.28f + random.nextFloat() * 0.35f);
                        } else {
                            currentRowIndex = random.nextInt(rowYs.length);
                            targetY = getTopYForFootY(rowYs[currentRowIndex]);
                        }
                    } else {
                        boolean enterFromLeft = exitToRight;
                        posX = enterFromLeft ? (-viewW - dpToPx(6)) : (screenW + dpToPx(6));
                        if (isFlyingPet) {
                            posY = screenH * (0.25f + random.nextFloat() * 0.45f);
                            targetY = posY;
                        } else {
                            currentRowIndex = random.nextInt(rowYs.length);
                            posY = getTopYForFootY(rowYs[currentRowIndex]);
                            targetY = posY;
                        }
                        targetX = enterFromLeft ? dpToPx(44) : Math.max(dpToPx(44), screenW - viewW - dpToPx(44));
                        facingRight = enterFromLeft;
                    }
                    applyWindowPosition();
                    String returnBubble = "meat".equals(pendingForageKind)
                        ? "Found Big Meat! 🍖"
                        : "Back from visiting friends! 🤝";
                    syncVisualState("walk", facingRight, carriedItem, returnBubble);
                }
                break;
            }

            case ENTERING: {
                if (enterFromTop) {
                    float dropSpeed = dpToPx(4);
                    posY += dropSpeed;
                    if (posY >= targetY) {
                        posY = targetY;
                        finishReEntry(nowMs);
                    } else {
                        applyWindowPosition();
                    }
                } else {
                    float dx = targetX - posX;
                    if (Math.abs(dx) <= speed) {
                        posX = targetX;
                        finishReEntry(nowMs);
                    } else {
                        facingRight = dx > 0f;
                        posX += dx > 0f ? speed : -speed;
                        applyWindowPosition();
                        syncVisualState("walk", facingRight, carriedItem, null);
                    }
                }
                break;
            }

            case NONE:
            default:
                chooseNextActiveBehavior(nowMs);
                break;
        }
    }

    private void finishReEntry(long nowMs) {
        applyWindowPosition();
        offScreenPhase = OffScreenPhase.NONE;
        lastOffScreenAtMs = nowMs;
        if (!carriedItem.isEmpty()) {
            clearItemAtMs = nowMs + 2200L;
        }
        petState = PetState.IDLE;
        stateUntilMs = nowMs + 3500L;
        syncVisualState("idle", facingRight, carriedItem, null);
    }

    private void setOverlayHidden(boolean hidden) {
        if (floatingView == null || params == null) return;
        if (hidden) {
            setHudVisible(false);
            setChatBarVisible(false);
            stopFloatBall(false);
            hideNativeBubble();
            hideNeedsBubbleWindow();
            setDismissTargetVisible(false, false);
            floatingView.setAlpha(0f);
            floatingView.setVisibility(View.VISIBLE);
            params.flags |= WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE;
        } else {
            params.flags &= ~WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE;
            floatingView.setAlpha(1f);
            floatingView.setVisibility(View.VISIBLE);
            refreshNeedsBubblePresentation();
        }
        safeUpdateWindowLayout();
    }

    private void applyWindowPosition() {
        if (params == null) return;
        params.x = Math.round(posX);
        params.y = Math.round(posY);
        safeUpdateWindowLayout();
    }

    private void safeUpdateWindowLayout() {
        if (windowManager == null || floatingView == null || params == null) return;
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.KITKAT || floatingView.isAttachedToWindow()) {
                windowManager.updateViewLayout(floatingView, params);
            }
            if (bubbleVisible) {
                updateBubblePosition();
            }
            if (needsBubbleVisible) {
                updateNeedsBubblePosition();
            }
            if (hudVisible) {
                updateCareHudPositions();
            }
        } catch (Exception ignored) {
            // Safe guard during shutdown
        }
    }

    private void syncVisualState(String mode, boolean right, String item, String speechText) {
        if (webView == null) return;
        boolean changed = !mode.equals(lastJsAnimMode) || right != lastJsFacingRight || !item.equals(lastJsCarriedItem);
        if (!changed && (speechText == null || speechText.isEmpty())) {
            return;
        }
        lastJsAnimMode = mode;
        lastJsFacingRight = right;
        lastJsCarriedItem = item;
        String safeSpeech = speechText == null
            ? "null"
            : "'" + speechText.replace("\\", "\\\\").replace("'", "\\'").replace("\n", " ") + "'";
        String js = "window.setPetVisualState && window.setPetVisualState('"
            + mode + "', " + (right ? "true" : "false") + ", '" + item + "', " + safeSpeech + ");";
        webView.evaluateJavascript(js, null);
    }

    private void loadWebViewFromIntent(Intent intent, String evolvedMessage, boolean initialIsWalking, boolean initialFacingRight) {
        SharedPreferences syncPrefs = getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE);
        String speciesName = intent != null && intent.getStringExtra("speciesName") != null
            ? intent.getStringExtra("speciesName")
            : syncPrefs.getString("savedSpeciesName", "Digimon");
        String rawSpriteUrl = intent != null && intent.getStringExtra("spriteUrl") != null
            ? intent.getStringExtra("spriteUrl")
            : syncPrefs.getString("savedSpriteUrl", "assets/digidestined/agumon.webp");
        loadedSpeciesKey = speciesName + "|" + rawSpriteUrl;
        lastDimFaintJson = intent != null && intent.getStringExtra("faintFramesJson") != null
            ? intent.getStringExtra("faintFramesJson")
            : syncPrefs.getString("savedFaintFramesJson", "[]");

        loadWebViewFromFields(
            rawSpriteUrl,
            intent != null ? intent.getIntExtra("sheetWidth", 200) : syncPrefs.getInt("savedSheetWidth", 200),
            intent != null ? intent.getIntExtra("sheetHeight", 200) : syncPrefs.getInt("savedSheetHeight", 200),
            intent != null ? intent.getIntExtra("stageWidth", 0) : syncPrefs.getInt("savedStageWidth", 0),
            intent != null ? intent.getIntExtra("stageHeight", 0) : syncPrefs.getInt("savedStageHeight", 0),
            intent != null ? intent.getIntExtra("groundOffset", 0) : syncPrefs.getInt("savedGroundOffset", 0),
            intent != null ? intent.getIntExtra("frameX", 2) : syncPrefs.getInt("savedFrameX", 2),
            intent != null ? intent.getIntExtra("frameY", 2) : syncPrefs.getInt("savedFrameY", 2),
            intent != null ? intent.getIntExtra("frameW", 48) : syncPrefs.getInt("savedFrameW", 48),
            intent != null ? intent.getIntExtra("frameH", 48) : syncPrefs.getInt("savedFrameH", 48),
            intent != null ? intent.getIntExtra("frameRotate", 0) : syncPrefs.getInt("savedFrameRotate", 0),
            intent != null && intent.getStringExtra("standingFramesJson") != null
                ? intent.getStringExtra("standingFramesJson")
                : syncPrefs.getString("savedStandingFramesJson", "[]"),
            intent != null && intent.getStringExtra("walkingFramesJson") != null
                ? intent.getStringExtra("walkingFramesJson")
                : syncPrefs.getString("savedWalkingFramesJson", "[]"),
            intent != null && intent.getStringExtra("sleepingFramesJson") != null
                ? intent.getStringExtra("sleepingFramesJson")
                : syncPrefs.getString("savedSleepingFramesJson", "[]"),
            intent != null && intent.getStringExtra("eatingFramesJson") != null
                ? intent.getStringExtra("eatingFramesJson")
                : syncPrefs.getString("savedEatingFramesJson", "[]"),
            intent != null && intent.getStringExtra("quotesJson") != null
                ? intent.getStringExtra("quotesJson")
                : syncPrefs.getString("savedQuotesJson", "[]"),
            evolvedMessage,
            isPetSleeping,
            initialIsWalking,
            initialFacingRight
        );
    }

    private int[] measureMaxSpriteDims(String framesJson, int defaultW, int defaultH) {
        int maxW = Math.max(1, defaultW);
        int maxH = Math.max(1, defaultH);
        if (framesJson == null || framesJson.isEmpty()) {
            return new int[] { maxW, maxH };
        }
        try {
            JSONArray arr = new JSONArray(framesJson);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject obj = arr.optJSONObject(i);
                if (obj == null) continue;
                int fw = Math.max(1, obj.optInt("w", defaultW));
                int fh = Math.max(1, obj.optInt("h", defaultH));
                int rot = obj.optInt("rotate", 0);
                boolean isRot = (rot == 90 || rot == -90 || rot == 270);
                int uw = isRot ? fh : fw;
                int uh = isRot ? fw : fh;
                if (uw > maxW) maxW = uw;
                if (uh > maxH) maxH = uh;
            }
        } catch (Exception ignored) {
            // Keep default bounds
        }
        return new int[] { maxW, maxH };
    }

    private void computeSpriteWindowDimensions(
        int stageWidth,
        int stageHeight,
        int frameW,
        int frameH,
        int frameRotate,
        String standingFramesJson,
        String walkingFramesJson,
        String sleepingFramesJson,
        String eatingFramesJson
    ) {
        lastDimStageW = stageWidth;
        lastDimStageH = stageHeight;
        lastDimFrameW = frameW;
        lastDimFrameH = frameH;
        lastDimFrameRot = frameRotate;
        lastDimStandJson = standingFramesJson != null ? standingFramesJson : "[]";
        lastDimWalkJson = walkingFramesJson != null ? walkingFramesJson : "[]";
        lastDimSleepJson = sleepingFramesJson != null ? sleepingFramesJson : "[]";
        lastDimEatJson = eatingFramesJson != null ? eatingFramesJson : "[]";

        boolean fbRot = (frameRotate == 90 || frameRotate == -90 || frameRotate == 270);
        int fbW = Math.max(1, fbRot ? frameH : frameW);
        int fbH = Math.max(1, fbRot ? frameW : frameH);
        int[] standDims = measureMaxSpriteDims(standingFramesJson, fbW, fbH);
        int[] walkDims = measureMaxSpriteDims(walkingFramesJson, fbW, fbH);
        int[] sleepDims = measureMaxSpriteDims(sleepingFramesJson, fbW, fbH);
        int[] eatDims = measureMaxSpriteDims(eatingFramesJson, fbW, fbH);
        int[] faintDims = measureMaxSpriteDims(lastDimFaintJson, fbW, fbH);

        int awakeMaxW = Math.max(stageWidth > 0 ? stageWidth : fbW, Math.max(Math.max(standDims[0], walkDims[0]), eatDims[0]));
        int awakeMaxH = Math.max(stageHeight > 0 ? stageHeight : fbH, Math.max(Math.max(standDims[1], walkDims[1]), eatDims[1]));
        int sleepMaxW = Math.max(stageWidth > 0 ? stageWidth : fbW, Math.max(sleepDims[0], faintDims[0]));
        int sleepMaxH = Math.max(stageHeight > 0 ? stageHeight : fbH, Math.max(sleepDims[1], faintDims[1]));

        int maxAllW = Math.max(awakeMaxW, sleepMaxW);
        int maxAllH = Math.max(awakeMaxH, sleepMaxH);
        double userScale = Math.max(0.45, Math.min(1.35, overlayScale));
        double baseScale = lastDimIs2D
            ? Math.min(3.8, Math.min(56.0 / Math.max(1, maxAllW), 56.0 / Math.max(1, maxAllH)))
            : Math.min(1.22, Math.min(168.0 / Math.max(1, maxAllW), 152.0 / Math.max(1, maxAllH)));
        double scale = baseScale * userScale;
        double padFactor = Math.max(0.65, userScale);
        int maxWinW = (int) Math.round(198 * Math.max(1.0, userScale));
        int maxWinH = (int) Math.round(184 * Math.max(1.0, userScale));

        awakeViewW = dpToPx(Math.max(42, Math.min(maxWinW, (int) Math.ceil(awakeMaxW * scale) + (int) Math.round(34 * padFactor))));
        awakeViewH = dpToPx(Math.max(38, Math.min(maxWinH, (int) Math.ceil(awakeMaxH * scale) + (int) Math.round(20 * padFactor))));
        sleepViewW = dpToPx(Math.max(38, Math.min(maxWinW, (int) Math.ceil(sleepMaxW * scale) + (int) Math.round(12 * padFactor))));
        sleepViewH = dpToPx(Math.max(38, Math.min(maxWinH, (int) Math.ceil(sleepMaxH * scale) + (int) Math.round(22 * padFactor))));
    }

    private void applyWindowDimensionsForSleepState(boolean sleeping) {
        if (invasionActive) return;
        int targetW = sleeping ? sleepViewW : awakeViewW;
        int targetH = sleeping ? sleepViewH : awakeViewH;
        if (targetW <= 0 || targetH <= 0) return;
        if (targetW == viewW && targetH == viewH) return;

        float oldCenterX = posX + viewW * 0.5f;
        float oldFootY = getFootYForTopY(posY);
        viewW = targetW;
        viewH = targetH;
        if (params != null && floatingView != null) {
            params.width = viewW;
            params.height = viewH;
            posX = Math.max(-dpToPx(4), Math.min(Math.max(0, screenW - viewW + dpToPx(4)), oldCenterX - viewW * 0.5f));
            if (isFlyingPet || petState == PetState.OFF_SCREEN) {
                posY = Math.max(0, oldFootY - (viewH - footOffsetPx) - topSystemOffsetPx);
            } else {
                currentRowIndex = Math.max(0, Math.min(currentRowIndex, rowYs.length - 1));
                posY = getTopYForFootY(rowYs[currentRowIndex]);
            }
            applyWindowPosition();
        }
    }

    private void loadWebViewFromFields(
        String rawSpriteUrl,
        int sheetWidth,
        int sheetHeight,
        int stageWidth,
        int stageHeight,
        int groundOffset,
        int frameX,
        int frameY,
        int frameW,
        int frameH,
        int frameRotate,
        String standingFramesJson,
        String walkingFramesJson,
        String sleepingFramesJson,
        String eatingFramesJson,
        String quotesJson,
        String evolvedMessage,
        boolean initialIsSleeping
    ) {
        loadWebViewFromFields(
            rawSpriteUrl,
            sheetWidth,
            sheetHeight,
            stageWidth,
            stageHeight,
            groundOffset,
            frameX,
            frameY,
            frameW,
            frameH,
            frameRotate,
            standingFramesJson,
            walkingFramesJson,
            sleepingFramesJson,
            eatingFramesJson,
            quotesJson,
            evolvedMessage,
            initialIsSleeping,
            false,
            facingRight
        );
    }

    private void loadWebViewFromFields(
        String rawSpriteUrl,
        int sheetWidth,
        int sheetHeight,
        int stageWidth,
        int stageHeight,
        int groundOffset,
        int frameX,
        int frameY,
        int frameW,
        int frameH,
        int frameRotate,
        String standingFramesJson,
        String walkingFramesJson,
        String sleepingFramesJson,
        String eatingFramesJson,
        String quotesJson,
        String evolvedMessage,
        boolean initialIsSleeping,
        boolean initialIsWalking,
        boolean initialFacingRight
    ) {
        String relSpriteUrl = rawSpriteUrl != null ? rawSpriteUrl : "assets/digidestined/agumon.webp";
        if (relSpriteUrl.startsWith("file:///android_asset/public/")) {
            relSpriteUrl = relSpriteUrl.substring("file:///android_asset/public/".length());
        } else if (relSpriteUrl.startsWith("/")) {
            relSpriteUrl = relSpriteUrl.substring(1);
        }
        if (relSpriteUrl.contains("assets/digidestined/") && relSpriteUrl.endsWith(".png")) {
            relSpriteUrl = relSpriteUrl.substring(0, relSpriteUrl.length() - 4) + ".webp";
        }
        lastDimIs2D = (relSpriteUrl.contains("2D Sprites") || relSpriteUrl.contains("2D%20Sprites"));
        computeSpriteWindowDimensions(
            stageWidth,
            stageHeight,
            frameW,
            frameH,
            frameRotate,
            standingFramesJson,
            walkingFramesJson,
            sleepingFramesJson,
            eatingFramesJson
        );
        applyWindowDimensionsForSleepState(initialIsSleeping || isPetUnconscious);
        String absSpriteUrl = "file:///android_asset/public/" + relSpriteUrl;

        String safeEvoJs = (evolvedMessage != null && !evolvedMessage.isEmpty())
            ? "'" + evolvedMessage.replace("\\", "\\\\").replace("'", "\\'").replace("\n", " ") + "'"
            : "''";

        String html = "<!DOCTYPE html><html><head><meta name='viewport' content='width=device-width, initial-scale=1.0'>" +
            "<style>" +
            "html, body { margin:0; padding:0; background:transparent; overflow:hidden; width:100%; height:100%; user-select:none; -webkit-user-select:none; pointer-events:none; font-family:sans-serif; }" +
            "#stage { position:relative; width:100%; height:100%; overflow:visible; }" +
            "#bubble { position:absolute; bottom:calc(100% - 8px); left:50%; transform:translateX(-50%) scale(0); opacity:0; max-width:130px; background:rgba(255,255,255,0.96); color:#0f172a; border:2px solid #0f172a; border-radius:11px; padding:3px 7px; font-size:8.5px; font-weight:bold; font-family:monospace; text-align:center; box-shadow:0 4px 10px rgba(0,0,0,0.45); transition:transform 0.22s cubic-bezier(0.175,0.885,0.32,1.275), opacity 0.18s ease; z-index:1; pointer-events:none; white-space:normal; line-height:1.25; }" +
            "#bubble.show { transform:translateX(-50%) scale(1); opacity:1; }" +
            "#bubble::after { content:''; position:absolute; bottom:-5px; left:50%; transform:translateX(-50%); width:0; height:0; border-left:4px solid transparent; border-right:4px solid transparent; border-top:5px solid #ffffff; }" +
            "#bubble::before { content:''; position:absolute; bottom:-7px; left:50%; transform:translateX(-50%); width:0; height:0; border-left:5px solid transparent; border-right:5px solid transparent; border-top:6px solid #0f172a; z-index:-1; }" +
            "#petWrap { position:absolute; bottom:6px; left:50%; transform:translateX(-50%); display:flex; flex-direction:column; align-items:center; overflow:visible; transition:left 0.2s ease-out, transform 0.14s ease-out; }" +
            "#stage.invading #petWrap { left:26%; }" +
            "#stage.invading #petWrap.inv-lunge { transform:translateX(calc(-50% + 18px)); }" +
            "#stage.invading #petWrap.inv-hurt #spriteBox { filter:brightness(2.2) saturate(2); }" +
            "#enemyWrap { display:none; position:absolute; bottom:6px; left:74%; transform:translateX(-50%); flex-direction:column; align-items:center; overflow:visible; transition:transform 0.14s ease-out; pointer-events:none; }" +
            "#stage.invading #enemyWrap { display:flex; }" +
            "#enemyWrap.inv-lunge { transform:translateX(calc(-50% - 18px)); }" +
            "#enemyWrap.inv-hurt #enemySpriteBox { filter:brightness(2.2) saturate(2); }" +
            "#enemyAura { display:none; position:absolute; inset:-10px; border-radius:999px; background:radial-gradient(circle, rgba(217,70,239,0.58) 0%, rgba(168,85,247,0.22) 55%, rgba(0,0,0,0) 75%); z-index:4; pointer-events:none; }" +
            "#enemyWrap.boss #enemyAura { display:block; animation:eatAuraPulse 1.0s ease-in-out infinite; }" +
            "#enemySpriteBox { position:relative; overflow:visible; z-index:10; transform:scaleX(-1); }" +
            "#enemyFrameClip { position:relative; overflow:hidden; }" +
            "#enemyInnerBox { position:absolute; top:50%; left:50%; transform-origin:center center; overflow:hidden; }" +
            "#enemySheetImg { position:absolute; max-width:none; image-rendering:pixelated; }" +
            "#enemyShadow { width:22px; height:4px; background:rgba(0,0,0,0.35); border-radius:50%; margin-top:1px; z-index:10; }" +
            "#evoAura { display:none; position:absolute; inset:-14px; border-radius:999px; background:radial-gradient(circle, rgba(250,204,21,0.85) 0%, rgba(56,189,248,0.45) 55%, rgba(255,255,255,0) 75%); z-index:5; pointer-events:none; }" +
            "#petWrap.evolving #evoAura { display:block; animation:evoBurst 1.3s ease-out forwards; }" +
            "#petWrap.evolving #spriteBox { animation:evoFlash 1.3s ease-in-out; }" +
            "@keyframes evoBurst { 0% { transform:scale(0.4); opacity:0; } 30% { transform:scale(1.45); opacity:1; } 100% { transform:scale(1.9); opacity:0; } }" +
            "@keyframes evoFlash { 0%, 100% { opacity:1; transform:scale(1); } 25% { opacity:0.92; transform:scale(1.18); } 60% { opacity:1; transform:scale(1.08); } }" +
            "#eatAura { display:none; position:absolute; inset:-6px; border-radius:999px; background:radial-gradient(circle, rgba(251,191,36,0.34) 0%, rgba(251,191,36,0) 70%); z-index:4; pointer-events:none; }" +
            "#petWrap.eating #eatAura { display:block; animation:eatAuraPulse 0.9s ease-in-out infinite; }" +
            "#petWrap.eating #frameClip { transform-origin:bottom center; animation:eatChompMotion 0.44s ease-in-out infinite; }" +
            "@keyframes eatAuraPulse { 0%, 100% { transform:scale(0.95); opacity:0.65; } 50% { transform:scale(1.08); opacity:1; } }" +
            "@keyframes eatChompMotion { 0%, 100% { transform:translate(0px, 0px) scale(1, 1); } 45% { transform:translate(2px, 1px) scale(1.05, 0.94); } }" +
            "#eatPropWrap { display:none; position:absolute; right:-15px; top:50%; transform:translateY(-50%); z-index:26; pointer-events:none; }" +
            "#petWrap.eating #eatPropWrap { display:flex; align-items:center; justify-content:center; animation:eatFoodBob 0.42s ease-in-out infinite; }" +
            "@keyframes eatFoodBob { 0%, 100% { transform:translateY(-50%) scale(1) rotate(0deg); } 50% { transform:translateY(-56%) scale(1.1) rotate(-12deg); } }" +
            ".eat-crumb { position:absolute; width:4px; height:4px; border:1px solid #0f172a; border-radius:1px; opacity:0; pointer-events:none; }" +
            "#eatCrumb1 { background:#fcd34d; top:0px; left:2px; }" +
            "#eatCrumb2 { background:#fb7185; bottom:1px; left:4px; }" +
            "#eatPropWrap.bite #eatCrumb1 { animation:crumbFly1 0.38s ease-out forwards; }" +
            "#eatPropWrap.bite #eatCrumb2 { animation:crumbFly2 0.38s ease-out forwards; }" +
            "@keyframes crumbFly1 { 0% { transform:translate(0,0) scale(1); opacity:1; } 100% { transform:translate(-10px,-11px) scale(0.45); opacity:0; } }" +
            "@keyframes crumbFly2 { 0% { transform:translate(2px,2px) scale(1); opacity:1; } 100% { transform:translate(-6px,10px) scale(0.45); opacity:0; } }" +
            "#eatNomBadge { display:none; position:absolute; top:-14px; left:-10px; font-family:monospace; font-size:9px; font-weight:900; color:#fde047; text-shadow:0 1px 2px rgba(0,0,0,0.95); white-space:nowrap; pointer-events:none; }" +
            "#eatPropWrap.nom #eatNomBadge { display:block; animation:nomPop 0.44s ease-out forwards; }" +
            "@keyframes nomPop { 0% { opacity:0; transform:translateY(3px) scale(0.65); } 35% { opacity:1; transform:translateY(-6px) scale(1.08); } 100% { opacity:0; transform:translateY(-14px) scale(0.95); } }" +
            "#sleepBadge { display:none; position:absolute; top:-12px; right:2px; z-index:22; color:#67e8f9; font-family:monospace; font-weight:900; font-size:12px; text-shadow:0 1px 4px rgba(15,23,42,0.95), 0 0 8px rgba(56,189,248,0.7); pointer-events:none; }" +
            "#petWrap.sleeping #sleepBadge { display:block; animation:zzzFloat 1.8s ease-out infinite; }" +
            "#petWrap.sleeping #spriteBox { opacity:0.88; }" +
            "#petWrap.sleeping #frameClip { transform-origin:bottom center; animation:sleepBreathe 2.6s ease-in-out infinite; }" +
            "@keyframes sleepBreathe { 0%, 100% { transform:scale(1, 1); } 50% { transform:scale(1.035, 1.045); } }" +
            "@keyframes zzzFloat { 0% { transform:translate(0px, 2px) scale(0.85); opacity:0; } 35% { opacity:1; } 100% { transform:translate(8px, -14px) scale(1.1); opacity:0; } }" +
            "#koBadge { display:none; position:absolute; top:-13px; left:50%; transform:translateX(-50%); z-index:25; background:rgba(76,5,25,0.95); border:1px solid #fb7185; border-radius:999px; padding:1px 5px; font-family:monospace; font-size:8px; font-weight:900; color:#fecdd3; white-space:nowrap; pointer-events:none; }" +
            "#petWrap.unconscious #koBadge { display:block; }" +
            "#petWrap.unconscious #spriteBox { opacity:0.86; filter:grayscale(0.5); }" +
            "#invProjectile { display:none; position:absolute; top:52%; left:26%; width:42px; height:28px; transform:translate(-50%,-50%); z-index:28; pointer-events:none; image-rendering:pixelated; }" +
            "#invImpact { display:none; position:absolute; top:52%; left:74%; width:38px; height:38px; transform:translate(-50%,-50%); z-index:29; pointer-events:none; image-rendering:pixelated; }" +
            "#carryBadge { display:none; position:absolute; top:-12px; right:-4px; z-index:20; background:#1e1b4b; border:1.5px solid #fbbf24; border-radius:8px; padding:2px; box-shadow:0 2px 6px rgba(0,0,0,0.5); }" +
            "#carryBadge.show { display:block; }" +
            "#moodBadge { display:none; position:absolute; top:-16px; left:50%; transform:translateX(-50%); z-index:24; pointer-events:none; }" +
            "#moodBadge.show { display:block; animation:moodPop 2.2s ease-out forwards; }" +
            "#moodInner { display:inline-block; font-size:12px; line-height:1; }" +
            "@keyframes moodPop { 0% { opacity:0; transform:translateX(-50%) translateY(4px) scale(0.7); } 20% { opacity:1; transform:translateX(-50%) translateY(-2px) scale(1.1); } 80% { opacity:0.95; transform:translateX(-50%) translateY(-7px) scale(1); } 100% { opacity:0; transform:translateX(-50%) translateY(-11px) scale(0.85); } }" +
            "#spriteBox { position:relative; overflow:visible; z-index:10; }" +
            "#frameClip { position:relative; overflow:hidden; }" +
            "#innerBox { position:absolute; top:50%; left:50%; transform-origin:center center; overflow:hidden; }" +
            "#sheetImg { position:absolute; max-width:none; image-rendering:pixelated; }" +
            "#shadow { width:22px; height:4px; background:rgba(0,0,0,0.35); border-radius:50%; margin-top:1px; z-index:10; }" +
            "@keyframes hopAnim { 0%, 100% { transform: translateX(-50%) translateY(0); } 50% { transform: translateX(-50%) translateY(-9px); } }" +
            ".hopping { animation: hopAnim 0.3s ease-in-out; }" +
            "</style></head><body>" +
            "<div id='stage'>" +
            "  <div id='invProjectile'></div>" +
            "  <div id='invImpact'></div>" +
            "  <div id='petWrap'>" +
            "    <div id='evoAura'></div>" +
            "    <div id='eatAura'></div>" +
            "    <div id='bubble'>Ready!</div>" +
            "    <div id='sleepBadge'>Zzz...</div>" +
            "    <div id='koBadge'>KO · MED</div>" +
            "    <div id='carryBadge'>" +
            "      <svg viewBox='0 0 16 16' width='16' height='16' shape-rendering='crispEdges'>" +
            "        <rect x='2' y='2' width='2' height='2' fill='#18181b'/>" +
            "        <rect x='1' y='3' width='3' height='2' fill='#fef3c7'/>" +
            "        <rect x='4' y='4' width='8' height='8' fill='#b45309'/>" +
            "        <rect x='5' y='5' width='5' height='5' fill='#ea580c'/>" +
            "        <rect x='6' y='6' width='2' height='2' fill='#fdba74'/>" +
            "        <rect x='12' y='11' width='3' height='2' fill='#fef3c7'/>" +
            "      </svg>" +
            "    </div>" +
            "    <div id='spriteBox'>" +
            "      <div id='moodBadge'><span id='moodInner'></span></div>" +
            "      <div id='eatPropWrap'>" +
            "        <svg id='eatMeatSvg' viewBox='0 0 16 16' width='22' height='22' shape-rendering='crispEdges'>" +
            "          <rect x='1' y='6' width='3' height='4' fill='#fef3c7'/>" +
            "          <rect x='0' y='5' width='2' height='2' fill='#fef3c7'/>" +
            "          <rect x='0' y='9' width='2' height='2' fill='#fef3c7'/>" +
            "          <rect x='4' y='3' width='9' height='10' rx='2' fill='#9a3412'/>" +
            "          <rect x='5' y='4' width='7' height='8' fill='#ea580c'/>" +
            "          <rect x='6' y='5' width='3' height='3' fill='#fdba74'/>" +
            "          <rect x='12' y='6' width='3' height='4' fill='#fef3c7'/>" +
            "        </svg>" +
            "        <svg id='eatSirloinSvg' style='display:none' viewBox='0 0 16 16' width='22' height='22' shape-rendering='crispEdges'>" +
            "          <rect x='2' y='5' width='12' height='7' fill='#7f1d1d'/>" +
            "          <rect x='3' y='4' width='10' height='7' fill='#dc2626'/>" +
            "          <rect x='4' y='5' width='4' height='2' fill='#fecaca'/>" +
            "          <rect x='9' y='6' width='3' height='3' fill='#f87171'/>" +
            "          <rect x='5' y='8' width='5' height='2' fill='#fef3c7'/>" +
            "        </svg>" +
            "        <svg id='eatMushroomSvg' style='display:none' viewBox='0 0 16 16' width='21' height='21' shape-rendering='crispEdges'>" +
            "          <rect x='3' y='3' width='10' height='6' fill='#334155'/>" +
            "          <rect x='2' y='5' width='12' height='4' fill='#475569'/>" +
            "          <rect x='4' y='4' width='2' height='2' fill='#cbd5e1'/>" +
            "          <rect x='9' y='5' width='2' height='2' fill='#94a3b8'/>" +
            "          <rect x='6' y='9' width='4' height='5' fill='#e2e8f0'/>" +
            "          <rect x='7' y='9' width='2' height='5' fill='#cbd5e1'/>" +
            "        </svg>" +
            "        <svg id='eatBerrySvg' style='display:none' viewBox='0 0 16 16' width='20' height='20' shape-rendering='crispEdges'>" +
            "          <rect x='6' y='2' width='4' height='2' fill='#16a34a'/>" +
            "          <rect x='4' y='4' width='8' height='8' fill='#be123c'/>" +
            "          <rect x='3' y='5' width='10' height='6' fill='#f43f5e'/>" +
            "          <rect x='5' y='6' width='2' height='2' fill='#fecdd3'/>" +
            "          <rect x='9' y='8' width='2' height='2' fill='#fda4af'/>" +
            "        </svg>" +
            "        <svg id='eatCarrotSvg' style='display:none' viewBox='0 0 16 16' width='21' height='21' shape-rendering='crispEdges'>" +
            "          <rect x='10' y='2' width='2' height='3' fill='#16a34a'/>" +
            "          <rect x='12' y='3' width='2' height='2' fill='#4ade80'/>" +
            "          <rect x='9' y='4' width='2' height='2' fill='#22c55e'/>" +
            "          <rect x='7' y='5' width='5' height='4' fill='#ea580c'/>" +
            "          <rect x='5' y='7' width='5' height='4' fill='#f97316'/>" +
            "          <rect x='3' y='9' width='4' height='4' fill='#f97316'/>" +
            "          <rect x='2' y='11' width='3' height='3' fill='#c2410c'/>" +
            "          <rect x='7' y='6' width='2' height='2' fill='#fdba74'/>" +
            "          <rect x='5' y='8' width='2' height='1' fill='#fed7aa'/>" +
            "        </svg>" +
            "        <svg id='eatBroccoliSvg' style='display:none' viewBox='0 0 16 16' width='21' height='21' shape-rendering='crispEdges'>" +
            "          <rect x='6' y='9' width='4' height='5' fill='#86efac'/>" +
            "          <rect x='8' y='9' width='2' height='5' fill='#22c55e'/>" +
            "          <rect x='3' y='4' width='10' height='6' fill='#166534'/>" +
            "          <rect x='2' y='5' width='12' height='4' fill='#15803d'/>" +
            "          <rect x='4' y='3' width='8' height='5' fill='#22c55e'/>" +
            "          <rect x='5' y='4' width='2' height='2' fill='#86efac'/>" +
            "          <rect x='9' y='4' width='2' height='2' fill='#4ade80'/>" +
            "        </svg>" +
            "        <svg id='eatBananaSvg' style='display:none' viewBox='0 0 16 16' width='21' height='21' shape-rendering='crispEdges'>" +
            "          <rect x='11' y='2' width='2' height='2' fill='#78350f'/>" +
            "          <rect x='10' y='4' width='3' height='3' fill='#eab308'/>" +
            "          <rect x='8' y='6' width='4' height='4' fill='#facc15'/>" +
            "          <rect x='5' y='9' width='5' height='4' fill='#facc15'/>" +
            "          <rect x='3' y='10' width='3' height='3' fill='#eab308'/>" +
            "          <rect x='2' y='11' width='2' height='2' fill='#78350f'/>" +
            "          <rect x='7' y='7' width='3' height='2' fill='#fef08a'/>" +
            "        </svg>" +
            "        <svg id='eatMelonSvg' style='display:none' viewBox='0 0 16 16' width='21' height='21' shape-rendering='crispEdges'>" +
            "          <rect x='2' y='9' width='12' height='4' fill='#15803d'/>" +
            "          <rect x='3' y='8' width='10' height='2' fill='#bbf7d0'/>" +
            "          <rect x='3' y='5' width='10' height='4' fill='#f43f5e'/>" +
            "          <rect x='5' y='3' width='6' height='3' fill='#fb7185'/>" +
            "          <rect x='6' y='6' width='1' height='1' fill='#1e293b'/>" +
            "          <rect x='9' y='6' width='1' height='1' fill='#1e293b'/>" +
            "          <rect x='7' y='4' width='1' height='1' fill='#1e293b'/>" +
            "        </svg>" +
            "        <svg id='eatFishSvg' style='display:none' viewBox='0 0 16 16' width='22' height='22' shape-rendering='crispEdges'>" +
            "          <rect x='11' y='5' width='3' height='2' fill='#0284c7'/>" +
            "          <rect x='12' y='7' width='2' height='2' fill='#0369a1'/>" +
            "          <rect x='11' y='9' width='3' height='2' fill='#0284c7'/>" +
            "          <rect x='3' y='5' width='9' height='6' fill='#0284c7'/>" +
            "          <rect x='2' y='6' width='10' height='4' fill='#38bdf8'/>" +
            "          <rect x='4' y='8' width='6' height='2' fill='#e0f2fe'/>" +
            "          <rect x='4' y='6' width='1' height='1' fill='#0f172a'/>" +
            "          <rect x='6' y='4' width='3' height='1' fill='#0369a1'/>" +
            "        </svg>" +
            "        <svg id='eatVitSvg' style='display:none' viewBox='0 0 16 16' width='20' height='20' shape-rendering='crispEdges'>" +
            "          <rect x='3' y='5' width='5' height='6' fill='#ef4444'/>" +
            "          <rect x='4' y='6' width='2' height='2' fill='#fca5a5'/>" +
            "          <rect x='8' y='5' width='5' height='6' fill='#38bdf8'/>" +
            "          <rect x='9' y='6' width='2' height='2' fill='#e0f2fe'/>" +
            "        </svg>" +
            "        <span id='eatCrumb1' class='eat-crumb'></span>" +
            "        <span id='eatCrumb2' class='eat-crumb'></span>" +
            "        <span id='eatNomBadge'><span id='eatNomInner'>NOM!</span></span>" +
            "      </div>" +
            "      <div id='frameClip'>" +
            "        <div id='innerBox'>" +
            "          <img id='sheetImg' src='" + relSpriteUrl + "' onerror=\"if(this.getAttribute('data-tried')!=='1'){this.setAttribute('data-tried','1');this.src='" + absSpriteUrl + "';}\" />" +
            "        </div>" +
            "      </div>" +
            "    </div>" +
            "    <div id='shadow'></div>" +
            "  </div>" +
            "  <div id='enemyWrap'>" +
            "    <div id='enemyAura'></div>" +
            "    <div id='enemySpriteBox'>" +
            "      <div id='enemyFrameClip'>" +
            "        <div id='enemyInnerBox'>" +
            "          <img id='enemySheetImg' src=''/>" +
            "        </div>" +
            "      </div>" +
            "    </div>" +
            "    <div id='enemyShadow'></div>" +
            "  </div>" +
            "</div>" +
            "<script>" +
            "var sheetW = " + sheetWidth + ";" +
            "var sheetH = " + sheetHeight + ";" +
            "var stageBoxW = " + stageWidth + ";" +
            "var stageBoxH = " + stageHeight + ";" +
            "var groundOffset = " + groundOffset + ";" +
            "var fallbackFrame = { x: " + frameX + ", y: " + frameY + ", w: " + frameW + ", h: " + frameH + ", rotate: " + frameRotate + " };" +
            "var initialEvoMsg = " + safeEvoJs + ";" +
            "var isSleeping = " + (initialIsSleeping ? "true" : "false") + ";" +
            "var isUnconscious = " + (isPetUnconscious ? "true" : "false") + ";" +
            "var standingFrames = [];" +
            "var walkingFrames = [];" +
            "var sleepingFrames = [];" +
            "var eatingFrames = [];" +
            "var faintFrames = [];" +
            "var quotes = [];" +
            "try { standingFrames = " + standingFramesJson + "; } catch(e){}" +
            "try { walkingFrames = " + walkingFramesJson + "; } catch(e){}" +
            "try { sleepingFrames = " + sleepingFramesJson + "; } catch(e){}" +
            "try { eatingFrames = " + eatingFramesJson + "; } catch(e){}" +
            "try { faintFrames = " + (lastDimFaintJson != null && !lastDimFaintJson.isEmpty() ? lastDimFaintJson : "[]") + "; } catch(e){}" +
            "try { quotes = " + quotesJson + "; } catch(e){}" +
            "if (!standingFrames || standingFrames.length === 0) standingFrames = [fallbackFrame];" +
            "if (!walkingFrames || walkingFrames.length === 0) walkingFrames = standingFrames;" +
            "if (!sleepingFrames || sleepingFrames.length === 0) sleepingFrames = standingFrames;" +
            "if (!eatingFrames || eatingFrames.length === 0) eatingFrames = standingFrames;" +
            "if (!faintFrames || faintFrames.length === 0) faintFrames = sleepingFrames;" +
            "if (!quotes || quotes.length === 0) quotes = ['Exploring your home screen!', 'Ready to train!', 'Together forever, Tamer!'];" +

            "var petWrap = document.getElementById('petWrap');" +
            "var spriteBox = document.getElementById('spriteBox');" +
            "var frameClip = document.getElementById('frameClip');" +
            "var innerBox = document.getElementById('innerBox');" +
            "var sheetImg = document.getElementById('sheetImg');" +
            "var stageEl = document.getElementById('stage');" +
            "var enemyWrap = document.getElementById('enemyWrap');" +
            "var enemySpriteBox = document.getElementById('enemySpriteBox');" +
            "var enemyFrameClip = document.getElementById('enemyFrameClip');" +
            "var enemyInnerBox = document.getElementById('enemyInnerBox');" +
            "var enemySheetImg = document.getElementById('enemySheetImg');" +
            "var bubble = document.getElementById('bubble');" +
            "var carryBadge = document.getElementById('carryBadge');" +
            "var moodBadge = document.getElementById('moodBadge');" +
            "var moodInner = document.getElementById('moodInner');" +
            "var eatPropWrap = document.getElementById('eatPropWrap');" +
            "var eatMeatSvg = document.getElementById('eatMeatSvg');" +
            "var eatSirloinSvg = document.getElementById('eatSirloinSvg');" +
            "var eatMushroomSvg = document.getElementById('eatMushroomSvg');" +
            "var eatBerrySvg = document.getElementById('eatBerrySvg');" +
            "var eatCarrotSvg = document.getElementById('eatCarrotSvg');" +
            "var eatBroccoliSvg = document.getElementById('eatBroccoliSvg');" +
            "var eatBananaSvg = document.getElementById('eatBananaSvg');" +
            "var eatMelonSvg = document.getElementById('eatMelonSvg');" +
            "var eatFishSvg = document.getElementById('eatFishSvg');" +
            "var eatVitSvg = document.getElementById('eatVitSvg');" +
            "var eatNomInner = document.getElementById('eatNomInner');" +
            "var moodHunger = " + petHunger + ";" +
            "var moodHappiness = " + petHappiness + ";" +
            "var moodSuppressed = " + (hudVisible ? "true" : "false") + ";" +

            "var maxSpriteW = Math.max(stageBoxW || 0, fallbackFrame.w || 48);" +
            "var maxSpriteH = Math.max(stageBoxH || 0, fallbackFrame.h || 48);" +
            "var allPoseLists = [standingFrames, walkingFrames, sleepingFrames, eatingFrames, faintFrames];" +
            "for (var li = 0; li < allPoseLists.length; li++) {" +
            "  var plist = allPoseLists[li];" +
            "  for (var fi = 0; fi < plist.length; fi++) {" +
            "    var pf = plist[fi];" +
            "    if (!pf) continue;" +
            "    var pr = (pf.rotate === 90 || pf.rotate === -90 || pf.rotate === 270);" +
            "    var pw = pr ? pf.h : pf.w;" +
            "    var ph = pr ? pf.w : pf.h;" +
            "    if (pw > maxSpriteW) maxSpriteW = pw;" +
            "    if (ph > maxSpriteH) maxSpriteH = ph;" +
            "  }" +
            "}" +
            "var isPet2D = " + (lastDimIs2D ? "true" : "false") + ";" +
            "var baseScale = isPet2D ? Math.min(3.8, 56 / Math.max(1, maxSpriteW), 56 / Math.max(1, maxSpriteH)) : Math.min(1.22, 168 / Math.max(1, maxSpriteW), 152 / Math.max(1, maxSpriteH));" +
            "var userOverlayScale = " + Math.max(0.45f, Math.min(1.35f, overlayScale)) + ";" +
            "var scale = baseScale * userOverlayScale;" +
            "var facingRight = " + (initialFacingRight ? "true" : "false") + ";" +
            "var isWalking = " + (initialIsWalking ? "true" : "false") + ";" +
            "var isEating = false;" +
            "var activeEatItem = 'meat';" +
            "var walkFrameIdx = 0;" +
            "var standFrameIdx = 0;" +
            "var eatFrameIdx = 0;" +
            "var eatBeat = 0;" +
            "var lastEatFrameAt = 0;" +
            "var lastEatBeatAt = 0;" +
            "var sleepFrameIdx = isSleeping ? Math.max(0, sleepingFrames.length - 1) : 0;" +
            "var faintFrameIdx = isUnconscious ? Math.max(0, faintFrames.length - 1) : 0;" +
            "var faintTick = 0;" +
            "var bubbleTimeout = null;" +

            "function renderFrame(frame) {" +
            "  if (!frame) return;" +
            "  if (frame.sheetPath) {" +
            "    var sp = frame.sheetPath;" +
            "    if (sp.indexOf('android_asset/public/') !== -1) sp = sp.substring(sp.indexOf('android_asset/public/') + 21);" +
            "    if (sp.startsWith('/')) sp = sp.substring(1);" +
            "    if (sheetImg.getAttribute('data-src') !== sp) {" +
            "      sheetImg.setAttribute('data-src', sp);" +
            "      sheetImg.src = sp;" +
            "    }" +
            "  }" +
            "  var rot = frame.rotate || 0;" +
            "  var isRot = (rot === 90 || rot === -90 || rot === 270);" +
            "  var uw = (isRot ? frame.h : frame.w);" +
            "  var uh = (isRot ? frame.w : frame.h);" +
            "  var dw = uw * scale;" +
            "  var dh = uh * scale;" +
            "  var isRestingPose = (isSleeping || isUnconscious);" +
            "  if (stageBoxW > 0 && stageBoxH > 0) {" +
            "    var effBoxW = isRestingPose ? Math.max(stageBoxW, uw) : stageBoxW;" +
            "    var effBoxH = isRestingPose ? Math.max(stageBoxH, uh) : stageBoxH;" +
            "    var rawOy = (frame.offsetY || 0) + groundOffset;" +
            "    var effOx = isRestingPose ? ((effBoxW - uw) * 0.5) : (frame.offsetX || 0);" +
            "    var effOy = isRestingPose ? Math.max(0, Math.min(rawOy, Math.max(0, effBoxH - uh))) : rawOy;" +
            "    spriteBox.style.width = (effBoxW * scale) + 'px';" +
            "    spriteBox.style.height = (effBoxH * scale) + 'px';" +
            "    spriteBox.style.transform = 'scaleX(' + (facingRight ? 1 : -1) + ')';" +
            "    frameClip.style.position = 'absolute';" +
            "    frameClip.style.left = (effOx * scale) + 'px';" +
            "    frameClip.style.top = (effOy * scale) + 'px';" +
            "    frameClip.style.width = dw + 'px';" +
            "    frameClip.style.height = dh + 'px';" +
            "  } else {" +
            "    var effOffset = isRestingPose ? 0 : (((frame.offsetY || 0) + groundOffset) * scale);" +
            "    spriteBox.style.width = dw + 'px';" +
            "    spriteBox.style.height = dh + 'px';" +
            "    spriteBox.style.transform = 'translateY(' + effOffset + 'px) scaleX(' + (facingRight ? 1 : -1) + ')';" +
            "    frameClip.style.position = 'relative';" +
            "    frameClip.style.left = '0px';" +
            "    frameClip.style.top = '0px';" +
            "    frameClip.style.width = dw + 'px';" +
            "    frameClip.style.height = dh + 'px';" +
            "  }" +
            "  innerBox.style.width = (frame.w * scale) + 'px';" +
            "  innerBox.style.height = (frame.h * scale) + 'px';" +
            "  innerBox.style.transform = 'translate(-50%, -50%) ' + (rot ? 'rotate(' + rot + 'deg) ' : '') + (isPet2D ? 'scaleX(-1)' : '');" +
            "  var curSheetW = (frame.sheetWidth || sheetW) * scale;" +
            "  var curSheetH = (frame.sheetHeight || sheetH) * scale;" +
            "  sheetImg.style.width = curSheetW + 'px';" +
            "  sheetImg.style.height = curSheetH + 'px';" +
            "  sheetImg.style.left = '-' + (frame.x * scale) + 'px';" +
            "  sheetImg.style.top = '-' + (frame.y * scale) + 'px';" +
            "}" +

            "function showSpeech(text, ms) {" +
            "  if (!text) text = quotes[Math.floor(Math.random() * quotes.length)];" +
            "  var dur = Math.max(ms || 3800, Math.min(8500, 2600 + String(text).length * 42));" +
            "  var rect = spriteBox ? spriteBox.getBoundingClientRect() : null;" +
            "  var sh = rect && rect.height ? Math.round(rect.height) : 58;" +
            "  if (window.NativeBubbleBridge && window.NativeBubbleBridge.showBubble) {" +
            "    bubble.classList.remove('show');" +
            "    window.NativeBubbleBridge.showBubble(String(text), Math.round(dur), sh);" +
            "    return;" +
            "  }" +
            "  bubble.innerText = text;" +
            "  bubble.classList.add('show');" +
            "  if (bubbleTimeout) clearTimeout(bubbleTimeout);" +
            "  bubbleTimeout = setTimeout(function() { bubble.classList.remove('show'); }, dur);" +
            "}" +

            "function playEvolutionEffect(msg) {" +
            "  petWrap.classList.remove('evolving');" +
            "  void petWrap.offsetWidth;" +
            "  petWrap.classList.add('evolving');" +
            "  showSpeech(msg, 4800);" +
            "  setTimeout(function() { petWrap.classList.remove('evolving'); }, 1400);" +
            "}" +

            "window.onPetTapped = function() {" +
            "  if (isSleeping) {" +
            "    showSpeech('Zzz... sleeping soundly...', 2400);" +
            "    return;" +
            "  }" +
            "  showSpeech();" +
            "  petWrap.classList.remove('hopping');" +
            "  void petWrap.offsetWidth;" +
            "  petWrap.classList.add('hopping');" +
            "};" +

            "function updateEatPropVisuals(beat) {" +
            "  if (!eatPropWrap) return;" +
            "  if (eatMeatSvg) eatMeatSvg.style.display = (activeEatItem === 'meat') ? 'block' : 'none';" +
            "  if (eatSirloinSvg) eatSirloinSvg.style.display = (activeEatItem === 'sirloin') ? 'block' : 'none';" +
            "  if (eatMushroomSvg) eatMushroomSvg.style.display = (activeEatItem === 'mushroom') ? 'block' : 'none';" +
            "  if (eatBerrySvg) eatBerrySvg.style.display = (activeEatItem === 'berry') ? 'block' : 'none';" +
            "  if (eatCarrotSvg) eatCarrotSvg.style.display = (activeEatItem === 'carrot') ? 'block' : 'none';" +
            "  if (eatBroccoliSvg) eatBroccoliSvg.style.display = (activeEatItem === 'broccoli') ? 'block' : 'none';" +
            "  if (eatBananaSvg) eatBananaSvg.style.display = (activeEatItem === 'banana') ? 'block' : 'none';" +
            "  if (eatMelonSvg) eatMelonSvg.style.display = (activeEatItem === 'melon') ? 'block' : 'none';" +
            "  if (eatFishSvg) eatFishSvg.style.display = (activeEatItem === 'fish') ? 'block' : 'none';" +
            "  if (eatVitSvg) eatVitSvg.style.display = (activeEatItem === 'vitamin') ? 'block' : 'none';" +
            "  if (eatNomInner) eatNomInner.style.transform = facingRight ? 'scaleX(1)' : 'scaleX(-1)';" +
            "  if (eatNomInner) eatNomInner.style.display = 'inline-block';" +
            "  eatPropWrap.classList.remove('bite', 'nom');" +
            "  void eatPropWrap.offsetWidth;" +
            "  if (beat === 1 || beat === 2) eatPropWrap.classList.add('bite');" +
            "  if (beat === 3) eatPropWrap.classList.add('nom');" +
            "}" +

            "window.setPetVisualState = function(mode, right, carried, speech) {" +
            "  var wasSleeping = isSleeping;" +
            "  var wasEating = isEating;" +
            "  facingRight = !!right;" +
            "  isSleeping = (mode === 'sleep');" +
            "  isEating = !isSleeping && (mode === 'eat');" +
            "  isWalking = !isSleeping && !isEating && (mode === 'walk');" +
            "  if (moodInner) moodInner.style.transform = facingRight ? 'scaleX(1)' : 'scaleX(-1)';" +
            "  if (eatNomInner) eatNomInner.style.transform = facingRight ? 'scaleX(1)' : 'scaleX(-1)';" +
            "  if (isSleeping) {" +
            "    petWrap.classList.add('sleeping');" +
            "    if (moodBadge) moodBadge.classList.remove('show');" +
            "    if (!wasSleeping) sleepFrameIdx = 0;" +
            "  } else {" +
            "    petWrap.classList.remove('sleeping');" +
            "  }" +
            "  if (isEating) {" +
            "    if (carried === 'eat:vitamin') activeEatItem = 'vitamin';" +
            "    else if (carried === 'eat:sirloin') activeEatItem = 'sirloin';" +
            "    else if (carried === 'eat:mushroom') activeEatItem = 'mushroom';" +
            "    else if (carried === 'eat:berry') activeEatItem = 'berry';" +
            "    else if (carried === 'eat:carrot') activeEatItem = 'carrot';" +
            "    else if (carried === 'eat:broccoli') activeEatItem = 'broccoli';" +
            "    else if (carried === 'eat:banana') activeEatItem = 'banana';" +
            "    else if (carried === 'eat:melon') activeEatItem = 'melon';" +
            "    else if (carried === 'eat:fish') activeEatItem = 'fish';" +
            "    else activeEatItem = 'meat';" +
            "    petWrap.classList.add('eating');" +
            "    if (!wasEating) {" +
            "      eatFrameIdx = 0;" +
            "      eatBeat = 0;" +
            "      var nowEatMs = Date.now();" +
            "      lastEatFrameAt = nowEatMs;" +
            "      lastEatBeatAt = nowEatMs;" +
            "      updateEatPropVisuals(eatBeat);" +
            "    }" +
            "  } else {" +
            "    petWrap.classList.remove('eating');" +
            "    if (eatPropWrap) eatPropWrap.classList.remove('bite', 'nom');" +
            "  }" +
            "  if (carried === 'meat' && !isEating) carryBadge.classList.add('show'); else carryBadge.classList.remove('show');" +
            "  if (speech) showSpeech(speech);" +
            "  if (isUnconscious) renderFrame(faintFrames[Math.min(faintFrameIdx, faintFrames.length - 1)]);" +
            "  else if (isSleeping) renderFrame(sleepingFrames[Math.min(sleepFrameIdx, sleepingFrames.length - 1)]);" +
            "  else if (isEating) renderFrame(eatingFrames[eatFrameIdx % eatingFrames.length]);" +
            "  else renderFrame(isWalking ? walkingFrames[walkFrameIdx] : standingFrames[standFrameIdx]);" +
            "};" +
            "window.setOverlayScale = function(next) {" +
            "  var s = Math.max(0.45, Math.min(1.35, Number(next) || 0.85));" +
            "  userOverlayScale = s;" +
            "  scale = baseScale * userOverlayScale;" +
            "  if (isUnconscious) renderFrame(faintFrames[Math.min(faintFrameIdx, faintFrames.length - 1)]);" +
            "  else if (isSleeping) renderFrame(sleepingFrames[Math.min(sleepFrameIdx, sleepingFrames.length - 1)]);" +
            "  else if (isEating) renderFrame(eatingFrames[eatFrameIdx % eatingFrames.length]);" +
            "  else renderFrame(isWalking ? walkingFrames[walkFrameIdx] : standingFrames[standFrameIdx]);" +
            "};" +

            "var moodPulseTimer = null;" +
            "var moodHideTimer = null;" +
            "function triggerMoodPulse() {}" +
            "function scheduleMoodLoop() {" +
            "  if (moodBadge) moodBadge.classList.remove('show');" +
            "}" +
            "window.setPetMood = function(h, hap, slp) {" +
            "  if (typeof h === 'number') moodHunger = h;" +
            "  if (typeof hap === 'number') moodHappiness = hap;" +
            "  if (typeof slp === 'boolean') isSleeping = slp;" +
            "  scheduleMoodLoop();" +
            "};" +
            "window.setPetMoodSuppressed = function(sup) {" +
            "  moodSuppressed = !!sup;" +
            "  if (moodBadge) moodBadge.classList.remove('show');" +
            "};" +
            "window.setPetUnconscious = function(ko) {" +
            "  var nextKo = !!ko;" +
            "  if (nextKo && !isUnconscious) { faintFrameIdx = 0; faintTick = 0; }" +
            "  isUnconscious = nextKo;" +
            "  if (!petWrap) return;" +
            "  if (isUnconscious) {" +
            "    petWrap.classList.add('unconscious');" +
            "    renderFrame(faintFrames[Math.min(faintFrameIdx, faintFrames.length - 1)]);" +
            "  } else {" +
            "    petWrap.classList.remove('unconscious');" +
            "    if (isSleeping) renderFrame(sleepingFrames[Math.min(sleepFrameIdx, sleepingFrames.length - 1)]);" +
            "    else renderFrame(isWalking ? walkingFrames[walkFrameIdx] : standingFrames[standFrameIdx]);" +
            "  }" +
            "};" +

            "var invEnemyActive = false;" +
            "var invEnemyFrames = [];" +
            "var invEnemyIdx = 0;" +
            "var invEnemyTick = 0;" +
            "var invEnemySheetW = 200;" +
            "var invEnemySheetH = 200;" +
            "var invEnemyStageW = 0;" +
            "var invEnemyStageH = 0;" +
            "var invEnemyGroundOff = 0;" +
            "var invEnemyScale = 1;" +
            "function normalizeRelSprite(p) {" +
            "  if (!p) return '';" +
            "  var s = String(p);" +
            "  if (s.indexOf('file:///android_asset/public/') !== -1) s = s.substring(s.indexOf('file:///android_asset/public/') + 29);" +
            "  else if (s.indexOf('android_asset/public/') !== -1) s = s.substring(s.indexOf('android_asset/public/') + 21);" +
            "  if (s.charAt(0) === '/') s = s.substring(1);" +
            "  if (s.indexOf('assets/digidestined/') !== -1 && s.slice(-4) === '.png') s = s.slice(0, -4) + '.webp';" +
            "  return s;" +
            "}" +
            "function renderEnemyFrame(frame) {" +
            "  if (!frame || !enemySpriteBox || !enemyFrameClip || !enemyInnerBox || !enemySheetImg) return;" +
            "  if (frame.sheetPath) {" +
            "    var sp = normalizeRelSprite(frame.sheetPath);" +
            "    if (sp && enemySheetImg.getAttribute('data-src') !== sp) {" +
            "      enemySheetImg.setAttribute('data-src', sp);" +
            "      enemySheetImg.src = sp;" +
            "    }" +
            "  }" +
            "  var rot = frame.rotate || 0;" +
            "  var isRot = (rot === 90 || rot === -90 || rot === 270);" +
            "  var fw = Math.max(1, frame.w || 48);" +
            "  var fh = Math.max(1, frame.h || 48);" +
            "  var uw = isRot ? fh : fw;" +
            "  var uh = isRot ? fw : fh;" +
            "  var es = invEnemyScale;" +
            "  var dw = uw * es;" +
            "  var dh = uh * es;" +
            "  if (invEnemyStageW > 0 && invEnemyStageH > 0) {" +
            "    enemySpriteBox.style.width = (invEnemyStageW * es) + 'px';" +
            "    enemySpriteBox.style.height = (invEnemyStageH * es) + 'px';" +
            "    enemyFrameClip.style.position = 'absolute';" +
            "    enemyFrameClip.style.left = (((invEnemyStageW - uw) * 0.5 + (frame.offsetX || 0)) * es) + 'px';" +
            "    enemyFrameClip.style.top = ((invEnemyStageH - uh + (frame.offsetY || 0) + invEnemyGroundOff) * es) + 'px';" +
            "    enemyFrameClip.style.width = dw + 'px';" +
            "    enemyFrameClip.style.height = dh + 'px';" +
            "  } else {" +
            "    enemySpriteBox.style.width = dw + 'px';" +
            "    enemySpriteBox.style.height = dh + 'px';" +
            "    enemyFrameClip.style.position = 'relative';" +
            "    enemyFrameClip.style.left = '0px';" +
            "    enemyFrameClip.style.top = '0px';" +
            "    enemyFrameClip.style.width = dw + 'px';" +
            "    enemyFrameClip.style.height = dh + 'px';" +
            "  }" +
            "  enemyInnerBox.style.width = (fw * es) + 'px';" +
            "  enemyInnerBox.style.height = (fh * es) + 'px';" +
            "  enemyInnerBox.style.transform = 'translate(-50%, -50%) ' + (rot ? 'rotate(' + rot + 'deg)' : '');" +
            "  var cW = (frame.sheetWidth || invEnemySheetW || 200) * es;" +
            "  var cH = (frame.sheetHeight || invEnemySheetH || 200) * es;" +
            "  enemySheetImg.style.width = cW + 'px';" +
            "  enemySheetImg.style.height = cH + 'px';" +
            "  enemySheetImg.style.left = '-' + ((frame.x || 0) * es) + 'px';" +
            "  enemySheetImg.style.top = '-' + ((frame.y || 0) * es) + 'px';" +
            "}" +
            "window.enterInvasionMode = function(enemy) {" +
            "  if (!enemy || !stageEl || !enemyWrap) return;" +
            "  invEnemyActive = true;" +
            "  invEnemySheetW = enemy.sheetW || 200;" +
            "  invEnemySheetH = enemy.sheetH || 200;" +
            "  invEnemyStageW = enemy.stageW || 0;" +
            "  invEnemyStageH = enemy.stageH || 0;" +
            "  invEnemyGroundOff = enemy.groundOff || 0;" +
            "  var fb = { x: enemy.fx || 0, y: enemy.fy || 0, w: enemy.fw || 48, h: enemy.fh || 48, rotate: enemy.fr || 0 };" +
            "  invEnemyFrames = (enemy.stand && enemy.stand.length) ? enemy.stand : [fb];" +
            "  invEnemyIdx = 0;" +
            "  invEnemyTick = 0;" +
            "  var maxEW = Math.max(invEnemyStageW || 0, fb.w || 48);" +
            "  var maxEH = Math.max(invEnemyStageH || 0, fb.h || 48);" +
            "  for (var i = 0; i < invEnemyFrames.length; i++) {" +
            "    var ef = invEnemyFrames[i]; if (!ef) continue;" +
            "    var er = (ef.rotate === 90 || ef.rotate === -90 || ef.rotate === 270);" +
            "    var ew = er ? ef.h : ef.w; var eh = er ? ef.w : ef.h;" +
            "    if (ew > maxEW) maxEW = ew; if (eh > maxEH) maxEH = eh;" +
            "  }" +
            "  var rel = normalizeRelSprite(enemy.spriteUrl || 'assets/digidestined/agumon.webp');" +
            "  var invEnemyIs2D = (rel.indexOf('2D Sprites') !== -1 || rel.indexOf('2D%20Sprites') !== -1);" +
            "  var eBase = invEnemyIs2D ? Math.min(3.8, 56 / Math.max(1, maxEW), 56 / Math.max(1, maxEH)) : Math.min(1.22, 168 / Math.max(1, maxEW), 152 / Math.max(1, maxEH));" +
            "  invEnemyScale = eBase * userOverlayScale;" +
            "  enemySpriteBox.style.transform = invEnemyIs2D ? 'scaleX(1)' : 'scaleX(-1)';" +
            "  enemySheetImg.setAttribute('data-src', rel);" +
            "  enemySheetImg.src = rel;" +
            "  if (enemy.isBossRift) enemyWrap.classList.add('boss'); else enemyWrap.classList.remove('boss');" +
            "  enemyWrap.classList.remove('inv-lunge', 'inv-hurt');" +
            "  petWrap.classList.remove('inv-lunge', 'inv-hurt');" +
            "  facingRight = true;" +
            "  stageEl.classList.add('invading');" +
            "  renderFrame(standingFrames[standFrameIdx]);" +
            "  renderEnemyFrame(invEnemyFrames[0]);" +
            "};" +
            "var invProjEl = document.getElementById('invProjectile');" +
            "var invImpEl = document.getElementById('invImpact');" +
            "var invProjTimer = null;" +
            "var invImpTimer = null;" +
            "function clearInvVfx() {" +
            "  if (invProjTimer) { clearInterval(invProjTimer); invProjTimer = null; }" +
            "  if (invImpTimer) { clearInterval(invImpTimer); invImpTimer = null; }" +
            "  if (invProjEl) { invProjEl.style.display = 'none'; invProjEl.innerHTML = ''; }" +
            "  if (invImpEl) { invImpEl.style.display = 'none'; invImpEl.innerHTML = ''; }" +
            "}" +
            "function resolveRetroKindJs(el, mn) {" +
            "  var n = String(mn || '').toLowerCase();" +
            "  var e = String(el || 'neutral').toLowerCase();" +
            "  if (/poop|dung|sludge|stink|filth|waste|mud/.test(n)) return 'poop';" +
            "  if (/heart|love|charm|kiss/.test(n)) return 'heart';" +
            "  if (/thunder|lightning|volt|spark|shock|bolt|zap/.test(n)) return 'lightning';" +
            "  if (/blizzard|frost|ice|freeze|snow|hail/.test(n)) return 'ice';" +
            "  if (/petal|blossom|flower|leaf|thorn|seed|poison|spore/.test(n)) return 'blossom';" +
            "  if (/claw|scratch|slash|fang|bite|punch|fist|paw|chop|kick/.test(n)) return 'claw';" +
            "  if (/missile|rocket|torpedo|bullet|arrow|spear|sword|saber|blade|knife/.test(n)) return 'missile';" +
            "  if (/wind|gale|gust|tornado|air|crescent|wing/.test(n)) return 'wind';" +
            "  if (/holy|angel|light|solar|sun|heaven|star|ray|beam/.test(n)) return 'holy';" +
            "  if (/shadow|dark|night|void|evil|doom|curse|bat|ghost/.test(n)) return 'dark';" +
            "  if (/fire|flame|blaze|burn|ember|inferno|pepper|flare/.test(n)) return 'fire';" +
            "  if (e === 'fire') return 'fire';" +
            "  if (e === 'ice') return 'ice';" +
            "  if (e === 'air') return 'wind';" +
            "  if (e === 'nature') return 'blossom';" +
            "  if (e === 'holy') return 'holy';" +
            "  if (e === 'dark') return 'dark';" +
            "  if (e === 'hand') return 'claw';" +
            "  if (e === 'weapon') return 'missile';" +
            "  if (e === 'filth') return 'poop';" +
            "  return 'bubble';" +
            "}" +
            "function buildProjSvg(kind, f, flip) {" +
            "  var t = f % 2; var body = ''; var acc = '#f97316';" +
            "  if (kind === 'fire') {" +
            "    body = '<rect x=\"'+(1+t)+'\" y=\"5\" width=\"4\" height=\"2\" fill=\"#dc2626\"/><rect x=\"'+t+'\" y=\"7\" width=\"5\" height=\"3\" fill=\"#ef4444\"/><rect x=\"8\" y=\"3\" width=\"10\" height=\"10\" fill=\"#991b1b\"/><rect x=\"7\" y=\"4\" width=\"12\" height=\"8\" fill=\"#ef4444\"/><rect x=\"9\" y=\"5\" width=\"8\" height=\"6\" fill=\"#f97316\"/><rect x=\"'+(11+t)+'\" y=\"5\" width=\"5\" height=\"5\" fill=\"#facc15\"/><rect x=\"'+(12+t)+'\" y=\"6\" width=\"3\" height=\"3\" fill=\"#ffffff\"/><rect x=\"19\" y=\"'+(6+t)+'\" width=\"2\" height=\"3\" fill=\"#fde047\"/>';" +
            "  } else if (kind === 'ice') {" +
            "    acc = '#38bdf8';" +
            "    body = '<rect x=\"12\" y=\"2\" width=\"2\" height=\"10\" fill=\"#38bdf8\"/><rect x=\"8\" y=\"6\" width=\"10\" height=\"2\" fill=\"#38bdf8\"/><rect x=\"11\" y=\"5\" width=\"4\" height=\"4\" fill=\"#bae6fd\"/><rect x=\"12\" y=\"6\" width=\"2\" height=\"2\" fill=\"#ffffff\"/><rect x=\"'+(4+t)+'\" y=\"2\" width=\"1\" height=\"5\" fill=\"#7dd3fc\"/><rect x=\"'+(2+t)+'\" y=\"4\" width=\"5\" height=\"1\" fill=\"#7dd3fc\"/><rect x=\"19\" y=\"'+(9-t)+'\" width=\"1\" height=\"5\" fill=\"#e0f2fe\"/><rect x=\"17\" y=\"'+(11-t)+'\" width=\"5\" height=\"1\" fill=\"#e0f2fe\"/>';" +
            "  } else if (kind === 'lightning') {" +
            "    acc = '#facc15'; var c1 = t ? '#38bdf8' : '#facc15'; var c2 = t ? '#e0f2fe' : '#fef9c3';" +
            "    body = '<rect x=\"0\" y=\"7\" width=\"5\" height=\"2\" fill=\"'+c1+'\"/><rect x=\"4\" y=\"4\" width=\"4\" height=\"4\" fill=\"'+c1+'\"/><rect x=\"6\" y=\"7\" width=\"5\" height=\"4\" fill=\"'+c1+'\"/><rect x=\"10\" y=\"3\" width=\"4\" height=\"5\" fill=\"'+c1+'\"/><rect x=\"12\" y=\"6\" width=\"5\" height=\"5\" fill=\"'+c1+'\"/><rect x=\"16\" y=\"4\" width=\"4\" height=\"4\" fill=\"'+c1+'\"/><rect x=\"19\" y=\"6\" width=\"4\" height=\"3\" fill=\"'+c2+'\"/>';" +
            "  } else if (kind === 'wind') {" +
            "    acc = '#38bdf8';" +
            "    body = '<rect x=\"'+t+'\" y=\"4\" width=\"8\" height=\"1\" fill=\"#7dd3fc\"/><rect x=\"2\" y=\"7\" width=\"9\" height=\"2\" fill=\"#38bdf8\"/><rect x=\"9\" y=\"1\" width=\"7\" height=\"2\" fill=\"#0284c7\"/><rect x=\"12\" y=\"3\" width=\"6\" height=\"2\" fill=\"#0ea5e9\"/><rect x=\"14\" y=\"5\" width=\"6\" height=\"6\" fill=\"#38bdf8\"/><rect x=\"12\" y=\"11\" width=\"6\" height=\"2\" fill=\"#0ea5e9\"/><rect x=\"9\" y=\"13\" width=\"7\" height=\"2\" fill=\"#0284c7\"/><rect x=\"19\" y=\"5\" width=\"2\" height=\"6\" fill=\"#ffffff\"/>';" +
            "  } else if (kind === 'holy') {" +
            "    acc = '#facc15';" +
            "    body = '<rect x=\"0\" y=\"7\" width=\"11\" height=\"2\" fill=\"#f59e0b\"/><rect x=\"'+(2+t)+'\" y=\"5\" width=\"9\" height=\"1\" fill=\"#fcd34d\"/><rect x=\"5\" y=\"6\" width=\"7\" height=\"4\" fill=\"#fde047\"/><rect x=\"10\" y=\"4\" width=\"10\" height=\"8\" fill=\"#facc15\"/><rect x=\"12\" y=\"4\" width=\"7\" height=\"7\" fill=\"#fef08a\"/><rect x=\"14\" y=\"5\" width=\"5\" height=\"5\" fill=\"#ffffff\"/><rect x=\"20\" y=\"6\" width=\"2\" height=\"4\" fill=\"#fef08a\"/>';" +
            "  } else if (kind === 'dark') {" +
            "    acc = '#a855f7'; var sx = (f * 2) % 4;" +
            "    body = '<rect x=\"'+(3+sx)+'\" y=\"4\" width=\"2\" height=\"8\" fill=\"#7e22ce\"/><rect x=\"'+(9+sx)+'\" y=\"3\" width=\"2\" height=\"10\" fill=\"#a855f7\"/><rect x=\"'+(15+sx)+'\" y=\"2\" width=\"2\" height=\"12\" fill=\"#d8b4fe\"/><rect x=\"19\" y=\"6\" width=\"2\" height=\"4\" fill=\"#f3e8ff\"/>';" +
            "  } else if (kind === 'claw') {" +
            "    var ox = f * 2;" +
            "    body = '<rect x=\"'+(3+ox)+'\" y=\"2\" width=\"11\" height=\"2\" fill=\"#ef4444\"/><rect x=\"'+(1+ox)+'\" y=\"6\" width=\"13\" height=\"2\" fill=\"#dc2626\"/><rect x=\"'+(8+ox)+'\" y=\"7\" width=\"6\" height=\"1\" fill=\"#ffffff\"/><rect x=\"'+(3+ox)+'\" y=\"11\" width=\"11\" height=\"2\" fill=\"#ef4444\"/>';" +
            "  } else if (kind === 'missile') {" +
            "    body = '<rect x=\"'+(6-(t?5:3))+'\" y=\"6\" width=\"'+(t?5:3)+'\" height=\"4\" fill=\"#ef4444\"/><rect x=\"6\" y=\"4\" width=\"3\" height=\"2\" fill=\"#dc2626\"/><rect x=\"6\" y=\"10\" width=\"3\" height=\"2\" fill=\"#dc2626\"/><rect x=\"6\" y=\"6\" width=\"12\" height=\"4\" fill=\"#cbd5e1\"/><rect x=\"10\" y=\"6\" width=\"2\" height=\"4\" fill=\"#ef4444\"/><rect x=\"18\" y=\"6\" width=\"2\" height=\"4\" fill=\"#dc2626\"/><rect x=\"20\" y=\"7\" width=\"2\" height=\"2\" fill=\"#f87171\"/>';" +
            "  } else if (kind === 'blossom') {" +
            "    acc = '#f472b6';" +
            "    body = '<rect x=\"13\" y=\"3\" width=\"2\" height=\"2\" fill=\"#f472b6\"/><rect x=\"13\" y=\"9\" width=\"2\" height=\"2\" fill=\"#f472b6\"/><rect x=\"10\" y=\"6\" width=\"2\" height=\"2\" fill=\"#f9a8d4\"/><rect x=\"16\" y=\"6\" width=\"2\" height=\"2\" fill=\"#f9a8d4\"/><rect x=\"13\" y=\"6\" width=\"2\" height=\"2\" fill=\"#fef08a\"/><rect x=\"'+(4+t)+'\" y=\"4\" width=\"3\" height=\"2\" fill=\"#4ade80\"/><rect x=\"19\" y=\"'+(10-t)+'\" width=\"2\" height=\"2\" fill=\"#22c55e\"/>';" +
            "  } else if (kind === 'poop') {" +
            "    acc = '#a3e635';" +
            "    body = '<rect x=\"11\" y=\"2\" width=\"2\" height=\"2\" fill=\"#a855f7\"/><rect x=\"9\" y=\"4\" width=\"6\" height=\"3\" fill=\"#c084fc\"/><rect x=\"7\" y=\"7\" width=\"10\" height=\"3\" fill=\"#9333ea\"/><rect x=\"6\" y=\"10\" width=\"12\" height=\"3\" fill=\"#7e22ce\"/><rect x=\"4\" y=\"'+(5+t)+'\" width=\"2\" height=\"1\" fill=\"#a3e635\"/>';" +
            "  } else if (kind === 'heart') {" +
            "    acc = '#f472b6';" +
            "    body = '<rect x=\"9\" y=\"4\" width=\"3\" height=\"2\" fill=\"#ec4899\"/><rect x=\"14\" y=\"4\" width=\"3\" height=\"2\" fill=\"#ec4899\"/><rect x=\"8\" y=\"6\" width=\"10\" height=\"3\" fill=\"#f472b6\"/><rect x=\"9\" y=\"9\" width=\"8\" height=\"2\" fill=\"#ec4899\"/><rect x=\"11\" y=\"11\" width=\"4\" height=\"2\" fill=\"#be185d\"/>';" +
            "  } else {" +
            "    acc = '#38bdf8';" +
            "    body = '<rect x=\"9\" y=\"3\" width=\"8\" height=\"1\" fill=\"#0c4a6e\"/><rect x=\"9\" y=\"12\" width=\"8\" height=\"1\" fill=\"#0c4a6e\"/><rect x=\"7\" y=\"5\" width=\"1\" height=\"6\" fill=\"#0c4a6e\"/><rect x=\"18\" y=\"5\" width=\"1\" height=\"6\" fill=\"#0c4a6e\"/><rect x=\"8\" y=\"5\" width=\"10\" height=\"6\" fill=\"#06b6d4\"/><rect x=\"9\" y=\"4\" width=\"8\" height=\"8\" fill=\"#22d3ee\"/><rect x=\"10\" y=\"5\" width=\"3\" height=\"2\" fill=\"#ffffff\"/>';" +
            "  }" +
            "  return { acc: acc, svg: '<svg viewBox=\"0 0 24 16\" width=\"100%\" height=\"100%\" shape-rendering=\"crispEdges\" style=\"'+(flip?'transform:scaleX(-1);':'')+'\">'+body+'</svg>' };" +
            "}" +
            "function buildImpactSvg(f, c) {" +
            "  var b = '';" +
            "  if (f === 0) b = '<rect x=\"7\" y=\"7\" width=\"6\" height=\"6\" fill=\"#f97316\"/><rect x=\"8\" y=\"8\" width=\"4\" height=\"4\" fill=\"#fef08a\"/><rect x=\"9\" y=\"9\" width=\"2\" height=\"2\" fill=\"#ffffff\"/>';" +
            "  else if (f === 1) b = '<rect x=\"5\" y=\"5\" width=\"10\" height=\"10\" fill=\"'+c+'\"/><rect x=\"6\" y=\"6\" width=\"8\" height=\"8\" fill=\"#facc15\"/><rect x=\"8\" y=\"8\" width=\"4\" height=\"4\" fill=\"#ffffff\"/><rect x=\"9\" y=\"1\" width=\"2\" height=\"4\" fill=\"'+c+'\"/><rect x=\"9\" y=\"15\" width=\"2\" height=\"4\" fill=\"'+c+'\"/><rect x=\"1\" y=\"9\" width=\"4\" height=\"2\" fill=\"'+c+'\"/><rect x=\"15\" y=\"9\" width=\"4\" height=\"2\" fill=\"'+c+'\"/>';" +
            "  else if (f === 2) b = '<rect x=\"5\" y=\"2\" width=\"10\" height=\"2\" fill=\"'+c+'\"/><rect x=\"5\" y=\"16\" width=\"10\" height=\"2\" fill=\"'+c+'\"/><rect x=\"2\" y=\"5\" width=\"2\" height=\"10\" fill=\"'+c+'\"/><rect x=\"16\" y=\"5\" width=\"2\" height=\"10\" fill=\"'+c+'\"/><rect x=\"3\" y=\"3\" width=\"3\" height=\"3\" fill=\"#fef08a\"/><rect x=\"14\" y=\"3\" width=\"3\" height=\"3\" fill=\"#fef08a\"/><rect x=\"3\" y=\"14\" width=\"3\" height=\"3\" fill=\"#fef08a\"/><rect x=\"14\" y=\"14\" width=\"3\" height=\"3\" fill=\"#fef08a\"/>';" +
            "  else b = '<rect x=\"9\" y=\"0\" width=\"2\" height=\"2\" fill=\"'+c+'\"/><rect x=\"9\" y=\"18\" width=\"2\" height=\"2\" fill=\"'+c+'\"/><rect x=\"0\" y=\"9\" width=\"2\" height=\"2\" fill=\"'+c+'\"/><rect x=\"18\" y=\"9\" width=\"2\" height=\"2\" fill=\"'+c+'\"/>';" +
            "  return '<svg viewBox=\"0 0 20 20\" width=\"100%\" height=\"100%\" shape-rendering=\"crispEdges\">'+b+'</svg>';" +
            "}" +
            "window.playInvasionAttack = function(who, element, moveName, isCrit) {" +
            "  if (!invProjEl || !invImpEl) return;" +
            "  clearInvVfx();" +
            "  var fromPlayer = (who !== 'enemy');" +
            "  var kind = resolveRetroKindJs(element, moveName);" +
            "  var sx = fromPlayer ? 26 : 74; var ex = fromPlayer ? 74 : 26;" +
            "  var step = 0; var totalSteps = 6;" +
            "  invProjEl.style.width = (isCrit ? '50px' : '42px');" +
            "  invProjEl.style.height = (isCrit ? '34px' : '28px');" +
            "  invProjEl.style.filter = isCrit ? 'drop-shadow(0 0 6px #facc15)' : 'drop-shadow(0 1px 2px rgba(0,0,0,0.65))';" +
            "  invProjEl.style.display = 'block';" +
            "  var first = buildProjSvg(kind, 0, !fromPlayer);" +
            "  var accColor = first.acc;" +
            "  invProjEl.style.left = sx + '%';" +
            "  invProjEl.innerHTML = first.svg;" +
            "  invProjTimer = setInterval(function() {" +
            "    step++;" +
            "    if (step >= totalSteps) {" +
            "      clearInterval(invProjTimer); invProjTimer = null;" +
            "      invProjEl.style.display = 'none';" +
            "      var impStep = 0;" +
            "      invImpEl.style.left = ex + '%';" +
            "      invImpEl.style.display = 'block';" +
            "      invImpEl.innerHTML = buildImpactSvg(0, accColor);" +
            "      invImpTimer = setInterval(function() {" +
            "        impStep++;" +
            "        if (impStep >= 4) { clearInterval(invImpTimer); invImpTimer = null; invImpEl.style.display = 'none'; }" +
            "        else invImpEl.innerHTML = buildImpactSvg(impStep, accColor);" +
            "      }, 55);" +
            "      return;" +
            "    }" +
            "    var pct = sx + ((ex - sx) * (step / totalSteps));" +
            "    invProjEl.style.left = pct + '%';" +
            "    invProjEl.innerHTML = buildProjSvg(kind, step & 3, !fromPlayer).svg;" +
            "  }, 55);" +
            "};" +
            "window.exitInvasionMode = function() {" +
            "  invEnemyActive = false;" +
            "  clearInvVfx();" +
            "  if (stageEl) stageEl.classList.remove('invading');" +
            "  if (enemyWrap) enemyWrap.classList.remove('boss', 'inv-lunge', 'inv-hurt');" +
            "  if (petWrap) petWrap.classList.remove('inv-lunge', 'inv-hurt');" +
            "};" +
            "window.setInvasionStrike = function(who, active) {" +
            "  var el = (who === 'enemy') ? enemyWrap : petWrap;" +
            "  if (!el) return;" +
            "  if (active) el.classList.add('inv-lunge'); else el.classList.remove('inv-lunge');" +
            "};" +
            "window.setInvasionHurt = function(who, active) {" +
            "  var el = (who === 'enemy') ? enemyWrap : petWrap;" +
            "  if (!el) return;" +
            "  if (active) el.classList.add('inv-hurt'); else el.classList.remove('inv-hurt');" +
            "};" +
            "setInterval(function() {" +
            "  if (window.__overlayStopped || window.__overlayPaused) return;" +
            "  if (invEnemyActive && invEnemyFrames.length > 0) {" +
            "    invEnemyTick++;" +
            "    if (invEnemyTick >= 3) {" +
            "      invEnemyTick = 0;" +
            "      invEnemyIdx = (invEnemyIdx + 1) % invEnemyFrames.length;" +
            "      renderEnemyFrame(invEnemyFrames[invEnemyIdx]);" +
            "    }" +
            "  }" +
            "  if (isUnconscious) {" +
            "    faintTick++;" +
            "    if (faintTick >= 3) { faintTick = 0; if (faintFrameIdx < faintFrames.length - 1) faintFrameIdx++; }" +
            "    renderFrame(faintFrames[Math.min(faintFrameIdx, faintFrames.length - 1)]);" +
            "  } else if (isSleeping) {" +
            "    if (sleepFrameIdx < sleepingFrames.length - 1) sleepFrameIdx++;" +
            "    renderFrame(sleepingFrames[Math.min(sleepFrameIdx, sleepingFrames.length - 1)]);" +
            "  } else if (isEating) {" +
            "    var nowEat = Date.now();" +
            "    if (nowEat - lastEatFrameAt >= 195) {" +
            "      lastEatFrameAt = nowEat;" +
            "      eatFrameIdx = (eatFrameIdx + 1) % eatingFrames.length;" +
            "    }" +
            "    if (nowEat - lastEatBeatAt >= 420) {" +
            "      lastEatBeatAt = nowEat;" +
            "      eatBeat = (eatBeat + 1) % 4;" +
            "      updateEatPropVisuals(eatBeat);" +
            "    }" +
            "    renderFrame(eatingFrames[eatFrameIdx % eatingFrames.length]);" +
            "  } else if (isWalking) {" +
            "    walkFrameIdx = (walkFrameIdx + 1) % walkingFrames.length;" +
            "    renderFrame(walkingFrames[walkFrameIdx]);" +
            "  } else {" +
            "    standFrameIdx = (standFrameIdx + 1) % standingFrames.length;" +
            "    renderFrame(standingFrames[standFrameIdx]);" +
            "  }" +
            "}, 62);" +

            "if (isUnconscious) {" +
            "  petWrap.classList.add('unconscious');" +
            "  renderFrame(faintFrames[Math.min(faintFrameIdx, faintFrames.length - 1)]);" +
            "} else if (isSleeping) {" +
            "  petWrap.classList.add('sleeping');" +
            "  renderFrame(sleepingFrames[Math.min(sleepFrameIdx, sleepingFrames.length - 1)]);" +
            "} else if (isWalking) {" +
            "  renderFrame(walkingFrames[0]);" +
            "} else {" +
            "  renderFrame(standingFrames[0]);" +
            "}" +
            "scheduleMoodLoop();" +
            "if (initialEvoMsg) {" +
            "  setTimeout(function() { playEvolutionEffect(initialEvoMsg); }, 120);" +
            "} else if (!isSleeping) {" +
            "  setTimeout(function() { showSpeech(); }, 600);" +
            "}" +
            "</script></body></html>";

        webView.loadDataWithBaseURL("file:///android_asset/public/", html, "text/html", "utf-8", null);
    }

    private int dpToPx(int dp) {
        return (int) (dp * getResources().getDisplayMetrics().density);
    }

    // ==================== Wild Digimon Invasion & Boss Rifts ====================

    private void checkAndStartNativeInvasion(long nowMs) {
        if (invasionActive || windowManager == null || floatingView == null) return;
        if ("egg".equalsIgnoreCase(petStage) || isPetFrozen || isPetSleeping || isPetUnconscious) return;
        if (invPlayerMaxHp <= 0 || invPlayerHp <= 0) return;
        if (serviceStartedAtMs <= 0L) serviceStartedAtMs = nowMs;
        if (nowMs - serviceStartedAtMs < INVASION_WARMUP_MS) return;
        if (lastInvasionAtMs > 0L && nowMs - lastInvasionAtMs < INVASION_COOLDOWN_MS) return;
        if (nowMs - lastInvasionCheckMs < INVASION_CHECK_INTERVAL_MS) return;
        lastInvasionCheckMs = nowMs;

        if (random.nextFloat() >= INVASION_CHANCE) return;
        if (invasionPoolJson == null || invasionPoolJson.isEmpty() || "[]".equals(invasionPoolJson)) return;

        try {
            JSONArray pool = new JSONArray(invasionPoolJson);
            if (pool.length() == 0) return;
            List<JSONObject> normals = new ArrayList<>();
            List<JSONObject> bosses = new ArrayList<>();
            for (int i = 0; i < pool.length(); i++) {
                JSONObject item = pool.optJSONObject(i);
                if (item == null) continue;
                if (item.optBoolean("isBossRift", false)) {
                    bosses.add(item);
                } else {
                    normals.add(item);
                }
            }
            boolean wantBoss = random.nextFloat() < BOSS_RIFT_CHANCE && !bosses.isEmpty();
            JSONObject pick;
            if (wantBoss) {
                pick = bosses.get(random.nextInt(bosses.size()));
            } else if (!normals.isEmpty()) {
                pick = normals.get(random.nextInt(normals.size()));
            } else {
                pick = bosses.get(random.nextInt(bosses.size()));
            }
            startNativeInvasion(pick, nowMs);
        } catch (Exception ignored) {
            // Safe ignore malformed pool
        }
    }

    private float getInvasionElementMult(String atkEl, String defEl) {
        if (atkEl == null || defEl == null) return 1.0f;
        String a = atkEl.toLowerCase(Locale.US);
        String d = defEl.toLowerCase(Locale.US);
        if (a.equals("neutral") || d.equals("neutral") || a.equals(d)) return 1.0f;
        if ((a.equals("fire") && d.equals("nature"))
            || (a.equals("water") && d.equals("fire"))
            || (a.equals("nature") && d.equals("earth"))
            || (a.equals("earth") && d.equals("electric"))
            || (a.equals("electric") && d.equals("water"))
            || (a.equals("light") && d.equals("dark"))
            || (a.equals("dark") && d.equals("light"))) {
            return 1.3f;
        }
        if ((a.equals("nature") && d.equals("fire"))
            || (a.equals("fire") && d.equals("water"))
            || (a.equals("earth") && d.equals("nature"))
            || (a.equals("electric") && d.equals("earth"))
            || (a.equals("water") && d.equals("electric"))) {
            return 0.78f;
        }
        return 1.0f;
    }

    private void startNativeInvasion(JSONObject enemy, long nowMs) {
        cleanupInvasionWindows();
        refreshScreenMetrics();

        invCurEnemy = enemy;
        invEnemyMaxHp = Math.max(45, enemy.optInt("maxHp", 90));
        invEnemyHp = invEnemyMaxHp;
        invasionStartPlayerHp = Math.max(1, Math.min(invPlayerMaxHp, invPlayerHp));
        invPlayerHp = invasionStartPlayerHp;
        invasionActive = true;
        invasionResolved = false;
        invasionWon = false;
        invasionGuardReady = false;
        invasionStrikeUsedThisTurn = false;
        invasionAssistsUsed = 0;
        invasionNextAttackerPlayer = invPlayerSpeed >= enemy.optInt("spd", 20);
        lastInvasionAtMs = nowMs;

        boolean isBossRift = enemy.optBoolean("isBossRift", false);
        String enemyName = enemy.optString("name", "Wild Digimon");

        // Expand the main float overlay to double width so both Digimon stand clearly side-by-side
        preInvasionViewW = viewW;
        preInvasionPosX = posX;
        preInvasionPosY = posY;
        invExpandedW = Math.min(screenW - dpToPx(8), Math.max(dpToPx(240), preInvasionViewW * 2));

        invPlayerBaseX = Math.max(dpToPx(4), Math.round((screenW - invExpandedW) * 0.5f));
        invPlayerBaseY = isFlyingPet
            ? Math.max(dpToPx(110), Math.min(screenH - viewH - dpToPx(120), posY))
            : getTopYForFootY(rowYs[Math.max(0, Math.min(currentRowIndex, rowYs.length - 1))]);
        invPlayerBaseY = Math.max(dpToPx(96), Math.min(screenH - viewH - dpToPx(64), invPlayerBaseY));

        posX = invPlayerBaseX;
        posY = invPlayerBaseY;
        facingRight = true;
        petState = PetState.IDLE;
        if (params != null) {
            params.width = invExpandedW;
            params.height = viewH;
        }
        applyWindowPosition();
        syncVisualState("idle", true, "", null);
        hideNativeBubble();
        setHudVisible(false);
        setChatBarVisible(false);

        final String enemyPayloadJson = enemy.toString();
        if (webView != null) {
            webView.post(new Runnable() {
                @Override
                public void run() {
                    if (webView != null && invasionActive) {
                        webView.evaluateJavascript("if(window.enterInvasionMode)window.enterInvasionMode(" + enemyPayloadJson + ");", null);
                    }
                }
            });
        }

        if (floatingView != null) {
            floatingView.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS);
        }

        int layoutType = getOverlayWindowLayoutType();
        int playerCenterX = Math.round(invPlayerBaseX + invExpandedW * 0.26f);
        int enemyCenterX = Math.round(invPlayerBaseX + invExpandedW * 0.74f);

        // 1. Top Invasion Alert Banner
        try {
            invasionBannerContainer = new LinearLayout(this);
            invasionBannerContainer.setOrientation(LinearLayout.HORIZONTAL);
            invasionBannerContainer.setGravity(Gravity.CENTER);
            invasionBannerContainer.setPadding(dpToPx(12), dpToPx(7), dpToPx(12), dpToPx(7));
            GradientDrawable bBg = new GradientDrawable();
            bBg.setCornerRadius(dpToPx(14));
            bBg.setColor(isBossRift ? Color.parseColor("#E63B0764") : Color.parseColor("#E64C0519"));
            bBg.setStroke(dpToPx(2), isBossRift ? Color.parseColor("#E879F9") : Color.parseColor("#FB7185"));
            invasionBannerContainer.setBackground(bBg);

            invasionBannerText = new TextView(this);
            invasionBannerText.setText(isBossRift ? "⚡ BOSS RIFT: " + enemyName + "!" : "⚔️ Wild " + enemyName + " invaded!");
            invasionBannerText.setTextColor(Color.WHITE);
            invasionBannerText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
            invasionBannerText.setTypeface(Typeface.DEFAULT_BOLD);
            invasionBannerContainer.addView(invasionBannerText);

            invasionBannerParams = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.WRAP_CONTENT,
                layoutType,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE,
                PixelFormat.TRANSLUCENT
            );
            invasionBannerParams.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
            invasionBannerParams.y = Math.max(dpToPx(44), dpToPx(64) - topSystemOffsetPx);
            windowManager.addView(invasionBannerContainer, invasionBannerParams);
        } catch (Exception ignored) {}

        // 2. Enemy HP Bar + Name + Damage popup anchored above the right half of the expanded overlay
        try {
            invasionEnemyHudContainer = new LinearLayout(this);
            invasionEnemyHudContainer.setOrientation(LinearLayout.VERTICAL);
            invasionEnemyHudContainer.setGravity(Gravity.CENTER_HORIZONTAL);
            invasionEnemyHudContainer.setClickable(false);
            invasionEnemyHudContainer.setFocusable(false);

            LinearLayout eCard = new LinearLayout(this);
            eCard.setOrientation(LinearLayout.VERTICAL);
            eCard.setPadding(dpToPx(6), dpToPx(4), dpToPx(6), dpToPx(4));
            GradientDrawable eBg = new GradientDrawable();
            eBg.setCornerRadius(dpToPx(8));
            eBg.setColor(Color.parseColor("#D90F172A"));
            eBg.setStroke(dpToPx(1), isBossRift ? Color.parseColor("#E879F9") : Color.parseColor("#F43F5E"));
            eCard.setBackground(eBg);

            invasionEnemyNameText = new TextView(this);
            invasionEnemyNameText.setText((isBossRift ? "RIFT " : "") + enemyName);
            invasionEnemyNameText.setTextColor(isBossRift ? Color.parseColor("#F5D0FE") : Color.parseColor("#FECDD3"));
            invasionEnemyNameText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 9.5f);
            invasionEnemyNameText.setTypeface(Typeface.DEFAULT_BOLD);
            invasionEnemyNameText.setSingleLine(true);
            eCard.addView(invasionEnemyNameText);

            FrameLayout eHpTrack = new FrameLayout(this);
            GradientDrawable trackBg = new GradientDrawable();
            trackBg.setCornerRadius(dpToPx(4));
            trackBg.setColor(Color.parseColor("#FF1E293B"));
            eHpTrack.setBackground(trackBg);
            LinearLayout.LayoutParams trackLp = new LinearLayout.LayoutParams(dpToPx(88), dpToPx(6));
            trackLp.topMargin = dpToPx(2);

            invasionEnemyHpFill = new View(this);
            GradientDrawable fillBg = new GradientDrawable();
            fillBg.setCornerRadius(dpToPx(4));
            fillBg.setColor(isBossRift ? Color.parseColor("#D946EF") : Color.parseColor("#F43F5E"));
            invasionEnemyHpFill.setBackground(fillBg);
            eHpTrack.addView(invasionEnemyHpFill, new FrameLayout.LayoutParams(dpToPx(88), FrameLayout.LayoutParams.MATCH_PARENT));
            eCard.addView(eHpTrack, trackLp);

            invasionEnemyHpText = new TextView(this);
            invasionEnemyHpText.setText(invEnemyHp + "/" + invEnemyMaxHp);
            invasionEnemyHpText.setTextColor(Color.parseColor("#E2E8F0"));
            invasionEnemyHpText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 8.5f);
            eCard.addView(invasionEnemyHpText);

            invasionEnemyHudContainer.addView(eCard, new LinearLayout.LayoutParams(
                WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT
            ));

            invasionEnemyDmgText = new TextView(this);
            invasionEnemyDmgText.setText("");
            invasionEnemyDmgText.setTextColor(Color.parseColor("#FDE047"));
            invasionEnemyDmgText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
            invasionEnemyDmgText.setTypeface(Typeface.DEFAULT_BOLD);
            invasionEnemyDmgText.setVisibility(View.INVISIBLE);
            invasionEnemyHudContainer.addView(invasionEnemyDmgText);

            invasionEnemyHudParams = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.WRAP_CONTENT,
                layoutType,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                PixelFormat.TRANSLUCENT
            );
            invasionEnemyHudParams.gravity = Gravity.TOP | Gravity.START;
            invasionEnemyHudParams.x = Math.max(dpToPx(8), Math.min(screenW - dpToPx(112), enemyCenterX - dpToPx(50)));
            invasionEnemyHudParams.y = Math.max(dpToPx(82), Math.round(invPlayerBaseY - dpToPx(40)));
            windowManager.addView(invasionEnemyHudContainer, invasionEnemyHudParams);
        } catch (Exception ignored) {}

        // 3. Player Invasion HP Bar + Damage popup anchored above the left half of the expanded overlay
        try {
            invasionPlayerHudContainer = new LinearLayout(this);
            invasionPlayerHudContainer.setOrientation(LinearLayout.VERTICAL);
            invasionPlayerHudContainer.setGravity(Gravity.CENTER_HORIZONTAL);

            LinearLayout pCard = new LinearLayout(this);
            pCard.setOrientation(LinearLayout.VERTICAL);
            pCard.setPadding(dpToPx(6), dpToPx(3), dpToPx(6), dpToPx(3));
            GradientDrawable pBg = new GradientDrawable();
            pBg.setCornerRadius(dpToPx(8));
            pBg.setColor(Color.parseColor("#D90F172A"));
            pBg.setStroke(dpToPx(1), Color.parseColor("#34D399"));
            pCard.setBackground(pBg);

            FrameLayout pHpTrack = new FrameLayout(this);
            GradientDrawable pTrackBg = new GradientDrawable();
            pTrackBg.setCornerRadius(dpToPx(4));
            pTrackBg.setColor(Color.parseColor("#FF1E293B"));
            pHpTrack.setBackground(pTrackBg);
            LinearLayout.LayoutParams pTrackLp = new LinearLayout.LayoutParams(dpToPx(80), dpToPx(6));

            invasionPlayerHpFill = new View(this);
            GradientDrawable pFillBg = new GradientDrawable();
            pFillBg.setCornerRadius(dpToPx(4));
            pFillBg.setColor(Color.parseColor("#10B981"));
            invasionPlayerHpFill.setBackground(pFillBg);
            pHpTrack.addView(invasionPlayerHpFill, new FrameLayout.LayoutParams(dpToPx(80), FrameLayout.LayoutParams.MATCH_PARENT));
            pCard.addView(pHpTrack, pTrackLp);

            invasionPlayerHpText = new TextView(this);
            invasionPlayerHpText.setText(invPlayerHp + "/" + invPlayerMaxHp);
            invasionPlayerHpText.setTextColor(Color.parseColor("#A7F3D0"));
            invasionPlayerHpText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 8.5f);
            pCard.addView(invasionPlayerHpText);

            invasionPlayerHudContainer.addView(pCard);

            invasionPlayerDmgText = new TextView(this);
            invasionPlayerDmgText.setText("");
            invasionPlayerDmgText.setTextColor(Color.parseColor("#FB7185"));
            invasionPlayerDmgText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
            invasionPlayerDmgText.setTypeface(Typeface.DEFAULT_BOLD);
            invasionPlayerDmgText.setVisibility(View.INVISIBLE);
            invasionPlayerHudContainer.addView(invasionPlayerDmgText);

            invasionPlayerHudParams = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.WRAP_CONTENT,
                layoutType,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                PixelFormat.TRANSLUCENT
            );
            invasionPlayerHudParams.gravity = Gravity.TOP | Gravity.START;
            invasionPlayerHudParams.x = Math.max(dpToPx(8), Math.min(screenW - dpToPx(104), playerCenterX - dpToPx(46)));
            invasionPlayerHudParams.y = Math.max(dpToPx(82), Math.round(invPlayerBaseY - dpToPx(40)));
            windowManager.addView(invasionPlayerHudContainer, invasionPlayerHudParams);
        } catch (Exception ignored) {}

        // 4. Tappable Assist Button centered below the expanded overlay
        try {
            invasionAssistBtn = new TextView(this);
            invasionAssistBtn.setGravity(Gravity.CENTER);
            invasionAssistBtn.setPadding(dpToPx(14), dpToPx(7), dpToPx(14), dpToPx(7));
            invasionAssistBtn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10.5f);
            invasionAssistBtn.setTypeface(Typeface.DEFAULT_BOLD);
            invasionAssistBtn.setTextColor(Color.WHITE);
            invasionAssistBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    v.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
                    triggerNativeInvasionAssist();
                }
            });

            invasionAssistParams = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.WRAP_CONTENT,
                layoutType,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                PixelFormat.TRANSLUCENT
            );
            invasionAssistParams.gravity = Gravity.TOP | Gravity.START;
            invasionAssistParams.x = Math.max(dpToPx(8), Math.round(invPlayerBaseX + (invExpandedW - dpToPx(122)) * 0.5f));
            invasionAssistParams.y = Math.min(screenH - dpToPx(56), Math.round(invPlayerBaseY + viewH - dpToPx(8)));
            windowManager.addView(invasionAssistBtn, invasionAssistParams);
            refreshInvasionHpBars();
        } catch (Exception ignored) {}

        physicsHandler.removeCallbacks(invasionTurnRunnable);
        physicsHandler.postDelayed(invasionTurnRunnable, 1300L);
    }

    private void refreshInvasionHpBars() {
        try {
            if (invasionEnemyHpFill != null && invasionEnemyHpText != null) {
                float ratio = Math.max(0f, Math.min(1f, invEnemyHp / (float) Math.max(1, invEnemyMaxHp)));
                android.view.ViewGroup.LayoutParams lp = invasionEnemyHpFill.getLayoutParams();
                if (lp != null) {
                    lp.width = Math.max(0, Math.round(dpToPx(88) * ratio));
                    invasionEnemyHpFill.setLayoutParams(lp);
                }
                invasionEnemyHpText.setText(invEnemyHp + "/" + invEnemyMaxHp);
            }
            if (invasionPlayerHpFill != null && invasionPlayerHpText != null) {
                float ratio = Math.max(0f, Math.min(1f, invPlayerHp / (float) Math.max(1, invPlayerMaxHp)));
                android.view.ViewGroup.LayoutParams lp = invasionPlayerHpFill.getLayoutParams();
                if (lp != null) {
                    lp.width = Math.max(0, Math.round(dpToPx(80) * ratio));
                    invasionPlayerHpFill.setLayoutParams(lp);
                }
                invasionPlayerHpText.setText(invPlayerHp + "/" + invPlayerMaxHp);
                GradientDrawable pFillBg = new GradientDrawable();
                pFillBg.setCornerRadius(dpToPx(4));
                pFillBg.setColor(ratio <= 0.3f ? Color.parseColor("#F43F5E") : Color.parseColor("#10B981"));
                invasionPlayerHpFill.setBackground(pFillBg);
            }
            if (invasionAssistBtn != null) {
                if (invasionResolved) {
                    invasionAssistBtn.setVisibility(View.GONE);
                } else {
                    invasionAssistBtn.setVisibility(View.VISIBLE);
                    GradientDrawable btnBg = new GradientDrawable();
                    btnBg.setCornerRadius(dpToPx(14));
                    if (!invasionNextAttackerPlayer) {
                        btnBg.setColor(invasionGuardReady ? Color.parseColor("#FF0284C7") : Color.parseColor("#E60F172A"));
                        btnBg.setStroke(dpToPx(1), Color.parseColor("#38BDF8"));
                        invasionAssistBtn.setText(invasionGuardReady ? "🛡️ GUARD SET" : "🛡️ ASSIST GUARD");
                        invasionAssistBtn.setEnabled(!invasionGuardReady);
                        invasionAssistBtn.setAlpha(invasionGuardReady ? 0.72f : 1f);
                    } else {
                        btnBg.setColor(invasionStrikeUsedThisTurn ? Color.parseColor("#AA334155") : Color.parseColor("#E6B45309"));
                        btnBg.setStroke(dpToPx(1), invasionStrikeUsedThisTurn ? Color.parseColor("#94A3B8") : Color.parseColor("#FDE047"));
                        invasionAssistBtn.setText(invasionStrikeUsedThisTurn ? "⚔️ STRIKE USED" : "⚔️ TAP STRIKE");
                        invasionAssistBtn.setEnabled(!invasionStrikeUsedThisTurn);
                        invasionAssistBtn.setAlpha(invasionStrikeUsedThisTurn ? 0.65f : 1f);
                    }
                    invasionAssistBtn.setBackground(btnBg);
                }
            }
        } catch (Exception ignored) {}
    }

    private void resetInvasionStrikeVisuals() {
        try {
            if (webView != null) {
                webView.evaluateJavascript(
                    "if(window.setInvasionStrike){window.setInvasionStrike('player',false);window.setInvasionStrike('enemy',false);}" +
                    "if(window.setInvasionHurt){window.setInvasionHurt('player',false);window.setInvasionHurt('enemy',false);}",
                    null
                );
            }
            if (invasionEnemyDmgText != null) invasionEnemyDmgText.setVisibility(View.INVISIBLE);
            if (invasionPlayerDmgText != null) invasionPlayerDmgText.setVisibility(View.INVISIBLE);
        } catch (Exception ignored) {}
    }

    private void triggerNativeInvasionAssist() {
        if (!invasionActive || invasionResolved || invCurEnemy == null) return;
        if (!invasionNextAttackerPlayer) {
            if (invasionGuardReady) return;
            invasionGuardReady = true;
            invasionAssistsUsed++;
            if (invasionBannerText != null) {
                invasionBannerText.setText("🛡️ Guard Ready! Reducing next hit!");
            }
            refreshInvasionHpBars();
            return;
        }
        if (invasionStrikeUsedThisTurn) return;
        invasionStrikeUsedThisTurn = true;
        invasionAssistsUsed++;
        float elMult = getInvasionElementMult(invPlayerMoveElement, invCurEnemy.optString("el", "neutral"));
        int pulseDmg = Math.max(4, Math.round(Math.max(8, invPlayerOffense * 0.28f - invCurEnemy.optInt("def", 15) * 0.10f) * elMult));
        invEnemyHp = Math.max(0, invEnemyHp - pulseDmg);
        try {
            if (webView != null) {
                String safeEl = (invPlayerMoveElement != null ? invPlayerMoveElement : "neutral").replace("'", "");
                webView.evaluateJavascript(
                    "if(window.setInvasionStrike)window.setInvasionStrike('player',true);" +
                    "if(window.setInvasionHurt)window.setInvasionHurt('enemy',true);" +
                    "if(window.playInvasionAttack)window.playInvasionAttack('player','" + safeEl + "','Assist Pulse',false);",
                    null
                );
            }
            if (invasionEnemyDmgText != null) {
                invasionEnemyDmgText.setText("-" + pulseDmg + "!");
                invasionEnemyDmgText.setVisibility(View.VISIBLE);
            }
        } catch (Exception ignored) {}
        refreshInvasionHpBars();
        physicsHandler.removeCallbacks(invasionFxResetRunnable);
        physicsHandler.postDelayed(invasionFxResetRunnable, 320L);
        if (invEnemyHp <= 0) {
            finishNativeInvasion(true);
        }
    }

    private void stepInvasionTurn() {
        if (!isRunning || !invasionActive || invasionResolved || invCurEnemy == null) return;
        boolean playerTurn = invasionNextAttackerPlayer;
        float atk = playerTurn ? invPlayerOffense : invCurEnemy.optInt("atk", 25);
        float def = playerTurn ? invCurEnemy.optInt("def", 15) : invPlayerDefense;
        float spd = playerTurn ? invPlayerSpeed : invCurEnemy.optInt("spd", 20);
        float power = playerTurn ? invPlayerMovePower : invCurEnemy.optInt("movePower", 48);
        String moveEl = playerTurn ? invPlayerMoveElement : invCurEnemy.optString("moveEl", "neutral");
        String defEl = playerTurn ? invCurEnemy.optString("el", "neutral") : invPlayerElement;
        String enemyName = invCurEnemy.optString("name", "Wild Digimon");

        float elMult = getInvasionElementMult(moveEl, defEl);
        float critChance = Math.min(0.45f, 0.08f + spd / 1200f + (playerTurn ? invPlayerCritBonus : 0f));
        boolean crit = random.nextFloat() < critChance;
        float variance = 0.9f + random.nextFloat() * 0.22f;
        float rawBase = Math.max(10f, atk * 0.68f - def * 0.28f) * (0.85f + power / 110f);
        boolean guarded = !playerTurn && invasionGuardReady;
        int dmg = Math.max(guarded ? 3 : 6, Math.round(rawBase * elMult * (crit ? 1.45f : 1f) * variance * (guarded ? 0.4f : 1f)));

        if (playerTurn) {
            int vamp = invPlayerLifestealPct > 0f ? Math.round(dmg * invPlayerLifestealPct) : 0;
            invEnemyHp = Math.max(0, invEnemyHp - dmg);
            invPlayerHp = Math.min(invPlayerMaxHp, invPlayerHp + vamp);
            if (invasionBannerText != null) {
                invasionBannerText.setText(currentSpeciesName + ": " + invPlayerMoveName + (crit ? " CRIT!" : "!"));
            }
            try {
                if (webView != null) {
                    String safeEl = (moveEl != null ? moveEl : "neutral").replace("'", "");
                    String safeMn = (invPlayerMoveName != null ? invPlayerMoveName : "").replace("\\", "").replace("'", "");
                    webView.evaluateJavascript(
                        "if(window.setInvasionStrike)window.setInvasionStrike('player',true);" +
                        "if(window.setInvasionHurt)window.setInvasionHurt('enemy',true);" +
                        "if(window.playInvasionAttack)window.playInvasionAttack('player','" + safeEl + "','" + safeMn + "'," + (crit ? "true" : "false") + ");",
                        null
                    );
                }
                if (invasionEnemyDmgText != null) {
                    invasionEnemyDmgText.setText((crit ? "CRIT " : "") + "-" + dmg + "!");
                    invasionEnemyDmgText.setVisibility(View.VISIBLE);
                }
            } catch (Exception ignored) {}
        } else {
            invasionGuardReady = false;
            invPlayerHp = Math.max(0, invPlayerHp - dmg);
            if (invasionBannerText != null) {
                invasionBannerText.setText(enemyName + ": " + invCurEnemy.optString("moveName", "Clash") + (guarded ? " (Guarded)" : "!"));
            }
            try {
                if (webView != null) {
                    String safeEl = (moveEl != null ? moveEl : "neutral").replace("'", "");
                    String safeMn = invCurEnemy.optString("moveName", "Clash").replace("\\", "").replace("'", "");
                    webView.evaluateJavascript(
                        "if(window.setInvasionStrike)window.setInvasionStrike('enemy',true);" +
                        "if(window.setInvasionHurt)window.setInvasionHurt('player',true);" +
                        "if(window.playInvasionAttack)window.playInvasionAttack('enemy','" + safeEl + "','" + safeMn + "'," + (crit ? "true" : "false") + ");",
                        null
                    );
                }
                if (invasionPlayerDmgText != null) {
                    invasionPlayerDmgText.setText((crit ? "CRIT " : "") + "-" + dmg + "!");
                    invasionPlayerDmgText.setVisibility(View.VISIBLE);
                }
            } catch (Exception ignored) {}
        }

        if (floatingView != null) {
            floatingView.performHapticFeedback(crit ? HapticFeedbackConstants.LONG_PRESS : HapticFeedbackConstants.VIRTUAL_KEY);
        }

        refreshInvasionHpBars();
        physicsHandler.removeCallbacks(invasionFxResetRunnable);
        physicsHandler.postDelayed(invasionFxResetRunnable, 360L);

        if (invEnemyHp <= 0 || invPlayerHp <= 0) {
            finishNativeInvasion(invEnemyHp <= 0);
            return;
        }
        invasionNextAttackerPlayer = !playerTurn;
        invasionStrikeUsedThisTurn = false;
        refreshInvasionHpBars();
        physicsHandler.removeCallbacks(invasionTurnRunnable);
        physicsHandler.postDelayed(invasionTurnRunnable, INVASION_TURN_MS);
    }

    private void finishNativeInvasion(boolean playerWon) {
        if (invasionResolved || invCurEnemy == null) return;
        invasionResolved = true;
        invasionWon = playerWon;
        physicsHandler.removeCallbacks(invasionTurnRunnable);

        boolean isBossRift = invCurEnemy.optBoolean("isBossRift", false);
        String enemyId = invCurEnemy.optString("id", "agumon");
        String enemyName = invCurEnemy.optString("name", "Wild Digimon");
        String enemyStage = invCurEnemy.optString("stage", "rookie");
        int enemyIdx = Math.max(1, invCurEnemy.optInt("stageIdx", 1));
        int damageTaken = Math.max(0, invasionStartPlayerHp - invPlayerHp);
        int baseWinBits = isBossRift ? 48 + enemyIdx * 18 : Math.max(18, 22 + enemyIdx * 14);
        int bitsDelta = playerWon ? Math.round(baseWinBits * invPlayerBitsMult) : 0;
        int battleExpGain = playerWon ? (isBossRift ? 34 + enemyIdx * 10 : Math.max(12, 10 + enemyIdx * 7)) : 4;
        int dpGain = playerWon ? (isBossRift ? 8 + enemyIdx : 4 + enemyIdx) : 1;
        int happinessDelta = playerWon ? (isBossRift ? 8 : 4) : -12;
        int dataShardsGain = playerWon ? (isBossRift ? 3 : 1) : 0;
        int bossCoreGain = playerWon && isBossRift ? 1 : 0;
        int recoverySmallGain = playerWon && isBossRift ? 1 : 0;

        petBattlesTotal++;
        if (playerWon) petBattlesWon++;
        petHappiness = Math.max(0, Math.min(100, petHappiness + happinessDelta));
        isPetInjured = invPlayerHp <= Math.round(invPlayerMaxHp * 0.45f);
        if (!playerWon) {
            invPlayerHp = 0;
            isPetUnconscious = true;
        } else {
            isPetUnconscious = false;
        }

        try {
            SharedPreferences prefs = getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE);
            String existingRaw = prefs.getString("pendingInvasionsJson", "[]");
            JSONArray arr;
            try {
                arr = new JSONArray(existingRaw);
            } catch (Exception e) {
                arr = new JSONArray();
            }
            JSONObject res = new JSONObject();
            res.put("won", playerWon);
            res.put("enemySpeciesId", enemyId);
            res.put("enemyName", enemyName);
            res.put("enemyStage", enemyStage);
            res.put("remainingHp", invPlayerHp);
            res.put("maxHp", invPlayerMaxHp);
            res.put("damageTaken", damageTaken);
            res.put("bitsDelta", bitsDelta);
            res.put("battleExpGain", battleExpGain);
            res.put("dpGain", dpGain);
            res.put("happinessDelta", happinessDelta);
            res.put("isBossRift", isBossRift);
            res.put("dataShardsGain", dataShardsGain);
            res.put("bossCoreGain", bossCoreGain);
            res.put("recoverySmallGain", recoverySmallGain);
            res.put("assistsUsed", invasionAssistsUsed);
            arr.put(res);
            lastHpRegenAtMs = System.currentTimeMillis();
            prefs.edit()
                .putString("pendingInvasionsJson", arr.toString())
                .putInt("savedInvPlayerHp", invPlayerHp)
                .putLong("lastHpRegenAtMs", lastHpRegenAtMs)
                .putInt("savedBattlesWon", petBattlesWon)
                .putInt("savedBattlesTotal", petBattlesTotal)
                .putBoolean("lastKnownIsInjured", isPetInjured)
                .putBoolean("savedIsUnconscious", isPetUnconscious)
                .apply();
        } catch (Exception ignored) {}
        refreshNeedsBubbleState();

        if (invasionBannerText != null && invasionBannerContainer != null) {
            GradientDrawable bBg = new GradientDrawable();
            bBg.setCornerRadius(dpToPx(14));
            bBg.setColor(playerWon ? Color.parseColor("#E6064E3B") : Color.parseColor("#E64C0519"));
            bBg.setStroke(dpToPx(2), playerWon ? Color.parseColor("#34D399") : Color.parseColor("#FB7185"));
            invasionBannerContainer.setBackground(bBg);
            if (playerWon) {
                invasionBannerText.setText(isBossRift
                    ? "⚡ Rift Cleared! +" + bitsDelta + " Bits +1 Core"
                    : "⚔️ Beat " + enemyName + "! +" + bitsDelta + " Bits");
            } else {
                invasionBannerText.setText("💫 Unconscious! Open app or double-tap for Med");
            }
        }
        refreshInvasionHpBars();
        syncVisualState("idle", true, "", null);
        if (!playerWon && webView != null) {
            try {
                webView.evaluateJavascript("if(window.setPetUnconscious)window.setPetUnconscious(true);", null);
            } catch (Exception ignored) {}
        }
        if (floatingView != null) {
            floatingView.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS);
        }
        physicsHandler.removeCallbacks(invasionCleanupRunnable);
        physicsHandler.postDelayed(invasionCleanupRunnable, 2400L);
    }

    private void cleanupInvasionWindows() {
        physicsHandler.removeCallbacks(invasionTurnRunnable);
        physicsHandler.removeCallbacks(invasionCleanupRunnable);
        physicsHandler.removeCallbacks(invasionFxResetRunnable);
        boolean wasActive = invasionActive || preInvasionViewW > 0;
        invasionActive = false;
        invasionResolved = false;
        invasionGuardReady = false;
        invasionStrikeUsedThisTurn = false;
        invCurEnemy = null;

        if (webView != null) {
            try {
                webView.evaluateJavascript(
                    "if(window.exitInvasionMode)window.exitInvasionMode();"
                    + "if(window.setPetUnconscious)window.setPetUnconscious(" + (isPetUnconscious ? "true" : "false") + ");",
                    null
                );
            } catch (Exception ignored) {}
        }

        if (wasActive && preInvasionViewW > 0 && params != null && floatingView != null && windowManager != null) {
            int restoreW = preInvasionViewW;
            preInvasionViewW = 0;
            invExpandedW = 0;
            viewW = restoreW;
            params.width = restoreW;
            params.height = viewH;
            posX = Math.max(-dpToPx(4), Math.min(Math.max(0, screenW - restoreW + dpToPx(4)), preInvasionPosX));
            posY = Math.max(0, Math.min(Math.max(0, screenH - viewH), preInvasionPosY));
            applyWindowPosition();
        } else {
            preInvasionViewW = 0;
            invExpandedW = 0;
        }
        applyWindowDimensionsForSleepState(isPetSleeping || isPetUnconscious);

        if (windowManager != null) {
            if (invasionBannerContainer != null) {
                try { windowManager.removeView(invasionBannerContainer); } catch (Exception ignored) {}
                invasionBannerContainer = null;
                invasionBannerText = null;
            }
            if (invasionEnemyHudContainer != null) {
                try { windowManager.removeView(invasionEnemyHudContainer); } catch (Exception ignored) {}
                invasionEnemyHudContainer = null;
            }
            if (invasionPlayerHudContainer != null) {
                try { windowManager.removeView(invasionPlayerHudContainer); } catch (Exception ignored) {}
                invasionPlayerHudContainer = null;
            }
            if (invasionAssistBtn != null) {
                try { windowManager.removeView(invasionAssistBtn); } catch (Exception ignored) {}
                invasionAssistBtn = null;
            }
        }
        invasionEnemyNameText = null;
        invasionEnemyHpFill = null;
        invasionEnemyHpText = null;
        invasionEnemyDmgText = null;
        invasionPlayerHpFill = null;
        invasionPlayerHpText = null;
        invasionPlayerDmgText = null;
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        super.onTaskRemoved(rootIntent);
        SharedPreferences syncPrefs = getSharedPreferences("digipet_overlay_sync", MODE_PRIVATE);
        boolean shouldKeepRunning = syncPrefs.getBoolean("overlayShouldRun", false)
            && !isDepartingForBattle
            && (Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(this));
        if (!shouldKeepRunning) {
            return;
        }
        try {
            Intent restartIntent = new Intent(getApplicationContext(), FloatingPetService.class);
            restartIntent.setAction("RESTORE_STICKY");
            int piFlags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
                ? PendingIntent.FLAG_ONE_SHOT | PendingIntent.FLAG_IMMUTABLE
                : PendingIntent.FLAG_ONE_SHOT;
            PendingIntent pi = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? PendingIntent.getForegroundService(getApplicationContext(), 4199, restartIntent, piFlags)
                : PendingIntent.getService(getApplicationContext(), 4199, restartIntent, piFlags);
            AlarmManager am = (AlarmManager) getSystemService(Context.ALARM_SERVICE);
            if (am != null) {
                long triggerAt = SystemClock.elapsedRealtime() + 600L;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, triggerAt, pi);
                } else {
                    am.set(AlarmManager.ELAPSED_REALTIME_WAKEUP, triggerAt, pi);
                }
            }
        } catch (Exception ignored) {
            // Safe guard
        }
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        isRunning = false;
        isDepartingForBattle = false;
        physicsStarted = false;
        stopOverlayTts();
        if (overlayTts != null) {
            try {
                overlayTts.shutdown();
            } catch (Exception ignored) {}
            overlayTts = null;
        }
        overlayTtsReady = false;
        unregisterScreenReceiver();
        stopForegroundCompat();
        physicsHandler.removeCallbacksAndMessages(null);
        OverlayPlugin.notifyOverlayStateChanged(false);
        stopFloatBall(false);
        cleanupInvasionWindows();
        if (chatContainer != null && windowManager != null) {
            try {
                windowManager.removeView(chatContainer);
            } catch (Exception ignored) {
                // safe ignore
            }
            chatContainer = null;
        }
        if (hudButtonsContainer != null && windowManager != null) {
            try {
                windowManager.removeView(hudButtonsContainer);
            } catch (Exception ignored) {
                // safe ignore
            }
            hudButtonsContainer = null;
        }
        if (hudStatsContainer != null && windowManager != null) {
            try {
                windowManager.removeView(hudStatsContainer);
            } catch (Exception ignored) {
                // safe ignore
            }
            hudStatsContainer = null;
        }
        if (dismissContainer != null && windowManager != null) {
            try {
                windowManager.removeView(dismissContainer);
            } catch (Exception ignored) {
                // safe ignore
            }
            dismissContainer = null;
        }
        if (bubbleContainer != null && windowManager != null) {
            try {
                windowManager.removeView(bubbleContainer);
            } catch (Exception ignored) {
                // safe ignore
            }
            bubbleContainer = null;
        }
        if (needsBubbleContainer != null && windowManager != null) {
            try {
                windowManager.removeView(needsBubbleContainer);
            } catch (Exception ignored) {
                // safe ignore
            }
            needsBubbleContainer = null;
        }
        clearPoopWindows();
        if (floatingView != null && windowManager != null) {
            try {
                floatingView.setAlpha(0f);
                floatingView.setVisibility(View.GONE);
                if (floatingView instanceof android.view.ViewGroup) {
                    ((android.view.ViewGroup) floatingView).removeAllViews();
                }
                windowManager.removeViewImmediate(floatingView);
            } catch (Exception e) {
                try {
                    windowManager.removeView(floatingView);
                } catch (Exception ignored) {
                    // safe ignore
                }
            }
            floatingView = null;
        }
        if (webView != null) {
            try {
                webView.evaluateJavascript("window.__overlayStopped=true;", null);
                webView.stopLoading();
                webView.loadUrl("about:blank");
                webView.onPause();
                webView.clearHistory();
                webView.removeAllViews();
                webView.destroy();
            } catch (Exception ignored) {
                // safe ignore
            }
            webView = null;
        }
    }
}
