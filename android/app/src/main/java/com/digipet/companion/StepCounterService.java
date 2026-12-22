package com.digipet.companion;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.IBinder;
import androidx.core.app.NotificationCompat;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Low-power background pedometer foreground service.
 * Uses hardware TYPE_STEP_COUNTER when available (counted on the sensor hub even when the CPU sleeps),
 * falling back to TYPE_STEP_DETECTOR or accelerometer peak detection on devices without a step sensor.
 */
public class StepCounterService extends Service implements SensorEventListener {
    public static final String PREFS_NAME = "digipet_pedometer_prefs";
    public static final String KEY_ENABLED = "enabled";
    public static final String KEY_PARTNER_NAME = "partner_name";
    public static final String KEY_DATE_KEY = "date_key";
    public static final String KEY_TODAY_STEPS = "today_steps";
    public static final String KEY_PENDING_STEPS = "pending_steps";
    public static final String KEY_LAST_SENSOR_VALUE = "last_sensor_value";
    public static final String KEY_SENSOR_TYPE = "sensor_type";

    public static final String ACTION_START = "com.digipet.companion.PEDOMETER_START";
    public static final String ACTION_STOP = "com.digipet.companion.PEDOMETER_STOP";
    public static final String ACTION_UPDATE_NAME = "com.digipet.companion.PEDOMETER_UPDATE_NAME";

    private static final String CHANNEL_ID = "digipet_pedometer_channel";
    private static final int NOTIFICATION_ID = 4201;
    private static final long NOTIF_THROTTLE_MS = 3000L;

    public static volatile boolean isServiceRunning = false;

    private SensorManager sensorManager;
    private Sensor activeSensor;
    private String activeSensorType = "none";
    private long lastAccelStepMs = 0L;
    private long lastNotifUpdateMs = 0L;
    private float lastAccelMag = 9.81f;
    private boolean accelArmed = true;

    public static String getTodayKey() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    public static String detectBestSensorType(Context ctx) {
        SensorManager sm = (SensorManager) ctx.getSystemService(Context.SENSOR_SERVICE);
        if (sm == null) return "none";
        if (sm.getDefaultSensor(Sensor.TYPE_STEP_COUNTER) != null) return "step_counter";
        if (sm.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR) != null) return "step_detector";
        if (sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER) != null) return "accelerometer";
        return "none";
    }

    private static void ensureDateRolledOver(SharedPreferences prefs) {
        String today = getTodayKey();
        String savedDate = prefs.getString(KEY_DATE_KEY, "");
        if (!today.equals(savedDate)) {
            prefs.edit()
                .putString(KEY_DATE_KEY, today)
                .putInt(KEY_TODAY_STEPS, 0)
                .apply();
        }
    }

    @Override
    public void onCreate() {
        super.onCreate();
        sensorManager = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : ACTION_START;
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);

        if (ACTION_STOP.equals(action)) {
            prefs.edit()
                .putBoolean(KEY_ENABLED, false)
                .putLong(KEY_LAST_SENSOR_VALUE, -1L)
                .apply();
            OverlayPlugin.notifyPedometerStateChanged(false);
            stopSensor();
            stopForegroundCompat();
            isServiceRunning = false;
            stopSelf();
            return START_NOT_STICKY;
        }

        if (intent != null && intent.hasExtra(KEY_PARTNER_NAME)) {
            String name = intent.getStringExtra(KEY_PARTNER_NAME);
            if (name != null && !name.trim().isEmpty()) {
                prefs.edit().putString(KEY_PARTNER_NAME, name.trim()).apply();
            }
        }

        if (ACTION_UPDATE_NAME.equals(action)) {
            if (isServiceRunning) {
                updateNotification(prefs);
            }
            return START_STICKY;
        }

        // If Android restarts us with null intent after task kill, respect saved enabled flag.
        if (intent == null && !prefs.getBoolean(KEY_ENABLED, false)) {
            stopSelf();
            return START_NOT_STICKY;
        }

        ensureDateRolledOver(prefs);
        prefs.edit().putBoolean(KEY_ENABLED, true).apply();

        if (!startForegroundCompat(prefs)) {
            prefs.edit().putBoolean(KEY_ENABLED, false).apply();
            OverlayPlugin.notifyPedometerStateChanged(false);
            isServiceRunning = false;
            stopSelf();
            return START_NOT_STICKY;
        }

        isServiceRunning = true;
        registerBestSensor(prefs);
        OverlayPlugin.notifyPedometerStateChanged(true);
        return START_STICKY;
    }

    private void registerBestSensor(SharedPreferences prefs) {
        stopSensor();
        if (sensorManager == null) {
            activeSensorType = "none";
            prefs.edit().putString(KEY_SENSOR_TYPE, activeSensorType).apply();
            return;
        }

        Sensor stepCounter = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
        if (stepCounter != null) {
            activeSensor = stepCounter;
            activeSensorType = "step_counter";
            sensorManager.registerListener(this, activeSensor, SensorManager.SENSOR_DELAY_NORMAL);
        } else {
            Sensor stepDetector = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR);
            if (stepDetector != null) {
                activeSensor = stepDetector;
                activeSensorType = "step_detector";
                sensorManager.registerListener(this, activeSensor, SensorManager.SENSOR_DELAY_NORMAL);
            } else {
                Sensor accel = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
                if (accel != null) {
                    activeSensor = accel;
                    activeSensorType = "accelerometer";
                    sensorManager.registerListener(this, activeSensor, SensorManager.SENSOR_DELAY_UI);
                } else {
                    activeSensor = null;
                    activeSensorType = "none";
                }
            }
        }
        prefs.edit().putString(KEY_SENSOR_TYPE, activeSensorType).apply();
    }

    private void stopSensor() {
        if (sensorManager != null && activeSensor != null) {
            try {
                sensorManager.unregisterListener(this, activeSensor);
            } catch (Exception ignored) {}
        }
        activeSensor = null;
    }

    private void recordStepDelta(int delta) {
        if (delta <= 0) return;
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        ensureDateRolledOver(prefs);
        int today = prefs.getInt(KEY_TODAY_STEPS, 0) + delta;
        int pending = prefs.getInt(KEY_PENDING_STEPS, 0) + delta;
        prefs.edit()
            .putInt(KEY_TODAY_STEPS, today)
            .putInt(KEY_PENDING_STEPS, pending)
            .apply();

        OverlayPlugin.notifyStepsUpdated(delta, today);

        long now = System.currentTimeMillis();
        if (now - lastNotifUpdateMs >= NOTIF_THROTTLE_MS) {
            lastNotifUpdateMs = now;
            updateNotification(prefs);
        }
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event == null || event.sensor == null || event.values == null || event.values.length == 0) {
            return;
        }
        int type = event.sensor.getType();
        if (type == Sensor.TYPE_STEP_COUNTER) {
            long totalSinceBoot = Math.round(event.values[0]);
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            long last = prefs.getLong(KEY_LAST_SENSOR_VALUE, -1L);
            if (last < 0L) {
                // First reading after enabling: establish baseline without dumping old boot steps.
                prefs.edit().putLong(KEY_LAST_SENSOR_VALUE, totalSinceBoot).apply();
                return;
            }
            int delta;
            if (totalSinceBoot >= last) {
                delta = (int) Math.min(totalSinceBoot - last, 50000L);
            } else {
                // Device rebooted and hardware counter restarted from 0.
                delta = (int) Math.min(totalSinceBoot, 5000L);
            }
            prefs.edit().putLong(KEY_LAST_SENSOR_VALUE, totalSinceBoot).apply();
            if (delta > 0) {
                recordStepDelta(delta);
            }
        } else if (type == Sensor.TYPE_STEP_DETECTOR) {
            int count = Math.max(1, Math.round(event.values[0]));
            recordStepDelta(count);
        } else if (type == Sensor.TYPE_ACCELEROMETER && event.values.length >= 3) {
            float x = event.values[0];
            float y = event.values[1];
            float z = event.values[2];
            float mag = (float) Math.sqrt(x * x + y * y + z * z);
            float smoothed = lastAccelMag * 0.7f + mag * 0.3f;
            lastAccelMag = smoothed;
            long now = System.currentTimeMillis();
            if (smoothed > 12.2f && accelArmed && now - lastAccelStepMs > 340L) {
                accelArmed = false;
                lastAccelStepMs = now;
                recordStepDelta(1);
            } else if (smoothed < 10.6f) {
                accelArmed = true;
            }
        }
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        // No-op
    }

    private Notification buildNotification(SharedPreferences prefs) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID,
                    "Digivice Pedometer",
                    NotificationManager.IMPORTANCE_MIN
                );
                ch.setDescription("Counts steps in the background for your Digi-partner.");
                ch.setShowBadge(false);
                ch.setSound(null, null);
                ch.enableVibration(false);
                ch.enableLights(false);
                ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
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
        PendingIntent openPi = PendingIntent.getActivity(this, 4201, openIntent, piFlags);

        Intent stopIntent = new Intent(this, StepCounterService.class);
        stopIntent.setAction(ACTION_STOP);
        PendingIntent stopPi = PendingIntent.getService(this, 4202, stopIntent, piFlags);

        String partner = prefs.getString(KEY_PARTNER_NAME, "Partner");
        int todaySteps = prefs.getInt(KEY_TODAY_STEPS, 0);

        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle("Walking with " + partner)
            .setContentText(todaySteps + " steps today · Tap to open Digivice")
            .setPriority(NotificationCompat.PRIORITY_MIN)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setOngoing(true)
            .setSilent(true)
            .setShowWhen(false)
            .setLocalOnly(true)
            .setContentIntent(openPi)
            .addAction(0, "Turn Off", stopPi)
            .build();
    }

    private boolean startForegroundCompat(SharedPreferences prefs) {
        try {
            Notification notification = buildNotification(prefs);
            if (Build.VERSION.SDK_INT >= 34) {
                startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH);
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }
            return true;
        } catch (Exception ignored) {
            return false;
        }
    }

    private void updateNotification(SharedPreferences prefs) {
        try {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.notify(NOTIFICATION_ID, buildNotification(prefs));
            }
        } catch (Exception ignored) {}
    }

    private void stopForegroundCompat() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                stopForeground(STOP_FOREGROUND_REMOVE);
            } else {
                stopForeground(true);
            }
        } catch (Exception ignored) {}
    }

    @Override
    public void onDestroy() {
        stopSensor();
        isServiceRunning = false;
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
