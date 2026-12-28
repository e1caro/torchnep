package io.github.e1caro.llavise;

import android.content.Context;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.content.res.AssetFileDescriptor;
import android.net.ConnectivityManager;
import android.os.Build;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.cert.CertificateFactory;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicLong;

/**
 * The files of the game, and its new versions.
 * The app carries a whole game (assets/, with its list in base.json: path, sha256 and size of every file). A new version is another list, version.json,
 * signed with the key of this app: only the files that changed are fetched, each is checked against its sum, and the new list takes the place of the old one
 * in a single step. A version that does not start three times in a row is thrown away (three, because the player may close the game while it loads), and the one inside the app comes back.
 */
final class Juego {
    interface Aviso {
        void va(int percent);
    }

    private static final String LISTA = "version.json", PENDIENTE = "pendiente.json";
    private final Context c;
    private final File dir, objects;
    private final JSONObject base;
    private JSONObject now;       // the list in use: the app's own, or a newer one
    private volatile JSONObject next; // a newer one that waits for a yes

    Juego(Context any) {
        c = any.getApplicationContext();
        dir = new File(c.getFilesDir(), "juego");
        objects = new File(dir, "ficheros");
        objects.mkdirs();
        try (InputStream in = c.getAssets().open("base.json")) {
            base = new JSONObject(text(in));
        } catch (IOException | JSONException e) {
            throw new IllegalStateException("the app is not whole", e);
        }
        now = base;
        File f = new File(dir, LISTA), tries = new File(dir, "intentos");
        if (f.isFile()) try (InputStream in = new FileInputStream(f)) {
            JSONObject l = new JSONObject(text(in));
            if (l.getInt("codigo") <= base.getInt("codigo") || tries.length() >= 3) throw new IOException("old, or it does not start"); // the app itself is newer, or this version broke
            for (Iterator<String> i = l.getJSONObject("ficheros").keys(); i.hasNext(); ) {
                String p = i.next();
                if (!own(l, p) && !object(sha(l, p)).isFile()) throw new IOException("not whole: " + p);
            }
            now = l;
            try (OutputStream o = new FileOutputStream(tries, true)) {
                o.write('x'); // rubbed out by started()
            }
        } catch (IOException | JSONException e) {
            f.delete();
            tries.delete();
            now = base;
            sound();
        }
    }

    /** After a version that broke: a file that is not what its name says goes away, or the next version would find it and trust it. */
    private void sound() {
        File[] all = objects.listFiles();
        if (all != null) for (File o : all) {
            try (InputStream in = new FileInputStream(o)) {
                MessageDigest d = MessageDigest.getInstance("SHA-256");
                byte[] part = new byte[65536];
                for (int n; (n = in.read(part)) > 0; ) d.update(part, 0, n);
                if (o.getName().equals(hex(d.digest()))) continue;
            } catch (Exception e) {
                // cannot be read: away with it
            }
            o.delete();
        }
    }

    /** The page has started: this version is good. What no version needs any more goes away. */
    void started() {
        new File(dir, "intentos").delete();
        new Thread(() -> {
            try {
                Set<String> used = new HashSet<>();
                for (Iterator<String> i = now.getJSONObject("ficheros").keys(); i.hasNext(); ) used.add(sha(now, i.next()));
                File[] all = objects.listFiles();
                if (next == null && all != null) for (File f : all) if (!used.contains(f.getName()) && System.currentTimeMillis() - f.lastModified() > 86_400_000L) f.delete();
            } catch (JSONException e) {
                // the next time will do
            }
        }).start();
    }

    String name() {
        return now.optString("nombre");
    }

    // ---------------------------------------------------------------- files
    static final class Fichero {
        InputStream in;
        long size;
    }

    /** Opens a file of the game, from the app or from what an update brought. */
    Fichero open(String path) throws IOException {
        try {
            Fichero r = new Fichero();
            JSONArray e = now.getJSONObject("ficheros").optJSONArray(path);
            if (e == null) throw new FileNotFoundException(path);
            r.size = e.getLong(1);
            r.in = own(now, path) ? asset("j/" + path) : new FileInputStream(object(e.getString(0)));
            return r;
        } catch (JSONException e) {
            throw new IOException(e);
        }
    }

    private InputStream asset(String path) throws IOException {
        try {
            AssetFileDescriptor d = c.getAssets().openFd(path); // stored as it is: no copy in memory
            return d.createInputStream();
        } catch (FileNotFoundException e) {
            return c.getAssets().open(path); // packed inside the app
        }
    }

    private boolean own(JSONObject l, String path) throws JSONException { // is it the very file that the app carries?
        JSONArray b = base.getJSONObject("ficheros").optJSONArray(path);
        return b != null && b.getString(0).equals(sha(l, path));
    }

    private static String sha(JSONObject l, String path) throws JSONException {
        return l.getJSONObject("ficheros").getJSONArray(path).getString(0);
    }

    private File object(String sha) {
        return new File(objects, sha);
    }

    // ---------------------------------------------------------------- new versions
    /** Asks for the newest list. Answers {nombre, novedades, mb, datos} when there is one, or null. */
    JSONObject look() throws Exception {
        String home = c.getString(R.string.casa) + "/" + c.getString(R.string.rama) + "/android-llavise/publicado/";
        byte[] both = get(home + "version.txt", 4_000_000); // the signature is its first line: in two files, one of them could be an old copy
        int cut = 0;
        while (cut < both.length && both[cut] != '\n') cut++;
        if (cut == both.length) throw new IOException("not a list of ours");
        byte[] sig = java.util.Arrays.copyOf(both, cut), list = java.util.Arrays.copyOfRange(both, cut + 1, both.length);
        java.security.Signature s = java.security.Signature.getInstance("SHA256withRSA");
        s.initVerify(CertificateFactory.getInstance("X.509").generateCertificate(new ByteArrayInputStream(mine())));
        s.update(list);
        if (!s.verify(Base64.decode(sig, Base64.DEFAULT))) throw new IOException("not signed by us");
        JSONObject l = new JSONObject(new String(list, StandardCharsets.UTF_8));
        if (l.getInt("codigo") <= now.getInt("codigo") || l.optInt("app", 1) > code()) return null; // nothing new, or it needs a newer app
        next = l;
        long size = 0;
        for (String p : missing(l)) size += l.getJSONObject("ficheros").getJSONArray(p).getLong(1);
        return new JSONObject().put("nombre", l.getString("nombre")).put("novedades", l.optString("novedades")).put("mb", Math.max(1, Math.round(size / 1e6)))
                .put("datos", c.getSystemService(ConnectivityManager.class).isActiveNetworkMetered());
    }

    private List<String> missing(JSONObject l) throws JSONException {
        List<String> r = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (Iterator<String> i = l.getJSONObject("ficheros").keys(); i.hasNext(); ) {
            String p = i.next();
            if (!own(l, p) && !object(sha(l, p)).isFile() && seen.add(sha(l, p))) r.add(p);
        }
        return r;
    }

    /** Fetches what the waiting version needs and puts it in place. The page has to load again afterwards. */
    void update(Aviso a) throws Exception {
        JSONObject l = next;
        if (l == null) throw new IOException("nothing waits");
        List<String> want = missing(l);
        long all = 1;
        for (String p : want) all += l.getJSONObject("ficheros").getJSONArray(p).getLong(1);
        final long total = all;
        if (dir.getUsableSpace() < total + 50_000_000) throw new IOException("no room");
        AtomicLong done = new AtomicLong();
        ExecutorService four = Executors.newFixedThreadPool(4);
        try {
            List<Future<?>> jobs = new ArrayList<>();
            for (String p : want) {
                JSONArray e = l.getJSONObject("ficheros").getJSONArray(p);
                String sha = e.getString(0), url = c.getString(R.string.casa) + "/" + l.getString("commit") + "/llavise/" + escaped(p);
                long size = e.getLong(1);
                jobs.add(four.submit(() -> {
                    fetch(url, sha, size);
                    a.va((int) (100 * done.addAndGet(size) / total));
                    return null;
                }));
            }
            for (Future<?> j : jobs) j.get();
        } finally {
            four.shutdownNow();
        }
        File f = new File(dir, PENDIENTE);
        try (FileOutputStream o = new FileOutputStream(f)) {
            o.write(l.toString().getBytes(StandardCharsets.UTF_8));
            o.getFD().sync();
        }
        new File(dir, "intentos").delete();
        if (!f.renameTo(new File(dir, LISTA))) throw new IOException("could not be put in place");
        next = null;
    }

    private void fetch(String url, String sha, long size) throws Exception {
        for (int i = 0; ; i++) {
            try {
                byte[] b = get(url, (int) size + 1);
                if (!sha.equals(sum(b))) throw new IOException("not the file that was promised: " + url);
                File part = new File(objects, sha + ".parte");
                try (OutputStream o = new FileOutputStream(part)) {
                    o.write(b);
                }
                if (!part.renameTo(object(sha))) throw new IOException("could not keep " + sha);
                return;
            } catch (IOException e) {
                if (i >= 4) throw e;
                Thread.sleep(700L << i); // the host asks for patience now and then
            }
        }
    }

    private static String escaped(String path) {
        StringBuilder s = new StringBuilder();
        for (String p : path.split("/")) s.append(s.length() > 0 ? "/" : "").append(android.net.Uri.encode(p));
        return s.toString();
    }

    private static byte[] get(String url, int most) throws IOException {
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
        h.setConnectTimeout(15000);
        h.setReadTimeout(30000);
        h.setUseCaches(false);
        h.setRequestProperty("User-Agent", "llavise");
        try {
            if (h.getResponseCode() != 200) throw new IOException("answer " + h.getResponseCode() + " " + url);
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            byte[] part = new byte[65536];
            try (InputStream in = h.getInputStream()) {
                for (int n; (n = in.read(part)) > 0; b.write(part, 0, n)) if (b.size() + n > most) throw new IOException("too big");
            }
            return b.toByteArray();
        } finally {
            h.disconnect();
        }
    }

    private static String sum(byte[] b) throws Exception {
        return hex(MessageDigest.getInstance("SHA-256").digest(b));
    }

    private static String hex(byte[] sum) {
        StringBuilder s = new StringBuilder();
        for (byte x : sum) s.append(String.format("%02x", x));
        return s.toString();
    }

    private static String text(InputStream in) throws IOException {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        byte[] part = new byte[65536];
        for (int n; (n = in.read(part)) > 0; ) b.write(part, 0, n);
        return b.toString("UTF-8");
    }

    @SuppressWarnings("deprecation")
    private byte[] mine() throws PackageManager.NameNotFoundException { // the certificate this app is signed with
        PackageManager m = c.getPackageManager();
        Signature[] s = Build.VERSION.SDK_INT >= 28 ? m.getPackageInfo(c.getPackageName(), PackageManager.GET_SIGNING_CERTIFICATES).signingInfo.getApkContentsSigners()
                : m.getPackageInfo(c.getPackageName(), PackageManager.GET_SIGNATURES).signatures;
        return s[0].toByteArray();
    }

    @SuppressWarnings("deprecation")
    private long code() throws PackageManager.NameNotFoundException {
        PackageInfo p = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
        return Build.VERSION.SDK_INT >= 28 ? p.getLongVersionCode() : p.versionCode;
    }
}
