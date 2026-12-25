package io.github.e1caro.sealfall;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Checks the updater of the Android app on a PC, with a small web server that also breaks connections.
 *
 * usage: javac -d OUT ../../../android-sealfall/app/src/main/java/io/github/e1caro/sealfall/Updater.java UpdaterTest.java
 *        java -cp OUT io.github.e1caro.sealfall.UpdaterTest
 */
public final class UpdaterTest {
    static final Map<String, byte[]> SITE = new ConcurrentHashMap<>();
    static final Map<String, AtomicInteger> ASKED = new ConcurrentHashMap<>();
    static volatile int left = Integer.MAX_VALUE;
    static volatile boolean half, lie, missing;
    static int good, bad;
    static String base;

    static void ok(String what, boolean yes) {
        System.out.println((yes ? "ok   " : "FAIL ") + what);
        if (yes) good++; else bad++;
    }

    static byte[] list(long time, int shell, Map<String, byte[]> files) throws Exception {
        StringBuilder s = new StringBuilder("sealfall 1 " + time + " " + shell + " " + files.size() + "\n");
        for (Map.Entry<String, byte[]> e : files.entrySet())
            s.append(HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(e.getValue()))).append(' ').append(e.getValue().length).append(' ').append(e.getKey()).append('\n');
        return s.toString().getBytes(StandardCharsets.UTF_8);
    }

    static void publish(long time, int shell, Map<String, byte[]> files) throws Exception {
        SITE.clear();
        SITE.putAll(files);
        SITE.put("files.txt", list(time, shell, files));
        ASKED.clear();
    }

    static int asked() { return ASKED.entrySet().stream().filter(e -> !e.getKey().equals("files.txt")).mapToInt(e -> e.getValue().get()).sum(); }

    static void answer(HttpExchange x) throws IOException {
        String p = x.getRequestURI().getPath().substring(1);
        ASKED.computeIfAbsent(p, k -> new AtomicInteger()).incrementAndGet();
        byte[] b = SITE.get(p);
        boolean list = p.equals("files.txt");
        if (b == null || missing && !list) { x.sendResponseHeaders(404, -1); x.close(); return; }
        if (!list) {
            synchronized (SITE) {
                if (left <= 0) { x.sendResponseHeaders(503, -1); x.close(); return; }
                left--;
            }
        }
        if (lie && !list) { b = b.clone(); b[0]++; }
        x.sendResponseHeaders(200, b.length);
        x.getResponseBody().write(b, 0, half && !list ? b.length / 2 : b.length);
        x.close();
    }

    static byte[] all(InputStream in) throws IOException { try (in) { return in.readAllBytes(); } }

    static Updater start(File dir, Map<String, byte[]> apk, long time) throws Exception {
        byte[] l = list(time, 2, apk);
        return new Updater(dir, p -> {
            if (p.equals("files.txt")) return new ByteArrayInputStream(l);
            if (!apk.containsKey(p)) throw new FileNotFoundException(p);
            return new ByteArrayInputStream(apk.get(p));
        }, base, 2);
    }

    static boolean same(Updater u, Map<String, byte[]> files) throws IOException {
        for (Map.Entry<String, byte[]> e : files.entrySet()) {
            InputStream in = u.open(e.getKey());
            if (in == null || !java.util.Arrays.equals(all(in), e.getValue())) return false;
        }
        return true;
    }

    public static void main(String[] a) throws Exception {
        HttpServer s = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        s.createContext("/", UpdaterTest::answer);
        s.setExecutor(Executors.newFixedThreadPool(8));
        s.start();
        base = "http://127.0.0.1:" + s.getAddress().getPort() + "/";
        Random r = new Random(4);
        Map<String, byte[]> v1 = new TreeMap<>();
        for (int i = 0; i < 60; i++) { byte[] b = new byte[2000 + r.nextInt(90000)]; r.nextBytes(b); v1.put("art/c_" + i + ".jpg", b); }
        v1.put("index.html", "one".getBytes());
        v1.put("fonts/empty.txt", new byte[0]);
        Map<String, byte[]> v2 = new TreeMap<>(v1);
        for (int i = 0; i < 20; i++) { byte[] b = new byte[50000]; r.nextBytes(b); v2.put("art/c_" + i + ".jpg", b); }
        for (int i = 0; i < 4; i++) { byte[] b = new byte[70000]; r.nextBytes(b); v2.put("ui/new_" + i + ".webp", b); }
        v2.remove("art/c_59.jpg");
        v2.put("art/moved.jpg", v1.get("art/c_58.jpg"));
        v2.put("index.html", "two".getBytes());
        File dir = Files.createTempDirectory("sealfall").toFile();

        Updater u = start(dir, v1, 100);
        ok("the packed version is shown", u.shownTime() == 100 && same(u, v1));
        ok("a name that is not there gives nothing", u.open("nothing.jpg") == null && u.open("../now.txt") == null);
        publish(100, 2, v1);
        ok("the same version: nothing to do, no file asked", u.check(null) == Updater.NONE && asked() == 0);
        publish(50, 2, v2);
        ok("an older version is left alone", u.check(null) == Updater.NONE && asked() == 0);

        publish(200, 2, v2);
        left = 9;
        ok("the connection dies after 9 files", u.check(null) == Updater.FAILED);
        ok("the old version still plays", u.shownTime() == 100 && !u.waiting() && same(u, v1));
        u = start(dir, v1, 100);
        u.clean();
        ok("closed and opened: still the old version", u.shownTime() == 100 && same(u, v1));
        ASKED.clear();
        left = Integer.MAX_VALUE;
        List<Integer> seen = new ArrayList<>();
        ok("the next check brings the rest", u.check(p -> { synchronized (seen) { seen.add(p); } }) == Updater.READY);
        ok("only the 16 missing files were asked, got " + asked(), asked() == 16);
        ok("progress only grows, up to 99", !seen.isEmpty() && seen.stream().sorted().toList().equals(seen) && seen.get(seen.size() - 1) == 99);
        ok("the page on screen does not change under the player", u.shownTime() == 100 && same(u, v1));
        ok("asked again: still ready", u.check(null) == Updater.READY);
        u.clean();
        Updater other = start(dir, v1, 100);
        ok("cleaning while it waits keeps it for the next start", other.shownTime() == 200 && same(other, v2));
        u.take();
        ok("after taking it the new version is whole", u.shownTime() == 200 && same(u, v2) && u.open("art/c_59.jpg") == null);
        u = start(dir, v1, 100);
        u.clean();
        ok("opened again: the new version, also after cleaning", u.shownTime() == 200 && same(u, v2));

        Map<String, byte[]> v3 = new TreeMap<>(v2);
        v3.put("index.html", "three".getBytes());
        publish(300, 2, v3);
        ok("a small change asks one file", u.check(null) == Updater.READY && asked() == 1);
        u = start(dir, v1, 100);
        ok("closed before taking it: the next start shows it", u.shownTime() == 300 && same(u, v3));

        Map<String, byte[]> v4 = new TreeMap<>(v3);
        v4.put("index.html", "four".getBytes());
        publish(400, 2, v4);
        lie = true;
        ok("a file that does not match the list is refused", u.check(null) == Updater.FAILED && u.shownTime() == 300 && same(u, v3));
        ok("and asked only once, got " + asked(), asked() == 1);
        lie = false; half = true;
        ok("a file cut in the middle is refused", u.check(null) == Updater.FAILED && same(u, v3));
        half = false; missing = true;
        ok("a file that is not on the server yet is no harm", u.check(null) == Updater.FAILED && same(u, v3));
        missing = false;
        SITE.put("files.txt", java.util.Arrays.copyOf(SITE.get("files.txt"), 3000));
        ok("a cut list is refused", u.check(null) == Updater.FAILED);
        SITE.put("files.txt", "<html>not found</html>".getBytes());
        ok("a page instead of the list is refused", u.check(null) == Updater.FAILED);
        Map<String, byte[]> evil = new TreeMap<>(v4);
        evil.put("../../evil.txt", "x".getBytes());
        publish(500, 2, evil);
        ok("a name that leaves the folder is refused", u.check(null) == Updater.FAILED && asked() == 0);
        publish(500, 3, v4);
        ok("a version for a newer app says so", u.check(null) == Updater.OLD_SHELL && asked() == 0);
        publish(400, 2, v4);
        ok("and afterwards the right one comes", u.check(null) == Updater.READY);

        u = start(dir, v4, 450);
        u.clean();
        File[] fs = new File(dir, "files").listFiles();
        ok("a newer APK over it: its own version, the store is emptied", u.shownTime() == 450 && same(u, v4) && (fs == null || fs.length == 0) && !new File(dir, "now.txt").exists());

        publish(600, 2, v2);
        u.check(null);
        u.take();
        File one = new File(dir, "files").listFiles()[0];
        Files.write(one.toPath(), new byte[2]);
        u = start(dir, v4, 450);
        ok("a damaged store: the packed version is shown", u.shownTime() == 450 && same(u, v4));
        ok("and the check repairs it", u.check(null) == Updater.READY);
        u.take();
        ok("repaired", same(u, v2));
        Map<String, byte[]> both = new TreeMap<>(v3);
        both.put("art/c_3.jpg", "a new picture".getBytes());
        publish(700, 2, both);
        SITE.put("art/c_3.jpg", "the old one from the cache".getBytes());
        ok("an old copy from the cache does not hold the others back", u.check(null) == Updater.FAILED && ASKED.get("index.html").get() == 1);
        Map<String, byte[]> v5 = new TreeMap<>(v3);
        for (int i = 30; i < 40; i++) { byte[] b = new byte[60000]; r.nextBytes(b); v5.put("art/c_" + i + ".jpg", b); }
        publish(800, 2, v5);
        File tmp = new File(dir, "tmp");
        Updater.deleteAll(tmp);
        Files.write(tmp.toPath(), new byte[1]);
        ok("no room to write: failed, no file asked twice", u.check(null) == Updater.FAILED && ASKED.entrySet().stream().filter(e -> !e.getKey().equals("files.txt")).allMatch(e -> e.getValue().get() == 1));
        tmp.delete();
        tmp.mkdirs();
        ok("with room again it arrives", u.check(null) == Updater.READY);
        s.stop(0);
        Updater.deleteAll(dir);
        ok("no internet at all", u.check(null) == Updater.FAILED);
        System.out.println(good + " of " + (good + bad) + " good");
        System.exit(bad == 0 ? 0 : 1);
    }
}
