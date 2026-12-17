package com.solonovate.dour;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;

/**
 * Offline local scheduled notification receiver for daily Micro-Words & Streak Rescue.
 * Zero third-party dependencies, battery-friendly inexact repeating alarms, works offline.
 */
public class MicroWordReminderReceiver extends BroadcastReceiver {
    public static final String PREFS_NAME = "dour_notifications_prefs";
    public static final String KEY_PAYLOAD = "daily_payload_json";
    public static final String KEY_WORD_CURSOR = "word_cursor_idx";
    private static final String CHANNEL_ID = "dour_micro_words";
    private static final String EXTRA_KIND = "kind";
    private static final int MAX_WORD_SLOTS = 3;
    private static final int REQ_WORD_BASE = 4100;
    private static final int REQ_STREAK_RESCUE = 4200;

    @Override
    public void onReceive(Context context, Intent intent) {
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String raw = prefs.getString(KEY_PAYLOAD, null);
            if (raw == null || raw.isEmpty()) return;

            JSONObject payload = new JSONObject(raw);
            String kind = intent.getStringExtra(EXTRA_KIND);
            String title;
            String body;
            int notifId;

            if ("streak".equals(kind)) {
                title = payload.optString("rescueTitle", "🔥 استریکت در خطره!");
                body = payload.optString("rescueBody", "فقط یک راند ۶۰ ثانیه‌ای بزن تا استریکت نسوزه!");
                notifId = REQ_STREAK_RESCUE;
            } else {
                JSONArray words = payload.optJSONArray("words");
                if (words == null || words.length() == 0) return;
                int cursor = prefs.getInt(KEY_WORD_CURSOR, 0);
                JSONObject item = words.optJSONObject(cursor % words.length());
                if (item == null) return;
                title = item.optString("title", "💡 کلمهٔ امروز");
                body = item.optString("body", "لمس کن تا در ۶۰ ثانیه تمرینش کنی!");
                prefs.edit().putInt(KEY_WORD_CURSOR, (cursor + 1) % words.length()).apply();
                notifId = REQ_WORD_BASE + (cursor % 10);
            }

            showNotification(context, notifId, title, body);
        } catch (Exception ignored) {
            // Never crash background receiver
        }
    }

    private void showNotification(Context context, int notifId, String title, String body) {
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Daily Words & Streak",
                NotificationManager.IMPORTANCE_DEFAULT
            );
            channel.setDescription("Daily micro-learning words and evening streak reminders");
            nm.createNotificationChannel(channel);
        }

        Intent launch = new Intent(context, MainActivity.class);
        launch.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
        PendingIntent contentIntent = PendingIntent.getActivity(context, notifId, launch, piFlags);

        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? new Notification.Builder(context, CHANNEL_ID)
            : new Notification.Builder(context);

        builder
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new Notification.BigTextStyle().bigText(body))
            .setAutoCancel(true)
            .setContentIntent(contentIntent);

        nm.notify(notifId, builder.build());
    }

    public static boolean scheduleFromPayload(Context context, String payloadJson) {
        try {
            if (payloadJson == null || payloadJson.trim().isEmpty()) return false;
            JSONObject payload = new JSONObject(payloadJson);
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().putString(KEY_PAYLOAD, payloadJson).apply();

            cancelAll(context, false);

            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return false;

            JSONArray hours = payload.optJSONArray("hours");
            if (hours != null) {
                int count = Math.min(MAX_WORD_SLOTS, hours.length());
                for (int i = 0; i < count; i++) {
                    int hour = hours.optInt(i, 10 + i * 5);
                    scheduleDailyHour(context, am, REQ_WORD_BASE + i, "word", hour, 0);
                }
            }

            int rescueHour = payload.optInt("streakRescueHour", 21);
            scheduleDailyHour(context, am, REQ_STREAK_RESCUE, "streak", rescueHour, 0);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private static void scheduleDailyHour(Context context, AlarmManager am, int reqCode, String kind, int hourOfDay, int minute) {
        Calendar cal = Calendar.getInstance();
        cal.set(Calendar.HOUR_OF_DAY, Math.max(7, Math.min(22, hourOfDay)));
        cal.set(Calendar.MINUTE, minute);
        cal.set(Calendar.SECOND, 0);
        if (cal.getTimeInMillis() <= System.currentTimeMillis()) {
            cal.add(Calendar.DAY_OF_YEAR, 1);
        }

        Intent intent = new Intent(context, MicroWordReminderReceiver.class);
        intent.putExtra(EXTRA_KIND, kind);
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
        PendingIntent pi = PendingIntent.getBroadcast(context, reqCode, intent, piFlags);
        am.setInexactRepeating(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), AlarmManager.INTERVAL_DAY, pi);
    }

    public static void cancelAll(Context context, boolean clearStorage) {
        try {
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            int piFlags = PendingIntent.FLAG_NO_CREATE | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
            if (am != null) {
                for (int i = 0; i < MAX_WORD_SLOTS; i++) {
                    Intent intent = new Intent(context, MicroWordReminderReceiver.class);
                    PendingIntent pi = PendingIntent.getBroadcast(context, REQ_WORD_BASE + i, intent, piFlags);
                    if (pi != null) am.cancel(pi);
                }
                Intent rescueIntent = new Intent(context, MicroWordReminderReceiver.class);
                PendingIntent rescuePi = PendingIntent.getBroadcast(context, REQ_STREAK_RESCUE, rescueIntent, piFlags);
                if (rescuePi != null) am.cancel(rescuePi);
            }
            if (clearStorage) {
                context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit().remove(KEY_PAYLOAD).apply();
            }
        } catch (Exception ignored) {}
    }
}
