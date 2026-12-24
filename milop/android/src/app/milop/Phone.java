package app.milop;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentUris;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.database.ContentObserver;
import android.database.Cursor;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.net.ConnectivityManager;
import android.net.LinkAddress;
import android.net.LinkProperties;
import android.net.Network;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.CalendarContract;
import android.provider.ContactsContract;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.net.Inet4Address;
import java.util.Locale;

/** What only the phone can do: its calendar, its messages, making it ring. */
final class Phone {
    private Phone() {}

    static JSONArray addresses(Context c) {
        JSONArray out = new JSONArray();
        ConnectivityManager cm = c.getSystemService(ConnectivityManager.class);
        for (Network n : cm.getAllNetworks()) {
            LinkProperties p = cm.getLinkProperties(n);
            if (p == null) continue;
            for (LinkAddress a : p.getLinkAddresses())
                if (a.getAddress() instanceof Inet4Address && !a.getAddress().isLoopbackAddress()) out.put(a.getAddress().getHostAddress());
        }
        return out;
    }

    static JSONObject state(Context c) {
        Intent b = c.registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        int level = b == null ? -1 : 100 * b.getIntExtra(BatteryManager.EXTRA_LEVEL, 0) / Math.max(1, b.getIntExtra(BatteryManager.EXTRA_SCALE, 100));
        return Core.json("addrs", addresses(c), "battery", level);
    }

    // ---- the calendar ----

    private static boolean watching;
    private static final Runnable read = () -> Core.work.execute(() -> calendar(App.me));

    static void watchCalendar(Context c) {
        if (watching || !App.has(c, Manifest.permission.READ_CALENDAR)) return;
        watching = true;
        c.getContentResolver().registerContentObserver(CalendarContract.CONTENT_URI, true, new ContentObserver(Core.main) {
            @Override
            public void onChange(boolean self) {
                calendarSoon();
            }
        });
        calendarSoon();
    }

    static void calendarSoon() {
        Core.main.removeCallbacks(read);
        Core.main.postDelayed(read, 1200);
    }

    /** Copies the phone's calendars into Milop: a month back and seven ahead. */
    static void calendar(Context c) {
        if (Core.demo || !App.has(c, Manifest.permission.READ_CALENDAR)) return;
        long now = System.currentTimeMillis(), day = 24L * 3600 * 1000;
        Uri.Builder u = CalendarContract.Instances.CONTENT_URI.buildUpon();
        ContentUris.appendId(u, now - 31 * day);
        ContentUris.appendId(u, now + 210 * day);
        String[] cols = {CalendarContract.Instances.EVENT_ID, CalendarContract.Instances.BEGIN, CalendarContract.Instances.END, CalendarContract.Instances.ALL_DAY,
                CalendarContract.Instances.TITLE, CalendarContract.Instances.EVENT_LOCATION, CalendarContract.Instances.CALENDAR_DISPLAY_NAME, CalendarContract.Instances.DISPLAY_COLOR};
        JSONArray l = new JSONArray();
        try (Cursor q = c.getContentResolver().query(u.build(), cols, CalendarContract.Instances.VISIBLE + "=1 AND (" + CalendarContract.Instances.STATUS + " IS NULL OR " + CalendarContract.Instances.STATUS + "<>" + CalendarContract.Instances.STATUS_CANCELED + ")", null, CalendarContract.Instances.BEGIN)) {
            if (q == null) return;
            while (q.moveToNext() && l.length() < 3000)
                l.put(Core.json("id", q.getLong(0), "begin", q.getLong(1), "end", q.getLong(2), "allDay", q.getInt(3) == 1, "title", text(q, 4), "place", text(q, 5), "cal", text(q, 6),
                        "color", String.format(Locale.ROOT, "#%06x", q.getInt(7) & 0xffffff)));
            Core.call(c, "calendar", l);
            Log.i(Core.TAG, "calendar read: " + l.length());
        } catch (Exception e) {
            Log.w(Core.TAG, "calendar", e);
        }
    }

    private static String text(Cursor q, int i) {
        String s = q.getString(i);
        return s == null ? "" : s;
    }

    // ---- what another device or the assistant asks of it ----

    static String act(Context c, String action, JSONObject a) throws Exception {
        if (a == null) a = new JSONObject();
        if (action.startsWith("web:")) return Web.act(c, action.substring(4), a);
        switch (action) {
            case "open":
                return start(c, new Intent(Intent.ACTION_VIEW, Uri.parse(a.optString("url"))), "Abrir el enlace", a.optString("url")) ? "Abierto" : "Está en un aviso del móvil: tócalo para abrirlo";
            case "clip": {
                String text = a.optString("text");
                Core.main.post(() -> c.getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Milop", text)));
                String t = text.trim();
                if (t.startsWith("https://") && !t.matches("(?s).*\\s.*")) {
                    start(c, new Intent(Intent.ACTION_VIEW, Uri.parse(t)), "Te han enviado un enlace", t);
                } else {
                    Notices.show(c, "clip", "Texto copiado", text.length() > 200 ? text.substring(0, 200) + "…" : text, "");
                }
                return "Enviado al móvil";
            }
            case "ring":
                ring(c, 30);
                Notices.ringing(c);
                return "Está sonando";
            case "job:message":
                return message(c, a.optString("app"), a.optString("chat"), a.optString("text"));
            case "job:undate": {
                if (!App.has(c, Manifest.permission.WRITE_CALENDAR)) throw new Exception("el móvil no tiene permiso para cambiar el calendario");
                int n = c.getContentResolver().delete(ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, Long.parseLong(a.optString("ph"))), null, null);
                return n > 0 ? "Borrada del calendario del móvil" : "Ya no estaba en el calendario del móvil";
            }
            default: {
                String said = Deeds.act(c, action, a);
                if (said == null) throw new Exception("el móvil no puede hacerlo");
                return said;
            }
        }
    }

    /** Opens something at once when Milop is on the screen. From behind Android does not allow it, so it is left in a notification. */
    static boolean start(Context c, Intent i, String title, String body) throws Exception {
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        Activity top = Main.onScreen;
        if (top != null) {
            try {
                top.startActivity(i);
                return true;
            } catch (android.content.ActivityNotFoundException e) {
                throw new Exception("no hay ninguna app para abrirlo");
            }
        }
        Notices.intent(c, "abrir", title, body, i);
        return false;
    }

    private static String message(Context c, String app, String chat, String text) throws Exception {
        if (Listener.reply(c, app, chat, text)) return "Enviado a " + chat;
        // Nobody has written from there lately, so there is nothing to answer: the app itself opens with the text in it.
        String number = number(c, chat);
        Intent i;
        switch (app) {
            case "sms":
                i = new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + (number == null ? "" : Uri.encode(number)))).putExtra("sms_body", text);
                break;
            case "whatsapp":
                if (number != null && number.startsWith("+")) {
                    i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://wa.me/" + number.replaceAll("\\D", "") + "?text=" + Uri.encode(text)));
                    break;
                }
            default: // the person picks the conversation there
                i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
                String pkg = Listener.packageOf(app);
                if (pkg != null && c.getPackageManager().getLaunchIntentForPackage(pkg) != null) i.setPackage(pkg);
        }
        if (start(c, i, "Mensaje para " + chat, "Toca para terminar de enviarlo: " + text)) return "Está escrito en el móvil: falta pulsar enviar";
        return "Tienes un aviso en el móvil: tócalo y pulsa enviar";
    }

    /** The number of a contact, when Milop may see them and the name leaves no doubt. */
    private static String number(Context c, String name) {
        if (!App.has(c, Manifest.permission.READ_CONTACTS)) return null;
        String found = null, foundName = null;
        Uri u = Uri.withAppendedPath(ContactsContract.CommonDataKinds.Phone.CONTENT_FILTER_URI, Uri.encode(name));
        String[] cols = {ContactsContract.CommonDataKinds.Phone.NORMALIZED_NUMBER, ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME};
        try (Cursor q = c.getContentResolver().query(u, cols, null, null, null)) {
            while (q != null && q.moveToNext()) {
                String n = q.getString(0), who = q.getString(1);
                if (n == null || who == null) continue;
                if (who.equalsIgnoreCase(name)) return n;
                if (found != null && !who.equals(foundName)) return null; // two people: better none than the wrong one
                found = n;
                foundName = who;
            }
        } catch (RuntimeException e) {
            Log.w(Core.TAG, "contacts", e);
        }
        return found;
    }

    private static Ringtone sound;
    private static final Runnable hush = () -> ring(App.me, 0);

    /** Makes the phone ring for some seconds, also when it is silenced: to find it, or for an alarm. With 0 it stops. */
    static synchronized void ring(Context c, int secs) {
        Core.main.removeCallbacks(hush);
        if (sound != null) sound.stop();
        sound = null;
        if (secs == 0) {
            Notices.cancel(c, "sonar");
            shake(c, false);
            if (Ring.open != null) Ring.open.finish();
            return;
        }
        sound = RingtoneManager.getRingtone(c, RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM));
        shake(c, true);
        Core.main.postDelayed(hush, secs * 1000L);
        if (sound == null) return;
        AudioManager am = c.getSystemService(AudioManager.class);
        try {
            int top = am.getStreamMaxVolume(AudioManager.STREAM_ALARM);
            // To be found, as loud as it goes. An alarm, as the person has it, unless that is nothing.
            if (secs == 30) am.setStreamVolume(AudioManager.STREAM_ALARM, top, 0);
            else if (am.getStreamVolume(AudioManager.STREAM_ALARM) == 0) am.setStreamVolume(AudioManager.STREAM_ALARM, Math.max(1, top / 2), 0);
        } catch (SecurityException ignored) { // do not disturb does not let it
        }
        sound.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
        if (Build.VERSION.SDK_INT >= 28) sound.setLooping(true);
        sound.play();
    }

    private static void shake(Context c, boolean on) {
        Vibrator v = c.getSystemService(Vibrator.class);
        if (v == null || !v.hasVibrator()) return;
        if (on) v.vibrate(VibrationEffect.createWaveform(new long[]{0, 500, 700}, 0), new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
        else v.cancel();
    }
}
