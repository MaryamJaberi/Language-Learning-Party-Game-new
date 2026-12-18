package com.solonovate.dour;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

/**
 * Restores daily Micro-Word & Streak-Rescue local notifications after device reboot.
 */
public class BootRescheduleReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || !Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) return;
        try {
            SharedPreferences prefs = context.getSharedPreferences(
                MicroWordReminderReceiver.PREFS_NAME,
                Context.MODE_PRIVATE
            );
            String payload = prefs.getString(MicroWordReminderReceiver.KEY_PAYLOAD, null);
            if (payload != null && !payload.isEmpty()) {
                MicroWordReminderReceiver.scheduleFromPayload(context, payload);
            }
        } catch (Exception ignored) {}
    }
}
