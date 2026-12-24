package app.milop;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.util.Log;

import java.util.Calendar;

/** Wakes the phone when something is due, and does what the buttons of a notification say. */
public final class Wake extends BroadcastReceiver {
    static boolean stale; // the time zone changed while the app was on the screen

    @Override
    public void onReceive(Context c, Intent i) {
        String a = i.getAction() == null ? "" : i.getAction(), id = i.getStringExtra("id"), notice = i.getStringExtra("notice");
        if (notice != null) Notices.cancel(c, notice);
        if (a.equals("errand-stop")) {
            Core.ask(c, "errand", Core.json("do", "stop"), null);
            return;
        }
        if (a.equals("pull-stop")) {
            Core.ask(c, "pull-stop", null, null);
            return;
        }
        if (a.equals("hush")) {
            Phone.ring(c, 0);
            return;
        }
        if (a.equals("ring-stop") || a.equals("ring-again")) {
            Phone.ring(c, 0);
            if (a.equals("ring-again")) Core.ask(c, "again", Core.json("id", notice, "label", i.getStringExtra("title"), "min", 5), (o, e) -> Core.work.execute(() -> set(c)));
            return;
        }
        if (a.equals(Intent.ACTION_TIMEZONE_CHANGED)) {
            // The core takes the zone when it starts: start again, now if nobody is looking.
            stale = true;
            if (Main.onScreen == null) System.exit(0);
            return;
        }
        PendingResult r = goAsync();
        Core.work.execute(() -> {
            try {
                if (a.equals("done")) Core.call(c, "task", Core.json("id", id, "done", true));
                else if (a.equals("snooze")) Core.call(c, "snooze", Core.json("id", id, "min", i.getIntExtra("min", 10)));
                else Core.call(c, "tick", null);
                set(c);
                Widgets.refresh(c);
            } catch (Exception e) {
                Log.e(Core.TAG, "wake " + a, e);
            }
            r.finish();
        });
    }

    /** Sets the alarm for the next thing due, or for midnight, when the widgets turn the page. */
    static void set(Context c) {
        try {
            long at = Core.call(c, "next", null).getLong("at");
            Calendar m = Calendar.getInstance();
            m.add(Calendar.DATE, 1);
            m.set(Calendar.HOUR_OF_DAY, 0);
            m.set(Calendar.MINUTE, 0);
            m.set(Calendar.SECOND, 2);
            at = Math.min(at, m.getTimeInMillis());
            AlarmManager am = c.getSystemService(AlarmManager.class);
            PendingIntent p = PendingIntent.getBroadcast(c, 1, new Intent(c, Wake.class).setAction("due"), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
            Log.i(Core.TAG, "next alarm in " + (at - System.currentTimeMillis()) / 1000 + " s");
        } catch (Exception e) {
            Log.e(Core.TAG, "alarm", e);
        }
    }
}
