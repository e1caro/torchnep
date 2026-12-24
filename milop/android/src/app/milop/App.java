package app.milop;

import android.app.Application;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.res.Configuration;
import android.net.ConnectivityManager;
import android.net.LinkProperties;
import android.net.Network;
import android.net.NetworkRequest;
import android.util.Log;

/** Whatever wakes the app, a widget, an alarm, a message or its icon, finds the core running. */
public final class App extends Application {
    static App me;

    @Override
    public void onCreate() {
        super.onCreate();
        me = this;
        Notices.channels(this);
        Core.demo = getSharedPreferences("pruebas", MODE_PRIVATE).getBoolean("demo", false);
        Core.work.execute(() -> {
            try {
                Core.start(this);
                Wake.set(this);
            } catch (Exception e) {
                Log.e(Core.TAG, "start", e);
            }
        });
        SyncJob.plan(this);
        // The lighthouse moves with the hours: the widgets are drawn again when the phone is picked up.
        registerReceiver(new BroadcastReceiver() {
            private long last;

            @Override
            public void onReceive(Context c, Intent i) {
                if (System.currentTimeMillis() - last < 5 * 60 * 1000) return;
                last = System.currentTimeMillis();
                Widgets.refresh(c);
            }
        }, new IntentFilter(Intent.ACTION_USER_PRESENT));
        Phone.watchCalendar(this);
        ConnectivityManager cm = getSystemService(ConnectivityManager.class);
        NetworkRequest any = new NetworkRequest.Builder().removeCapability(android.net.NetworkCapabilities.NET_CAPABILITY_NOT_VPN).build();
        try {
            cm.registerNetworkCallback(any, new ConnectivityManager.NetworkCallback() {
                @Override
                public void onLinkPropertiesChanged(Network n, LinkProperties p) {
                    tell();
                }

                @Override
                public void onLost(Network n) {
                    tell();
                }
            });
        } catch (RuntimeException e) {
            Log.w(Core.TAG, "network", e);
        }
    }

    private final Runnable tell = () -> Core.ask(this, "phone", Phone.state(this), null);

    private void tell() {
        Core.main.removeCallbacks(tell);
        Core.main.postDelayed(tell, 1500);
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        Widgets.refresh(this); // day and night
    }

    static boolean night(Context c) {
        return (c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    static boolean has(Context c, String permission) {
        return c.checkSelfPermission(permission) == android.content.pm.PackageManager.PERMISSION_GRANTED;
    }
}
