package app.milop;

import android.annotation.SuppressLint;
import android.app.Presentation;
import android.content.Context;
import android.content.Intent;
import android.content.MutableContextWrapper;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.PixelFormat;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.media.Image;
import android.media.ImageReader;
import android.net.Uri;
import android.os.SystemClock;
import android.util.Base64;
import android.util.DisplayMetrics;
import android.util.Log;
import android.view.InputDevice;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

/**
 * The page where Milop does the errands. While nobody looks it lives on a screen that only exists in memory, so that
 * it works as if it were in front; when the person has to sign in or pay, it moves to {@link Shop} with all it had.
 * Everything about it is touched from the main thread.
 */
@SuppressLint("StaticFieldLeak")
final class Web {
    private Web() {}

    private static WebView view;
    private static MutableContextWrapper base;
    private static FrameLayout back; // where it is when nobody looks
    private static Presentation stage;
    private static VirtualDisplay screen;
    private static ImageReader paper;
    private static boolean gone, held; // held: the person has it in front
    private static String said = "", accept = "", landing;
    private static boolean asked;
    private static CompletableFuture<String> arrival;

    interface On {
        void run(CompletableFuture<String> out) throws Exception;
    }

    /** Does something on the main thread and waits for what comes of it. */
    private static String on(int seconds, On what) throws Exception {
        CompletableFuture<String> f = new CompletableFuture<>();
        Core.main.post(() -> {
            try {
                what.run(f);
            } catch (Exception e) {
                f.completeExceptionally(e);
            }
        });
        try {
            return f.get(seconds, TimeUnit.SECONDS);
        } catch (java.util.concurrent.TimeoutException e) {
            throw new Exception("la página no responde");
        } catch (java.util.concurrent.ExecutionException e) {
            Throwable t = e.getCause();
            throw new Exception(t.getMessage() == null ? "la página ha fallado" : t.getMessage());
        }
    }

    static String act(Context c, String what, JSONObject a) throws Exception {
        Context app = c.getApplicationContext();
        switch (what) {
            case "start":
                return on(20, f -> {
                    if (view == null) open(app);
                    f.complete("");
                });
            case "run":
                return on(15, f -> page().evaluateJavascript(a.optString("js"), f::complete));
            case "go":
                return on(35, f -> {
                    WebView v = page();
                    if (arrival != null) arrival.complete("");
                    arrival = f;
                    landing = a.optString("url");
                    v.loadUrl(landing);
                });
            case "tap":
                return tap(a);
            case "shot":
                return on(8, f -> f.complete(shot()));
            case "show":
                Phone.start(c, new Intent(c, Shop.class), "Te toca a ti", "Hace falta que hagas algo en la web para seguir con tu encargo.");
                return "";
            case "busy":
                return on(5, f -> f.complete(view != null && view.getProgress() < 100 ? "si" : "no"));
            case "said":
                return on(5, f -> {
                    f.complete(Core.json("text", said, "asked", asked).toString());
                    said = "";
                    asked = false;
                });
            case "accept":
                return on(5, f -> {
                    accept = a.optString("text");
                    f.complete("");
                });
            case "gone":
                return on(5, f -> f.complete(view == null || gone ? "si" : "no"));
            case "close":
                return on(5, f -> {
                    close();
                    f.complete("");
                });
            default:
                throw new Exception("el móvil no sabe hacer " + what);
        }
    }

    private static WebView page() throws Exception {
        if (view == null || gone) throw new Exception("la ventana del navegador se ha cerrado");
        return view;
    }

    private static String tap(JSONObject a) throws Exception {
        String size = on(10, f -> page().evaluateJavascript(a.optString("size"), f::complete));
        return on(10, f -> {
            WebView v = page();
            float wide = Float.parseFloat(size);
            if (!v.isAttachedToWindow() || !(wide > 0)) {
                v.evaluateJavascript(a.optString("poke"), r -> f.complete(""));
                return;
            }
            float k = v.getWidth() / wide, x = (float) a.optDouble("x") * k, y = (float) a.optDouble("y") * k;
            // Both at once, with the times of a quick touch: with a wait between them, a busy phone takes it for a long one.
            long t = SystemClock.uptimeMillis();
            touch(v, t - 60, t - 60, MotionEvent.ACTION_DOWN, x, y);
            touch(v, t - 60, t, MotionEvent.ACTION_UP, x, y);
            f.complete("");
        });
    }

    private static void touch(View v, long from, long at, int what, float x, float y) {
        MotionEvent e = MotionEvent.obtain(from, at, what, x, y, 0);
        e.setSource(InputDevice.SOURCE_TOUCHSCREEN);
        v.dispatchTouchEvent(e);
        e.recycle();
    }

    private static String shot() throws Exception {
        WebView v = page();
        int w = 520;
        if (v.getWidth() < 1) throw new Exception("no hay nada que ver");
        float k = (float) w / v.getWidth();
        Bitmap b = Bitmap.createBitmap(w, Math.min(900, Math.max(1, (int) (v.getHeight() * k))), Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        c.drawColor(0xffffffff);
        c.scale(k, k);
        c.translate(-v.getScrollX(), -v.getScrollY());
        v.draw(c);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.JPEG, 60, out);
        b.recycle();
        return Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private static void open(Context app) {
        gone = false;
        base = new MutableContextWrapper(app);
        view = new WebView(base);
        WebSettings s = view.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        s.setSupportMultipleWindows(false);
        CookieManager.getInstance().setAcceptThirdPartyCookies(view, true); // banks and ways to sign in need them
        view.setWebViewClient(new Pages());
        view.setWebChromeClient(new Boxes());

        DisplayMetrics m = app.getResources().getDisplayMetrics();
        int w = Math.min(m.widthPixels, m.heightPixels), h = Math.max(m.widthPixels, m.heightPixels);
        back = new FrameLayout(app);
        back.addView(view, new FrameLayout.LayoutParams(-1, -1));
        try {
            paper = ImageReader.newInstance(w, h, PixelFormat.RGBA_8888, 2);
            paper.setOnImageAvailableListener(r -> {
                Image i = r.acquireLatestImage();
                if (i != null) i.close();
            }, Core.main);
            screen = app.getSystemService(DisplayManager.class).createVirtualDisplay("milop-encargos", w, h, m.densityDpi, paper.getSurface(), 0);
            stage = new Presentation(app, screen.getDisplay());
            stage.getWindow().setType(WindowManager.LayoutParams.TYPE_PRIVATE_PRESENTATION);
            stage.setContentView(back, new ViewGroup.LayoutParams(-1, -1));
            stage.show();
            Log.i(Core.TAG, "errands: on a screen of its own");
        } catch (RuntimeException e) { // without it the page still works, though some think that nobody looks
            Log.w(Core.TAG, "errands: no screen", e);
            back.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY));
            back.layout(0, 0, w, h);
        }
        view.requestFocus();
    }

    private static void close() {
        if (view != null) {
            if (view.getParent() != null) ((ViewGroup) view.getParent()).removeView(view);
            view.destroy();
        }
        if (stage != null) stage.dismiss();
        if (screen != null) screen.release();
        if (paper != null) paper.close();
        view = null;
        stage = null;
        screen = null;
        paper = null;
        CookieManager.getInstance().flush();
        Shop.end();
    }

    // ---- in the hands of the person ----

    /** Moves the page to where the person can see it. False when there is none. */
    static boolean into(Shop a, FrameLayout to) {
        if (view == null || gone) return false;
        ((ViewGroup) view.getParent()).removeView(view);
        base.setBaseContext(a);
        held = true;
        to.addView(view, new FrameLayout.LayoutParams(-1, -1));
        view.requestFocus();
        return true;
    }

    static void out() {
        if (!held || view == null) return;
        held = false;
        if (view.getParent() != null) ((ViewGroup) view.getParent()).removeView(view);
        base.setBaseContext(App.me);
        back.addView(view, new FrameLayout.LayoutParams(-1, -1));
        CookieManager.getInstance().flush(); // whoever signed in does not have to again
    }

    static boolean goBack() {
        if (view == null || !view.canGoBack()) return false;
        view.goBack();
        return true;
    }

    static String host() {
        String h = view == null || view.getUrl() == null ? "" : Uri.parse(view.getUrl()).getHost();
        return h == null ? "" : h.startsWith("www.") ? h.substring(4) : h;
    }

    private static void arrived(String error) {
        if (arrival == null) return;
        CompletableFuture<String> f = arrival;
        arrival = null;
        if (error == null) f.complete("");
        else f.completeExceptionally(new Exception(error));
    }

    private static final class Pages extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            String s = r.getUrl().getScheme();
            if ("https".equals(s) || "http".equals(s)) return false;
            // The app of the bank, for one. Only if it is the person who touches it.
            if (held && r.hasGesture() && !"file".equals(s) && !"content".equals(s) && !"javascript".equals(s)) {
                try {
                    Intent i = Intent.parseUri(r.getUrl().toString(), Intent.URI_INTENT_SCHEME).addCategory(Intent.CATEGORY_BROWSABLE);
                    i.setComponent(null);
                    i.setSelector(null);
                    base.startActivity(i);
                } catch (Exception e) {
                    Log.w(Core.TAG, "nothing opens " + s);
                }
            }
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            // No page of the web has anything to look for inside this phone, where the interface of Milop also listens.
            String h = r.getUrl().getHost();
            if (h != null && (h.startsWith("127.") || h.equals("localhost") || h.endsWith(".localhost") || h.equals("0.0.0.0") || h.contains("::1")))
                return new WebResourceResponse("text/plain", "utf-8", 403, "No", null, new ByteArrayInputStream(new byte[0]));
            return null;
        }

        @Override
        public void doUpdateVisitedHistory(WebView v, String url, boolean again) {
            arrived(null);
            Shop.moved();
        }

        @Override
        public void onPageFinished(WebView v, String url) {
            arrived(null);
        }

        @Override
        public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (r.isForMainFrame()) arrived("esa página no abre (" + e.getDescription() + ")");
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            Log.w(Core.TAG, "errands: the page has gone");
            gone = true;
            arrived("la página ha fallado");
            Core.main.post(Web::close);
            return true;
        }
    }

    /** The boxes a page opens by itself. A notice is closed; a question is answered no, unless the person agreed to it.
     *  A moment later, as when a person does: answered while it is still opening, the page felt no finger after it. */
    private static final class Boxes extends WebChromeClient {
        @Override
        public boolean onJsAlert(WebView v, String url, String text, JsResult r) {
            if (held) return false;
            said = text;
            asked = false;
            Core.main.post(r::confirm);
            return true;
        }

        @Override
        public boolean onJsConfirm(WebView v, String url, String text, JsResult r) {
            if (held) return false;
            if (!accept.isEmpty() && accept.equals(text)) {
                Core.main.post(r::confirm);
                return true;
            }
            said = text;
            asked = true;
            Core.main.post(r::cancel);
            return true;
        }

        @Override
        public boolean onJsPrompt(WebView v, String url, String text, String value, JsPromptResult r) {
            if (held) return false;
            said = text;
            asked = true;
            Core.main.post(r::cancel);
            return true;
        }

        @Override
        public boolean onJsBeforeUnload(WebView v, String url, String text, JsResult r) {
            if (held) return false;
            Core.main.post(r::confirm);
            return true;
        }
    }
}
