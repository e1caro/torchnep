package app.milop;

import android.Manifest;
import android.app.NotificationManager;
import android.app.SearchManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.database.Cursor;
import android.hardware.camera2.CameraAccessException;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.location.Location;
import android.location.LocationManager;
import android.media.AudioManager;
import android.net.ConnectivityManager;
import android.net.Uri;
import android.os.Build;
import android.os.SystemClock;
import android.provider.ContactsContract;
import android.provider.MediaStore;
import android.telecom.TelecomManager;
import android.telephony.PhoneNumberUtils;
import android.view.KeyEvent;

import org.json.JSONObject;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

/** What the person asks the phone to do: call, light up, open an app, play music, show the way. */
final class Deeds {
    private Deeds() {}

    /** Answers null for what it does not know. */
    static String act(Context c, String action, JSONObject a) throws Exception {
        switch (action) {
            case "metered": {
                ConnectivityManager cm = c.getSystemService(ConnectivityManager.class);
                return cm.getActiveNetwork() != null && cm.isActiveNetworkMetered() ? "si" : "no"; // without any it says yes
            }
            case "contact":
                return contact(c, a.optString("name"));
            case "call":
                return call(c, a.optString("number"), a.optString("name"));
            case "torch":
                return torch(c, a.optBoolean("on"));
            case "app":
                return app(c, a.optString("name"));
            case "music":
                return music(c, a.optString("text"), a.optString("app"));
            case "go":
                return go(c, a.optString("to"), a.optString("how"), a.optString("url"));
            case "where":
                return where(c);
            case "play":
                return key(c, KeyEvent.KEYCODE_MEDIA_PLAY);
            case "stop":
                return key(c, KeyEvent.KEYCODE_MEDIA_PAUSE);
            case "next":
                return key(c, KeyEvent.KEYCODE_MEDIA_NEXT);
            case "prev":
                return key(c, KeyEvent.KEYCODE_MEDIA_PREVIOUS);
            case "volume":
            case "volup":
            case "voldown":
            case "mute": {
                AudioManager am = c.getSystemService(AudioManager.class);
                int top = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC), v = am.getStreamVolume(AudioManager.STREAM_MUSIC), step = Math.max(1, top / 7);
                if (action.equals("volume")) v = Math.round(top * Math.max(0, Math.min(100, a.optInt("level"))) / 100f);
                else v = action.equals("mute") ? 0 : Math.max(0, Math.min(top, v + (action.equals("volup") ? step : -step)));
                am.setStreamVolume(AudioManager.STREAM_MUSIC, v, AudioManager.FLAG_SHOW_UI);
                return "Volumen al " + 100 * v / top + " %.";
            }
            case "silent":
            case "sound": {
                AudioManager am = c.getSystemService(AudioManager.class);
                boolean on = action.equals("sound"), may = c.getSystemService(NotificationManager.class).isNotificationPolicyAccessGranted();
                // Without that permission Android lets it vibrate at the least.
                am.setRingerMode(on ? AudioManager.RINGER_MODE_NORMAL : may ? AudioManager.RINGER_MODE_SILENT : AudioManager.RINGER_MODE_VIBRATE);
                return on ? "El móvil vuelve a tener sonido." : may ? "El móvil está en silencio." : "El móvil está en vibración.";
            }
            default:
                return null;
        }
    }

    private static String plain(String s) {
        return java.text.Normalizer.normalize(s, java.text.Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT).trim();
    }

    /** "Name\tnumber" for each person the name fits, the best only when one is clearly it. */
    private static String contact(Context c, String name) throws Exception {
        if (!App.has(c, Manifest.permission.READ_CONTACTS)) throw new Exception("me falta el permiso para ver los contactos. Dámelo en Ajustes, Permisos, en el móvil");
        String want = plain(name);
        if (want.isEmpty()) return "";
        Map<String, String> found = new LinkedHashMap<>(), exact = new LinkedHashMap<>(), word = new LinkedHashMap<>();
        Uri u = Uri.withAppendedPath(ContactsContract.CommonDataKinds.Phone.CONTENT_FILTER_URI, Uri.encode(name));
        String[] cols = {ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME, ContactsContract.CommonDataKinds.Phone.NUMBER, ContactsContract.CommonDataKinds.Phone.TYPE};
        try (Cursor q = c.getContentResolver().query(u, cols, null, null, ContactsContract.CommonDataKinds.Phone.IS_SUPER_PRIMARY + " DESC")) {
            while (q != null && q.moveToNext() && found.size() < 12) {
                String who = q.getString(0), number = q.getString(1);
                if (who == null || number == null) continue;
                String p = " " + plain(who) + " ";
                if (!found.containsKey(who)) found.put(who, number);
                if (p.trim().equals(want) && !exact.containsKey(who)) exact.put(who, number);
                if (p.contains(" " + want + " ") && !word.containsKey(who)) word.put(who, number);
            }
        }
        Map<String, String> best = !exact.isEmpty() ? exact : !word.isEmpty() ? word : found;
        StringBuilder out = new StringBuilder();
        for (Map.Entry<String, String> e : best.entrySet()) {
            if (out.length() > 0) out.append('\n');
            out.append(e.getKey().replace('\t', ' ').replace('\n', ' ')).append('\t').append(e.getValue());
        }
        return out.toString();
    }

    private static String call(Context c, String number, String name) throws Exception {
        if (number.isEmpty()) throw new Exception("no tengo el número");
        Uri to = Uri.fromParts("tel", number, null);
        // An emergency number is left on the screen for the person to press: Android lets no app call it by itself.
        if (App.has(c, Manifest.permission.CALL_PHONE) && !PhoneNumberUtils.isEmergencyNumber(number)) {
            try {
                c.getSystemService(TelecomManager.class).placeCall(to, null);
                return "Llamando a " + name + ".";
            } catch (SecurityException e) {
                android.util.Log.w(Core.TAG, "call", e);
            }
        }
        if (Phone.start(c, new Intent(Intent.ACTION_DIAL, to), "Llamar a " + name, number)) return "Está marcado: pulsa el botón verde.";
        return "Tienes un aviso en el móvil: tócalo para llamar.";
    }

    private static String torch(Context c, boolean on) throws Exception {
        CameraManager m = c.getSystemService(CameraManager.class);
        try {
            for (String id : m.getCameraIdList()) {
                if (!Boolean.TRUE.equals(m.getCameraCharacteristics(id).get(CameraCharacteristics.FLASH_INFO_AVAILABLE))) continue;
                m.setTorchMode(id, on);
                return on ? "Linterna encendida." : "Linterna apagada.";
            }
        } catch (CameraAccessException e) {
            throw new Exception("la cámara está ocupada");
        }
        throw new Exception("este móvil no tiene linterna");
    }

    private static String app(Context c, String name) throws Exception {
        PackageManager pm = c.getPackageManager();
        String want = plain(name).replaceFirst("^(el|la|los|las|mi) ", "");
        // What everybody has under a different name in each brand of phone.
        Intent known = null;
        switch (want) {
            case "camara":
                known = new Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA);
                break;
            case "ajustes del movil":
            case "ajustes del telefono":
            case "configuracion":
                known = new Intent(android.provider.Settings.ACTION_SETTINGS);
                break;
            case "telefono":
                known = new Intent(Intent.ACTION_DIAL);
                break;
            case "calculadora":
                known = Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, Intent.CATEGORY_APP_CALCULATOR);
                break;
            case "navegador":
                known = Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, Intent.CATEGORY_APP_BROWSER);
                break;
            case "galeria":
            case "fotos":
                known = Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, Intent.CATEGORY_APP_GALLERY);
                break;
            case "reloj":
                known = new Intent(android.provider.AlarmClock.ACTION_SHOW_ALARMS);
                break;
            case "mapas":
                known = new Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0"));
                break;
        }
        if (known != null) {
            try {
                return opened(c, known, name);
            } catch (Exception e) {
                android.util.Log.i(Core.TAG, "no usual app for " + want);
            }
        }
        List<ResolveInfo> all = pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0);
        ResolveInfo best = null;
        int score = 0;
        String title = "";
        for (ResolveInfo r : all) {
            String label = String.valueOf(r.loadLabel(pm)), have = plain(label), tight = have.replace(" ", "");
            int s = have.equals(want) ? 5 : have.startsWith(want) ? 4 : (" " + have + " ").contains(" " + want + " ") ? 3 : tight.equals(want.replace(" ", "")) ? 3 : want.length() > 3 && tight.contains(want.replace(" ", "")) ? 2 : 0;
            if (s > score) {
                score = s;
                best = r;
                title = label;
            }
        }
        if (best == null) throw new Exception("no encuentro " + name + " entre las apps del móvil");
        Intent i = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setClassName(best.activityInfo.packageName, best.activityInfo.name);
        return opened(c, i, title);
    }

    private static String opened(Context c, Intent i, String name) throws Exception {
        return Phone.start(c, i, "Abrir " + name, "Toca para abrir") ? "Abriendo " + name + "." : "Tienes un aviso en el móvil: tócalo para abrir " + name + ".";
    }

    private static String music(Context c, String text, String app) throws Exception {
        boolean any = text.isEmpty() || plain(text).equals("musica");
        String pkg = app.contains("spotify") ? "com.spotify.music" : app.contains("youtube music") ? "com.google.android.apps.youtube.music" : app.contains("youtube") ? "com.google.android.youtube"
                : app.contains("tidal") ? "com.aspiro.tidal" : app.contains("deezer") ? "deezer.android.app" : app.contains("amazon") ? "com.amazon.mp3" : null;
        if (any && pkg == null && c.getSystemService(AudioManager.class) != null) {
            key(c, KeyEvent.KEYCODE_MEDIA_PLAY);
            SystemClock.sleep(900);
            if (c.getSystemService(AudioManager.class).isMusicActive()) return "Sonando.";
        }
        if ("com.google.android.youtube".equals(pkg))
            return opened(c, new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.youtube.com/results?search_query=" + Uri.encode(text))), "YouTube");
        Intent i = new Intent(MediaStore.INTENT_ACTION_MEDIA_PLAY_FROM_SEARCH).putExtra(MediaStore.EXTRA_MEDIA_FOCUS, "vnd.android.cursor.item/*").putExtra(SearchManager.QUERY, any ? "" : text);
        if (pkg != null) i.setPackage(pkg);
        if (i.resolveActivity(c.getPackageManager()) == null) {
            if (pkg != null) throw new Exception("no tienes esa app en el móvil");
            i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://music.youtube.com/search?q=" + Uri.encode(text)));
        }
        return Phone.start(c, i, "Poner " + text, "Toca para que suene") ? "Ahí va: " + text + "." : "Tienes un aviso en el móvil: tócalo para que suene.";
    }

    private static String go(Context c, String to, String how, String link) throws Exception {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("google.navigation:q=" + Uri.encode(to) + (how.isEmpty() || how.equals("r") ? "" : "&mode=" + how))).setPackage("com.google.android.apps.maps");
        if (how.equals("r") || i.resolveActivity(c.getPackageManager()) == null) i = new Intent(Intent.ACTION_VIEW, Uri.parse(link));
        return Phone.start(c, i, "Cómo llegar", to) ? "Abriendo el mapa." : "Tienes un aviso en el móvil: tócalo para ver el camino.";
    }

    private static String key(Context c, int code) {
        AudioManager am = c.getSystemService(AudioManager.class);
        long t = SystemClock.uptimeMillis();
        am.dispatchMediaKeyEvent(new KeyEvent(t, t, KeyEvent.ACTION_DOWN, code, 0));
        am.dispatchMediaKeyEvent(new KeyEvent(t, t, KeyEvent.ACTION_UP, code, 0));
        return "Hecho";
    }

    /** Where the phone is, "lat,lon": the last place known if it is recent, else it looks for a moment. */
    private static String where(Context c) throws Exception {
        if (!App.has(c, Manifest.permission.ACCESS_COARSE_LOCATION)) throw new Exception("me falta el permiso para saber dónde está el móvil");
        LocationManager m = c.getSystemService(LocationManager.class);
        Location best = null;
        try {
            for (String p : m.getProviders(true)) {
                Location l = m.getLastKnownLocation(p);
                if (l != null && (best == null || l.getTime() > best.getTime())) best = l;
            }
            List<String> on = m.getProviders(true);
            String by = null;
            for (String p : new String[]{"fused", LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER}) if (by == null && on.contains(p)) by = p;
            if ((best == null || System.currentTimeMillis() - best.getTime() > 10 * 60 * 1000) && Build.VERSION.SDK_INT >= 30 && by != null) {
                CountDownLatch done = new CountDownLatch(1);
                Location[] now = new Location[1];
                m.getCurrentLocation(by, null, Runnable::run, l -> {
                    now[0] = l;
                    done.countDown();
                });
                done.await(4, TimeUnit.SECONDS);
                if (now[0] != null) best = now[0];
            }
        } catch (SecurityException e) {
            throw new Exception("me falta el permiso para saber dónde está el móvil");
        }
        if (best == null || System.currentTimeMillis() - best.getTime() > 3 * 3600 * 1000) throw new Exception("no sé dónde está el móvil");
        return String.format(Locale.ROOT, "%.4f,%.4f", best.getLatitude(), best.getLongitude());
    }
}
