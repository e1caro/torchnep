package io.github.e1caro.sealfall;

import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Keeps the web app of the game up to date, one file at a time.
 *
 * The published game carries files.txt, a list of all its files with their size and SHA-256 (made by
 * sealfall/tools/make_files_list.py). The APK carries the list of what is packed in it. A newer list is compared with
 * what the phone already has, only the files that are missing are fetched, and each one is checked against the list.
 * Files that arrived stay in the store, so a broken download goes on where it stopped. The new version is used only
 * when every file is there.
 *
 * Nothing here needs Android, so sealfall/tools/updater_test runs it on a PC.
 */
final class Updater {
    static final int NONE = 0, READY = 1, FAILED = 2, OLD_SHELL = 3, BUSY = 4;
    private static final int THREADS = 4, TRIES = 3, GOT = 0, SKIP = 1, STOP = 2, MAX_LIST = 2_000_000;
    private static final long SPARE = 5_000_000; // bytes left free on the phone

    interface Progress { void at(int percent); }

    /** Opens a file packed in the APK. */
    interface Packed { InputStream open(String path) throws IOException; }

    /** What came is whole, but it is not the file of the list. */
    private static final class OtherFile extends IOException { }

    /** One version of the game: its time, the shell it needs and the hash and size of each file. */
    static final class Version {
        long time;
        int shell = 1;
        final Map<String, String> hash = new LinkedHashMap<>();
        final Map<String, Long> size = new HashMap<>();

        static Version read(InputStream in) throws IOException {
            Version v = new Version();
            BufferedReader r = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8));
            String line = r.readLine();
            String[] h = line == null ? new String[0] : line.trim().split(" ");
            if (h.length != 5 || !h[0].equals("sealfall")) throw new IOException("not a list");
            int count;
            try {
                v.time = Long.parseLong(h[2]);
                v.shell = Integer.parseInt(h[3]);
                count = Integer.parseInt(h[4]);
                while ((line = r.readLine()) != null) {
                    if (line.isEmpty()) continue;
                    String[] p = line.split(" ", 3);
                    if (p.length != 3 || !p[0].matches("[0-9a-f]{64}") || !safe(p[2])) throw new IOException("bad line");
                    v.size.put(p[0], Long.parseLong(p[1]));
                    v.hash.put(p[2], p[0]);
                }
            } catch (NumberFormatException e) {
                throw new IOException("bad number");
            }
            if (v.hash.size() != count || !v.hash.containsKey("index.html")) throw new IOException("the list is cut");
            return v;
        }

        static boolean safe(String path) {
            return path.matches("[A-Za-z0-9_][A-Za-z0-9_.\\-]*(/[A-Za-z0-9_][A-Za-z0-9_.\\-]*)*") && !path.contains("..");
        }
    }

    private final File store, now, tmp;
    private final Packed packed;
    private final Version apk;
    private final String base;
    private final int shell;
    private final Map<String, String> inApk = new HashMap<>();
    private final AtomicBoolean busy = new AtomicBoolean();
    private volatile Version shown, next;

    Updater(File root, Packed packed, String base, int shell) throws IOException {
        this.store = new File(root, "files");
        this.tmp = new File(root, "tmp");
        this.now = new File(root, "now.txt");
        this.packed = packed;
        this.base = base;
        this.shell = shell;
        store.mkdirs();
        tmp.mkdirs();
        try (InputStream in = packed.open("files.txt")) { apk = Version.read(in); }
        for (Map.Entry<String, String> e : apk.hash.entrySet()) inApk.put(e.getValue(), e.getKey());
        shown = apk;
        if (now.exists()) {
            try (InputStream in = new FileInputStream(now)) {
                Version v = Version.read(in);
                if (v.time > apk.time && v.shell <= shell && missing(v).isEmpty()) shown = v;
            } catch (IOException ignored) {
                // a damaged list: the version in the APK is shown
            }
        }
    }

    long shownTime() { return shown.time; }

    boolean waiting() { return next != null; }

    /** Changes to the version that is ready; the page has to be loaded again after it. */
    void take() {
        if (next == null) return;
        shown = next;
        next = null;
    }

    /** A file of the version on screen, or null when it has none with this name. */
    InputStream open(String path) throws IOException {
        String h = shown.hash.get(path);
        if (h == null) return null;
        String p = inApk.get(h);
        return p != null ? packed.open(p) : new FileInputStream(new File(store, h));
    }

    /** Removes files that neither the version on screen nor the one that waits needs. */
    void clean() {
        if (!busy.compareAndSet(false, true)) return;
        try {
            Version n = next; // read before shown: take() moves it there
            if (n == null && shown == apk && now.exists()) now.delete();
            deleteAll(tmp);
            tmp.mkdirs();
            Set<String> keep = new HashSet<>(shown.hash.values());
            if (n != null) keep.addAll(n.hash.values());
            File part = new File(store.getParentFile(), "part.txt");
            if (part.exists()) {
                try (InputStream in = new FileInputStream(part)) {
                    keep.addAll(Version.read(in).hash.values());
                } catch (IOException ignored) {
                    part.delete();
                }
            }
            File[] fs = store.listFiles();
            if (fs != null) for (File f : fs) if (!keep.contains(f.getName()) || inApk.containsKey(f.getName())) f.delete();
        } finally {
            busy.set(false);
        }
    }

    /** Looks for a newer version and fetches what is missing. Runs on a background thread. */
    int check(Progress progress) {
        if (!busy.compareAndSet(false, true)) return BUSY;
        try {
            byte[] raw = fetch(base + "files.txt?t=" + System.currentTimeMillis(), MAX_LIST, null);
            Version v = Version.read(new ByteArrayInputStream(raw));
            Version have = next != null ? next : shown;
            if (v.time <= have.time || v.hash.equals(have.hash)) return next != null ? READY : NONE;
            if (v.shell > shell) return OLD_SHELL;
            write(raw, new File(store.getParentFile(), "part.txt"));
            if (!fetchAll(v, progress)) return FAILED;
            write(raw, now);
            new File(store.getParentFile(), "part.txt").delete();
            next = v;
            return READY;
        } catch (IOException | RuntimeException e) {
            return FAILED;
        } finally {
            busy.set(false);
        }
    }

    private Map<String, String> missing(Version v) {
        Map<String, String> m = new LinkedHashMap<>();
        for (Map.Entry<String, String> e : v.hash.entrySet()) {
            String h = e.getValue();
            File f = new File(store, h);
            if (!inApk.containsKey(h) && (!f.exists() || f.length() != v.size.get(h))) m.put(h, e.getKey());
        }
        return m;
    }

    private boolean fetchAll(Version v, Progress progress) {
        Map<String, String> m = missing(v);
        long all = 0;
        for (String h : m.keySet()) all += v.size.get(h);
        if (tmp.getUsableSpace() < all + SPARE) return false;
        final long total = Math.max(1, all);
        final AtomicLong done = new AtomicLong();
        final AtomicBoolean broken = new AtomicBoolean();
        final int[] last = {-1};
        ExecutorService pool = Executors.newFixedThreadPool(THREADS);
        List<Future<?>> jobs = new ArrayList<>();
        for (final Map.Entry<String, String> e : m.entrySet()) {
            jobs.add(pool.submit(() -> {
                if (broken.get()) return;
                int got = one(e.getValue(), e.getKey(), v.size.get(e.getKey()));
                if (got == STOP) broken.set(true);
                if (got != GOT) return;
                int p = (int) (100 * done.addAndGet(v.size.get(e.getKey())) / total);
                synchronized (last) {
                    if (p > last[0]) { last[0] = p; if (progress != null) progress.at(Math.min(99, p)); }
                }
            }));
        }
        pool.shutdown();
        try {
            for (Future<?> j : jobs) j.get();
            pool.awaitTermination(1, TimeUnit.MINUTES);
        } catch (Exception e) {
            broken.set(true);
            pool.shutdownNow();
        }
        return missing(v).isEmpty();
    }

    /** Fetches one file. After a broken connection it tries again; an old copy from the server's cache is left for the next check. */
    private int one(String path, String hash, long size) {
        for (int k = 0; k < TRIES; k++) {
            byte[] b = null;
            try {
                b = fetch(base + path + "?h=" + hash.substring(0, 12), size, hash);
            } catch (OtherFile e) {
                return SKIP;
            } catch (IOException ignored) {
                // tried again below
            }
            if (b != null) return keep(b, hash) ? GOT : STOP;
            try { Thread.sleep(400L * (k + 1)); } catch (InterruptedException e) { return STOP; }
        }
        return STOP;
    }

    private boolean keep(byte[] b, String hash) {
        File t = new File(tmp, hash), f = new File(store, hash);
        try (FileOutputStream out = new FileOutputStream(t)) {
            out.write(b);
            out.getFD().sync();
        } catch (IOException e) {
            t.delete();
            return false;
        }
        return t.renameTo(f) || f.delete() && t.renameTo(f);
    }

    private static byte[] fetch(String url, long max, String hash) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        try {
            c.setConnectTimeout(15000);
            c.setReadTimeout(20000);
            c.setUseCaches(false);
            c.setRequestProperty("Accept-Encoding", "identity");
            if (c.getResponseCode() == 404) throw new OtherFile();
            if (c.getResponseCode() != 200) throw new IOException("answer " + c.getResponseCode());
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            MessageDigest d = MessageDigest.getInstance("SHA-256");
            try (InputStream in = c.getInputStream()) {
                byte[] buf = new byte[16384];
                for (int k; (k = in.read(buf)) > 0; ) {
                    out.write(buf, 0, k);
                    d.update(buf, 0, k);
                    if (out.size() > max) throw new OtherFile();
                }
            }
            if (hash != null && !hash.equals(hex(d.digest()))) throw new OtherFile();
            return out.toByteArray();
        } catch (java.security.NoSuchAlgorithmException e) {
            throw new IOException(e);
        } finally {
            c.disconnect();
        }
    }

    private static String hex(byte[] b) {
        StringBuilder s = new StringBuilder();
        for (byte x : b) s.append(Character.forDigit((x >> 4) & 15, 16)).append(Character.forDigit(x & 15, 16));
        return s.toString();
    }

    private void write(byte[] b, File f) throws IOException {
        File t = new File(f.getPath() + ".new");
        try (FileOutputStream out = new FileOutputStream(t)) {
            out.write(b);
            out.getFD().sync();
        }
        if (t.renameTo(f)) return; // in one step on a phone, so there is always a whole list
        if (f.exists() && !f.delete() || !t.renameTo(f)) throw new IOException("cannot write " + f);
    }

    static void deleteAll(File f) {
        if (f == null || !f.exists()) return;
        File[] kids = f.listFiles();
        if (kids != null) for (File k : kids) deleteAll(k);
        f.delete();
    }

    static String type(String path) {
        String e = path.substring(path.lastIndexOf('.') + 1).toLowerCase(java.util.Locale.ROOT);
        switch (e) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "json": return "application/json";
            case "webmanifest": return "application/manifest+json";
            case "svg": return "image/svg+xml";
            case "webp": return "image/webp";
            case "png": return "image/png";
            case "jpg": case "jpeg": return "image/jpeg";
            case "ico": return "image/x-icon";
            case "m4a": return "audio/mp4";
            case "mp3": return "audio/mpeg";
            case "ogg": return "audio/ogg";
            case "wav": return "audio/wav";
            case "woff2": return "font/woff2";
            case "txt": return "text/plain";
            default: return "application/octet-stream";
        }
    }
}
