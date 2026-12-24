package app.milop;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

/** What Milop tells on the phone. */
final class Notices {
    private Notices() {}

    private static NotificationManager manager(Context c) {
        return c.getSystemService(NotificationManager.class);
    }

    static void channels(Context c) {
        NotificationChannel r = new NotificationChannel("recordatorios", "Recordatorios y citas", NotificationManager.IMPORTANCE_HIGH);
        NotificationChannel o = new NotificationChannel("otros", "Correo, compra y otros", NotificationManager.IMPORTANCE_DEFAULT);
        NotificationChannel s = new NotificationChannel("sonar", "Hacer sonar el móvil", NotificationManager.IMPORTANCE_HIGH);
        s.setSound(null, null); // it is Milop that sounds, until it is stopped
        NotificationChannel a = new NotificationChannel("alarmas", "Alarmas y temporizadores", NotificationManager.IMPORTANCE_HIGH);
        a.setSound(null, null);
        NotificationChannel e = new NotificationChannel("encargos", "Encargos en marcha", NotificationManager.IMPORTANCE_LOW);
        for (NotificationChannel x : new NotificationChannel[]{r, o, s, a, e}) manager(c).createNotificationChannel(x);
    }

    private static PendingIntent tap(Context c, String id, Intent i) {
        return PendingIntent.getActivity(c, id.hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static Notification.Builder base(Context c, String channel, String title, String body) {
        return new Notification.Builder(c, channel).setSmallIcon(R.drawable.ic_milop).setColor(Look.of(c).page).setContentTitle(title)
                .setContentText(body).setStyle(new Notification.BigTextStyle().bigText(body)).setAutoCancel(true);
    }

    private static Notification.Action button(Context c, String id, String text, Intent i) {
        PendingIntent p = PendingIntent.getBroadcast(c, (id + text).hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new Notification.Action.Builder(null, text, p).build();
    }

    /** `id` is that of the core: "t-<task>@<when>", "e-<appointment>@<when>"… */
    static void show(Context c, String id, String title, String body, String view) {
        boolean clock = id.startsWith("t-") || id.startsWith("e-") || id.startsWith("c-") || id.startsWith("briefing");
        Notification.Builder b = base(c, clock ? "recordatorios" : "otros", title, body).setContentIntent(tap(c, id, Main.at(c, view)));
        if (clock) b.setCategory(Notification.CATEGORY_REMINDER);
        if (id.startsWith("t-")) {
            String task = id.substring(2, id.lastIndexOf('@') > 0 ? id.lastIndexOf('@') : id.length());
            b.addAction(button(c, id, "Hecha", new Intent(c, Wake.class).setAction("done").putExtra("id", task).putExtra("notice", id)));
            b.addAction(button(c, id, "En 10 minutos", new Intent(c, Wake.class).setAction("snooze").putExtra("id", task).putExtra("min", 10).putExtra("notice", id)));
            b.addAction(button(c, id, "En 1 hora", new Intent(c, Wake.class).setAction("snooze").putExtra("id", task).putExtra("min", 60).putExtra("notice", id)));
        }
        post(c, id, b.build());
    }

    /** An alarm or a timer: it sounds until somebody stops it, and shows itself over the locked screen. */
    static void ring(Context c, String id, String title, String body) {
        Phone.ring(c, id.startsWith("a-") ? 180 : 60);
        Intent stop = new Intent(c, Wake.class).setAction("ring-stop").putExtra("notice", id);
        Intent show = new Intent(c, Ring.class).putExtra("notice", id).putExtra("title", title).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent off = PendingIntent.getBroadcast(c, (id + "x").hashCode(), stop, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = base(c, "alarmas", title, body).setCategory(Notification.CATEGORY_ALARM).setOngoing(true).setDeleteIntent(off).setContentIntent(tap(c, id, show))
                .setFullScreenIntent(tap(c, id, show), true).addAction(button(c, id, "Parar", stop));
        if (id.startsWith("a-")) b.addAction(button(c, id, "5 minutos más", new Intent(c, Wake.class).setAction("ring-again").putExtra("notice", id).putExtra("title", title)));
        post(c, id, b.build());
    }

    /** Leaves something to open for when the person touches it. */
    static void intent(Context c, String id, String title, String body, Intent i) {
        post(c, id, base(c, "recordatorios", title, body).setContentIntent(tap(c, id, i)).build());
    }

    /** While it does an errand on the web: what it is at, and a button to stop it. */
    static Notification busy(Context c, String title, String body, boolean pull) {
        return base(c, "encargos", title, body).setContentIntent(tap(c, "encargo", Main.at(c, pull ? "equipo" : "hoy"))).setAutoCancel(false).setOngoing(true).setOnlyAlertOnce(true)
                .addAction(button(c, "encargo", "Parar", new Intent(c, Wake.class).setAction(pull ? "pull-stop" : "errand-stop"))).build();
    }

    static void ringing(Context c) {
        Intent stop = new Intent(c, Wake.class).setAction("hush");
        PendingIntent p = PendingIntent.getBroadcast(c, 7, stop, PendingIntent.FLAG_IMMUTABLE);
        post(c, "sonar", base(c, "sonar", "Aquí estoy", "Toca para que deje de sonar").setContentIntent(p).setDeleteIntent(p).build());
    }

    private static void post(Context c, String id, Notification n) {
        if (Build.VERSION.SDK_INT >= 33 && !App.has(c, "android.permission.POST_NOTIFICATIONS")) return;
        manager(c).notify(id, 1, n);
    }

    static void cancel(Context c, String id) {
        manager(c).cancel(id, 1);
    }
}
