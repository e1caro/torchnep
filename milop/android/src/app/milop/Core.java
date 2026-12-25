package app.milop;

import android.content.Context;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.nio.charset.StandardCharsets;
import java.util.TimeZone;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** The core of Milop (Go, libmilop.so): everything goes in and comes out as JSON. */
final class Core {
    static final String TAG = "Milop";
    static final ExecutorService work = Executors.newCachedThreadPool();
    static final Handler main = new Handler(Looper.getMainLooper());

    private static String url;
    static boolean demo; // filled with invented things, for the check on an emulator

    static {
        System.loadLibrary("milop");
    }

    private static native byte[] call0(byte[] op, byte[] in);

    private static native byte[] wait0();

    interface Then {
        void done(JSONObject answer, String error);
    }

    private static byte[] utf8(String s) {
        return s.getBytes(StandardCharsets.UTF_8);
    }

    private static JSONObject raw(String op, String in) throws Exception {
        byte[] out = call0(utf8(op), utf8(in));
        JSONObject o = new JSONObject(new String(out, StandardCharsets.UTF_8));
        String e = o.optString("error");
        if (!e.isEmpty()) throw new Exception(e);
        return o;
    }

    /** Starts the core if it is not running and answers the address of the interface. Not for the main thread. */
    static synchronized String start(Context c) throws Exception {
        if (url != null) return url;
        c = c.getApplicationContext();
        File dir = new File(c.getNoBackupFilesDir(), demo ? "demo" : "milop");
        String name = Settings.Global.getString(c.getContentResolver(), Settings.Global.DEVICE_NAME);
        JSONObject in = new JSONObject().put("dir", dir.getPath()).put("key", Secret.dataKey(c))
                .put("name", name == null || name.isEmpty() ? Build.MODEL : name).put("zone", TimeZone.getDefault().getID())
                .put("tmp", c.getCacheDir().getPath()).put("addrs", Phone.addresses(c)).put("demo", demo).put("lib", Build.VERSION.SDK_INT >= 28 ? c.getApplicationInfo().nativeLibraryDir : "")
                .put("own", c.getApplicationInfo().nativeLibraryDir)
                .put("finder", c.getSharedPreferences("pruebas", Context.MODE_PRIVATE).getString("buscador", ""));
        url = raw("start", in.toString()).getString("url");
        final Context app = c;
        Thread t = new Thread(() -> listen(app), "milop-events");
        t.setDaemon(true);
        t.start();
        Log.i(TAG, "core started");
        return url;
    }

    static JSONObject call(Context c, String op, Object in) throws Exception {
        start(c);
        return raw(op, in == null ? "{}" : in.toString());
    }

    /** The same from any thread; `then` runs on the main one. */
    static void ask(Context c, String op, Object in, Then then) {
        work.execute(() -> {
            JSONObject o = null;
            String e = null;
            try {
                o = call(c, op, in);
            } catch (Exception x) {
                e = x.getMessage() == null ? "No ha funcionado" : x.getMessage();
                Log.w(TAG, op + ": " + e);
            }
            final JSONObject fo = o;
            final String fe = e;
            if (then != null) main.post(() -> then.done(fo, fe));
        });
    }

    static JSONObject json(Object... kv) {
        JSONObject o = new JSONObject();
        try {
            for (int i = 0; i + 1 < kv.length; i += 2) o.put((String) kv[i], kv[i + 1]);
        } catch (Exception ignored) { // only for a null name
        }
        return o;
    }

    private static final Runnable refresh = () -> {
        Widgets.refresh(App.me);
        Core.work.execute(() -> Wake.set(App.me));
    };

    private static void listen(Context c) {
        while (true) {
            try {
                JSONObject e = new JSONObject(new String(wait0(), StandardCharsets.UTF_8));
                switch (e.optString("type")) {
                    case "changed":
                        main.removeCallbacks(refresh);
                        main.postDelayed(refresh, 500);
                        break;
                    case "notice":
                        if (e.optBoolean("ring")) Notices.ring(c, e.optString("id"), e.optString("title"), e.optString("body"));
                        else Notices.show(c, e.optString("id"), e.optString("title"), e.optString("body"), e.optString("view"));
                        break;
                    case "errand":
                        Busy.on(c, e.optString("state"), e.optString("title"), e.optString("ask").isEmpty() ? e.optString("detail") : e.optString("ask"));
                        break;
                    case "pull":
                        Busy.pull(c, e.optString("title"), e.optInt("per"), e.optString("wait"));
                        break;
                    case "ear":
                        Voice.own(c, e.optBoolean("ready"));
                        break;
                    case "do":
                        work.execute(() -> {
                            JSONObject a = json("call", e.optString("call"));
                            try {
                                a.put("text", Phone.act(c, e.optString("action"), e.optJSONObject("args")));
                            } catch (Exception x) {
                                try {
                                    a.put("error", x.getMessage() == null ? "el móvil no ha podido" : x.getMessage());
                                } catch (Exception ignored) { // never: the name is not null
                                }
                            }
                            try {
                                raw("answer", a.toString());
                            } catch (Exception x) {
                                Log.w(TAG, "answer", x);
                            }
                        });
                        break;
                    default:
                }
            } catch (Exception x) {
                Log.e(TAG, "event", x);
            }
        }
    }

    static JSONArray list(JSONObject o, String name) {
        JSONArray a = o == null ? null : o.optJSONArray(name);
        return a == null ? new JSONArray() : a;
    }
}
