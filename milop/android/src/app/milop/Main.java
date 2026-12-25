package app.milop;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.net.wifi.WifiManager;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.TextView;

import org.json.JSONObject;

/** The interface of Milop, the same as on the computers, served by the core inside this app. */
public final class Main extends Activity {
    static Activity onScreen; // the activity of Milop in front, if there is one

    private WebView web;
    private String home = ""; // http://127.0.0.1:port
    private String wanted; // where to go once the page is there
    private boolean ready, lost; // lost: Android has taken the page away
    private String at = ""; // where in the page the person is
    private Uri shared; // a photo or a document another app gives, until the page is there
    private Voice voice;
    private WifiManager.MulticastLock near; // while it is on the screen the phone hears the computers announce themselves

    static Intent at(Context c, String view) {
        return new Intent(c, Main.class).setAction("view:" + view).putExtra("view", view).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        voice = new Voice(this, (state, v) -> js("milopMood('" + state + "'," + v + ")"));
        near = getApplicationContext().getSystemService(WifiManager.class).createMulticastLock("milop");
        near.setReferenceCounted(false);
        web = new WebView(this);
        web.setBackgroundColor(Look.of(this).page);
        dress();
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(web, new ViewGroup.LayoutParams(-1, -1));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom((int) (100 * Math.min(1.3f, getResources().getConfiguration().fontScale)));
        web.addJavascriptInterface(new Bridge(), "MilopNative");
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) Log.e(Core.TAG, "page: " + m.message() + " " + m.sourceId() + ":" + m.lineNumber());
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!home.isEmpty() && u.toString().startsWith(home + "/")) return false;
                outside(u.toString());
                return true;
            }

            @Override
            public void doUpdateVisitedHistory(WebView v, String url, boolean again) {
                String f = Uri.parse(url).getFragment();
                at = f == null ? "" : f;
            }

            /** Short of memory, Android closes the page. If nobody says otherwise it closes the whole app with it. */
            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                Log.w(Core.TAG, "the page has gone" + (d.didCrash() ? ", it crashed" : ""));
                ready = false;
                lost = true;
                setContentView(new View(Main.this));
                Core.main.post(() -> {
                    v.destroy();
                    if (onScreen == Main.this) again();
                });
                return true;
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                if (!url.startsWith(home + "/") || url.contains("?k=")) return;
                ready = true;
                Log.i(Core.TAG, "page ready");
                go();
            }
        });
        take(getIntent(), b != null);
        load();
    }

    /** A new page, where the other one was. */
    private void again() {
        setIntent(at(this, at));
        recreate();
    }

    private void load() {
        Core.work.execute(() -> {
            try {
                String url = Core.start(this);
                Core.main.post(() -> {
                    if (isDestroyed() || lost) return;
                    home = url.substring(0, url.indexOf("/?"));
                    web.loadUrl(url);
                });
            } catch (Exception e) {
                Log.e(Core.TAG, "start", e);
                Core.main.post(() -> {
                    TextView t = new TextView(this);
                    t.setPadding(60, 120, 60, 60);
                    t.setTextSize(17);
                    t.setText("Milop no ha podido abrir tus datos en este móvil: " + e.getMessage()
                            + "\n\nSi acabas de cambiar de móvil o de restaurar una copia, borra los datos de la app en los ajustes de Android y vuelve a conectarla desde el ordenador: allí está todo.");
                    setContentView(t);
                });
            }
        });
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        take(i, false);
        go();
    }

    /** old: Android opens the page again, with what it was opened for the first time. */
    private void take(Intent i, boolean old) {
        old |= (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0;
        Uri u = i.getData();
        if (u != null && "milop".equals(u.getScheme())) {
            String c = u.getQueryParameter("c"), a = u.getQueryParameter("a");
            // Closed without warning, as when Android updates its browser, it does not say that it is the old one.
            if (c != null && a != null && !old && !bare(c).equals(getPreferences(MODE_PRIVATE).getString("joined", ""))) wanted = "conectar/" + Uri.encode(c + "," + a);
        } else if (Intent.ACTION_SEND.equals(i.getAction()) && !old) {
            Object s = i.getExtras() == null ? null : i.getExtras().get(Intent.EXTRA_STREAM);
            if (s instanceof Uri) shared = (Uri) s;
            wanted = "hoy";
        } else if (i.getStringExtra("view") != null) {
            wanted = i.getStringExtra("view");
        }
    }

    private static String bare(String code) {
        return code.replaceAll("[^A-Za-z0-9]", "").toUpperCase(java.util.Locale.ROOT);
    }

    private void go() {
        if (!ready) return;
        if (wanted != null) js("location.hash=" + JSONObject.quote("#" + wanted));
        wanted = null;
        if (shared != null) {
            Uri u = shared;
            shared = null;
            Core.work.execute(() -> Photo.hand(this, u, false));
        }
    }

    void js(String code) {
        if (!lost) web.evaluateJavascript(code, null);
    }

    void outside(String url) {
        Uri u = Uri.parse(url);
        String s = u.getScheme() == null ? "" : u.getScheme();
        if (!s.equals("https") && !s.equals("http") && !s.equals("mailto") && !s.equals("tel") && !s.equals("geo")) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u));
        } catch (ActivityNotFoundException e) {
            Log.w(Core.TAG, "nothing opens " + s);
        }
    }

    @Override
    public void onBackPressed() {
        if (lost) {
            moveTaskToBack(true);
            return;
        }
        // First what is open over the page, then the page before, then out.
        web.evaluateJavascript("!!(window.milopBack&&milopBack())", r -> {
            if ("true".equals(r)) return;
            if (web.canGoBack()) web.goBack();
            else moveTaskToBack(true);
        });
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != 2 || result != RESULT_OK) return;
        for (Uri u : Photo.picked(this, data)) Core.work.execute(() -> Photo.hand(this, u, true));
    }

    @Override
    protected void onResume() {
        super.onResume();
        onScreen = this;
        near.acquire();
        if (lost) {
            again();
            return;
        }
        web.onResume();
        js("window.milopSeen&&milopSeen()");
        Core.ask(this, "phone", Phone.state(this), null);
        Phone.watchCalendar(this);
    }

    @Override
    protected void onPause() {
        super.onPause();
        near.release();
        if (voice.listening()) js("window.milopHearing&&milopHearing(null)");
        if (!lost) web.onPause();
        voice.stop();
    }

    @Override
    protected void onStop() {
        super.onStop();
        if (onScreen == this) onScreen = null;
        if (Wake.stale && onScreen == null) System.exit(0);
        Core.work.execute(() -> Wake.set(App.me)); // once put away its clocks stop, and the memory of the model has to go in time
    }

    @Override
    protected void onDestroy() {
        voice.close();
        if (!lost) web.destroy();
        super.onDestroy();
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] given) {
        if (code != 1 || given.length == 0) return;
        if (given[0] == 0) {
            listen();
            return;
        }
        android.widget.Toast.makeText(this, "Sin el micrófono no puedo oírte.", android.widget.Toast.LENGTH_LONG).show();
        // Said no for good, Android does not ask any more: it is in the settings.
        if (!shouldShowRequestPermissionRationale(names[0])) startActivity(new Intent(this, Permits.class));
    }

    private void listen() {
        if (!Voice.allowed(this)) {
            requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO}, 1);
            return;
        }
        if (voice.listening()) { // touched again, it stops
            voice.stop();
            js("window.milopHearing&&milopHearing(null)");
            return;
        }
        voice.listen(new Voice.Heard() {
            @Override
            public void level(float v) {
                js("milopMood('listening'," + v + ")");
            }

            @Override
            public void part(String text) {
                js("window.milopHearing&&milopHearing(" + JSONObject.quote(text) + ")");
            }

            @Override
            public void done(String text, String error, boolean broken) {
                js("window.milopHearing&&milopHearing(null)");
                if (text != null) js("milopHeard(" + JSONObject.quote(text) + ")");
                else if (broken) js("window.milopDeaf&&milopDeaf(" + JSONObject.quote(error) + ")");
                else android.widget.Toast.makeText(Main.this, error, android.widget.Toast.LENGTH_LONG).show();
            }
        });
    }

    /** The look, on what is around the page. */
    private void dress() {
        Look l = Look.of(this);
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(l.page));
        if (!lost) web.setBackgroundColor(l.page);
        bars(getWindow(), l);
    }

    static void bars(Window w, Look l) {
        int color = l.page;
        boolean dark = !l.light;
        w.setStatusBarColor(color);
        w.setNavigationBarColor(color);
        int f = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR, now = w.getDecorView().getSystemUiVisibility();
        w.getDecorView().setSystemUiVisibility(dark ? now & ~f : now | f);
    }

    /** What the page may ask of the phone. */
    private final class Bridge {
        @JavascriptInterface
        public void open(String url) {
            Core.main.post(() -> outside(url));
        }

        @JavascriptInterface
        public boolean ready() {
            return Listener.allowed(Main.this) && App.has(Main.this, android.Manifest.permission.READ_CALENDAR);
        }

        /** The code of another device has served its purpose. */
        @JavascriptInterface
        public void joined(String code) {
            getPreferences(MODE_PRIVATE).edit().putString("joined", bare(code)).apply();
        }

        @JavascriptInterface
        public void perms() {
            Core.main.post(() -> startActivity(new Intent(Main.this, Permits.class)));
        }

        @JavascriptInterface
        public void copy(String text) {
            Core.main.post(() -> getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Milop", text)));
        }

        @JavascriptInterface
        public void say(String text) {
            Core.main.post(() -> voice.say(text));
        }

        @JavascriptInterface
        public void pick() {
            Core.main.post(() -> Photo.pick(Main.this, 2));
        }

        @JavascriptInterface
        public void listen() {
            Core.main.post(Main.this::listen);
        }

        @JavascriptInterface
        public void look(String name, boolean dark) {
            Core.main.post(() -> {
                boolean other = !Look.of(Main.this).name.equals(name);
                Look.of(Main.this, name);
                dress();
                if (other) Widgets.refresh(Main.this);
            });
        }
    }
}
