package app.milop;

import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.util.Log;

/** While it does an errand, Milop goes on with the screen off or another app in front. A notice says so all along. */
public final class Busy extends Service {
    private static String title = "", body = "";
    private static boolean on;
    private static PowerManager.WakeLock awake;

    /** From any thread: how an errand of this phone goes. */
    static void on(Context c, String state, String what, String now) {
        Core.main.post(() -> {
            boolean busy = state.equals("haciendo") || state.equals("pregunta") || state.equals("tuya") || state.equals("pendiente");
            title = what;
            body = now;
            Shop.now(state);
            power(c, state.equals("haciendo"));
            Intent i = new Intent(c, Busy.class);
            if (!busy) {
                on = false;
                c.stopService(i);
                return;
            }
            try {
                if (on) c.getSystemService(android.app.NotificationManager.class).notify(41, Notices.busy(c, title, body));
                else c.startForegroundService(i);
                on = true;
            } catch (RuntimeException e) { // asked for from another device with this one put away: it does what it can
                Log.w(Core.TAG, "busy", e);
            }
        });
    }

    private static void power(Context c, boolean want) {
        if (awake == null) {
            awake = c.getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "milop:encargo");
            awake.setReferenceCounted(false);
        }
        if (want) awake.acquire(10 * 60 * 1000L);
        else if (awake.isHeld()) awake.release();
    }

    @Override
    public int onStartCommand(Intent i, int flags, int id) {
        if (Build.VERSION.SDK_INT >= 29) startForeground(41, Notices.busy(this, title, body), ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
        else startForeground(41, Notices.busy(this, title, body));
        if (!on) stopSelf();
        return START_NOT_STICKY;
    }

    @Override
    public IBinder onBind(Intent i) {
        return null;
    }
}
