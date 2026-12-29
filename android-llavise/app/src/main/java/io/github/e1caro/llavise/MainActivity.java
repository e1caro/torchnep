package io.github.e1caro.llavise;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.util.Log;
import android.view.Display;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/** One full-screen page, always lying down: the game, read from the app's own files (Juego). Nothing else is ever loaded. */
public class MainActivity extends Activity {
    // The saved game belongs to this address: it must never change. Android keeps the name for this use: no server is ever asked.
    private static final String HOME = "https://appassets.androidplatform.net/";
    private static final int NIGHT = Color.rgb(0x0B, 0x10, 0x30);
    private static final long EVERY = 10 * 60 * 1000L;
    private Juego game;
    private FrameLayout root;
    private WebView web;
    private String edges = "";
    private long asked;
    private int falls; // how many times the page has died for lack of memory

    /** The way of working of the screen that shows sixty pictures a second at the size it has now; 0 (no wish) when it has none. */
    private int sixty() {
        Display d = getWindowManager().getDefaultDisplay();
        Display.Mode now = d.getMode();
        for (Display.Mode m : d.getSupportedModes())
            if (Math.abs(m.getRefreshRate() - 60) < 1.5f && m.getPhysicalWidth() == now.getPhysicalWidth() && m.getPhysicalHeight() == now.getPhysicalHeight()) return m.getModeId();
        return 0;
    }

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        game = new Juego(this);
        root = new FrameLayout(this);
        root.setBackgroundColor(NIGHT);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WindowManager.LayoutParams p = getWindow().getAttributes();
        if (Build.VERSION.SDK_INT >= 28) p.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30 ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        p.preferredRefreshRate = 60; // more would only heat the phone
        p.preferredDisplayModeId = sixty(); // some phones pass over the wish above. On a screen of 90 the game would have to run at 45 (js/ritmo.js)
        getWindow().setAttributes(p);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v, in) -> { // how much room the camera hole and the round corners take
                android.graphics.Insets i = in.getInsets(WindowInsets.Type.displayCutout());
                float d = getResources().getDisplayMetrics().density;
                edges = Math.round(i.top / d) + "," + Math.round(i.right / d) + "," + Math.round(i.bottom / d) + "," + Math.round(i.left / d);
                tell("bordes", "[" + edges + "]");
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(root);
        open();
    }

    private void open() {
        web = new WebView(this);
        web.setBackgroundColor(NIGHT);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setLongClickable(false);
        web.setOnLongClickListener(v -> true);
        web.setHapticFeedbackEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // saved games
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE); // the files are at hand already
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true); // test build only
        if (Build.VERSION.SDK_INT >= 26) web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        web.addJavascriptInterface(new Fono(), "LlaviseFono");
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR || m.messageLevel() == ConsoleMessage.MessageLevel.WARNING || m.message().startsWith("prueba")) Log.w("Llavise", m.message() + " @" + m.sourceId() + ":" + m.lineNumber());
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !r.getUrl().toString().startsWith(HOME); // the app shows its own page and nothing else
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return serve(r);
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { // the page died, nearly always for lack of memory: again, with the light picture
                Log.w("Llavise", "the page is gone; crash: " + d.didCrash());
                root.removeView(web);
                web.destroy();
                falls++;
                if (falls > 3) finish();
                else open();
                return true;
            }
        });
        root.addView(web);
        String extra = getIntent().getStringExtra("prueba"); // tests from the computer: ch=ch03&beat=...
        web.loadUrl(HOME + "index.html" + (falls > 0 ? falls > 1 ? "?q=low&lote=0&pliego=0" : "?q=low" : extra != null && (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0 ? "?" + extra : ""));
    }

    // ---------------------------------------------------------------- the files, as a web server would give them
    private static final Map<String, String> TYPES = new HashMap<>();

    static {
        String[] t = {"html", "text/html", "js", "text/javascript", "mjs", "text/javascript", "css", "text/css", "json", "application/json", "webp", "image/webp", "png", "image/png", "jpg", "image/jpeg", "svg", "image/svg+xml",
                "woff2", "font/woff2", "mp3", "audio/mpeg", "wasm", "application/wasm", "glb", "model/gltf-binary", "txt", "text/plain"};
        for (int i = 0; i < t.length; i += 2) TYPES.put(t[i], t[i + 1]);
    }

    private WebResourceResponse serve(WebResourceRequest r) {
        String url = r.getUrl().toString();
        if (url.startsWith("blob:") || url.startsWith("data:")) return null;
        String path = r.getUrl().getPath();
        if (!url.startsWith(HOME) || path == null) return none();
        path = path.substring(1);
        if (path.isEmpty()) path = "index.html";
        try {
            Juego.Fichero f = game.open(path);
            String type = TYPES.get(path.substring(path.lastIndexOf('.') + 1).toLowerCase());
            if (type == null) type = "application/octet-stream";
            boolean text = type.startsWith("text/") || type.equals("application/json");
            Map<String, String> h = new HashMap<>();
            h.put("Cache-Control", "no-store");
            h.put("Accept-Ranges", "bytes");
            if (path.equals("index.html")) { // the only page: it learns here that it runs on a phone
                byte[] b = whole(f.in);
                String t = new String(b, StandardCharsets.UTF_8), mark = "<link rel=\"stylesheet\" href=\"css/ui.css\">";
                t = t.replace(mark, mark + "\n<script>window.__bordes=[" + edges + "];window.__caidas=" + falls + "</script>\n<script src=\"js/fono.js\"></script>");
                f.in = new ByteArrayInputStream(t.getBytes(StandardCharsets.UTF_8));
                return new WebResourceResponse(type, "utf-8", 200, "OK", h, f.in);
            }
            String range = r.getRequestHeaders().get("Range");
            if (range == null) range = r.getRequestHeaders().get("range");
            if (range != null && range.startsWith("bytes=") && !range.contains(",")) { // music asks for pieces
                String[] q = range.substring(6).split("-", -1);
                long from = q[0].isEmpty() ? Math.max(0, f.size - Long.parseLong(q[1])) : Long.parseLong(q[0]), to = q[0].isEmpty() || q[1].isEmpty() ? f.size - 1 : Math.min(f.size - 1, Long.parseLong(q[1]));
                if (from < f.size && from <= to) {
                    for (long left = from; left > 0; ) {
                        long n = f.in.skip(left);
                        if (n <= 0) throw new IOException("short file");
                        left -= n;
                    }
                    h.put("Content-Range", "bytes " + from + "-" + to + "/" + f.size);
                    h.put("Content-Length", String.valueOf(to - from + 1));
                    return new WebResourceResponse(type, null, 206, "Partial Content", h, new Piece(f.in, to - from + 1));
                }
            }
            h.put("Content-Length", String.valueOf(f.size));
            return new WebResourceResponse(type, text ? "utf-8" : null, 200, "OK", h, f.in);
        } catch (IOException | NumberFormatException e) {
            return none();
        }
    }

    private static WebResourceResponse none() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private static byte[] whole(InputStream in) throws IOException {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        byte[] part = new byte[65536];
        for (int n; (n = in.read(part)) > 0; ) b.write(part, 0, n);
        in.close();
        return b.toByteArray();
    }

    /** The first so many bytes of what is left of a stream. */
    private static final class Piece extends FilterInputStream {
        private long left;

        Piece(InputStream in, long n) {
            super(in);
            left = n;
        }

        @Override
        public int read() throws IOException {
            if (left <= 0) return -1;
            int b = super.read();
            if (b >= 0) left--;
            return b;
        }

        @Override
        public int read(byte[] b, int at, int n) throws IOException {
            if (left <= 0) return -1;
            int r = super.read(b, at, (int) Math.min(n, left));
            if (r > 0) left -= r;
            return r;
        }

        @Override
        public int available() throws IOException {
            return (int) Math.min(left, super.available());
        }
    }

    // ---------------------------------------------------------------- what the page and the app say to each other (js/fono.js)
    private void tell(String what, String json) {
        runOnUiThread(() -> {
            if (web != null) web.evaluateJavascript("window.__fono && __fono." + what + "(" + json + ")", null);
        });
    }

    private class Fono {
        @JavascriptInterface
        public void arrancao() {
            game.started();
        }

        @JavascriptInterface
        public String version() {
            return game.name();
        }

        @JavascriptInterface
        public void mira(boolean person) { // is there a newer version? A person who asks always gets an answer
            if (!person && System.currentTimeMillis() - asked < EVERY) return;
            asked = System.currentTimeMillis();
            new Thread(() -> {
                try {
                    JSONObject n = game.look();
                    if (n != null) tell("nueva", n.toString());
                    else if (person) tell("nada", "true");
                } catch (Exception e) {
                    Log.w("Llavise", "looking for a new version: " + e);
                    if (person) tell("nada", "false");
                }
            }).start();
        }

        @JavascriptInterface
        public void baja() {
            new Thread(() -> {
                try {
                    game.update(percent -> tell("va", String.valueOf(percent)));
                    runOnUiThread(MainActivity.this::again);
                } catch (Exception e) {
                    Log.w("Llavise", "fetching the new version: " + e);
                    tell("falla", "true");
                }
            }).start();
        }

        /** How hot the phone will be in ten seconds (1: it starts to slow itself down; -1: it does not say), how it is now (0 well, 6 about to turn itself off) and whether it is saving battery. js/calor.js asks every ten seconds. */
        @JavascriptInterface
        public String calor() {
            PowerManager p = getSystemService(PowerManager.class);
            if (p == null) return "-1,0,0";
            float h = Build.VERSION.SDK_INT >= 30 ? p.getThermalHeadroom(10) : Float.NaN;
            int now = Build.VERSION.SDK_INT >= 29 ? p.getCurrentThermalStatus() : 0;
            return (Float.isNaN(h) || Float.isInfinite(h) ? "-1" : String.format(Locale.ROOT, "%.3f", h)) + "," + now + "," + (p.isPowerSaveMode() ? 1 : 0);
        }

        @JavascriptInterface
        public void sal() {
            runOnUiThread(() -> moveTaskToBack(true));
        }
    }

    private void again() { // the new version, from the top
        root.removeView(web);
        web.destroy();
        game = new Juego(this);
        falls = 0;
        setIntent(new Intent());
        open();
    }

    // ---------------------------------------------------------------- the screen
    private void fullScreen() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean has) {
        super.onWindowFocusChanged(has);
        if (has) fullScreen();
    }

    @Override
    protected void onPause() {
        web.onPause(); // the page sees that it is hidden: it saves, opens the pause menu and stops the sound
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        fullScreen();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() { // back does what Escape does: closes what is open, or opens the pause menu; on the title it leaves
        web.evaluateJavascript("window.__fono ? __fono.atras() : false", r -> {
            if (!"true".equals(r)) moveTaskToBack(true);
        });
    }
}
