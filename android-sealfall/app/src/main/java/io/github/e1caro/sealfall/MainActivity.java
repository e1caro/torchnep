package io.github.e1caro.sealfall;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.res.AssetManager;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;

/**
 * Sealfall as an Android app (the same scheme as android-poker/ and android-blackjack/).
 *
 * The whole web app (the sealfall folder) is packed inside the APK under assets/www and shown full screen from
 * https://appassets.androidplatform.net, a secure origin served by the app itself, so storage works exactly like on
 * the web and the app needs no network. Links to other sites open in the browser.
 *
 * A WebView has no clipboard of its own for pages, so the app adds one as window.SealfallNative.copy.
 *
 * Updates itself, see Updater: only the files that changed are fetched from the published game, a broken download goes on
 * where it stopped, and the page is told how far it is (window.sealfallNew). The new version is shown when the player
 * touches the line on the home page, when the app comes back to the screen on the home page, or at the next start. The
 * duel in play is kept: it lives in the WebView's storage for the same origin. The APK only needs reinstalling when
 * this native part changes (a list of files with a shell number higher than SHELL).
 */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final long[] AGAIN = {5000, 15000, 30000, 60000, 120000};
    private static final long REST = 10 * 60000L;
    private static Updater updater; // one for the whole process: two would write into the same folder
    private static volatile int news; // 0 nothing, 1 to 99 on its way, 100 ready, -1 needs a new app

    private final Handler clock = new Handler(Looper.getMainLooper());
    private final Runnable look = this::look;
    private WebView web;
    private long shown; // the time of the version on screen
    private int failed;
    private boolean front;

    private synchronized Updater updater() {
        if (updater == null) {
            final AssetManager am = getApplicationContext().getAssets();
            try {
                updater = new Updater(new File(getNoBackupFilesDir(), "game"), p -> am.open("www/" + p), BuildConfig.GAME, BuildConfig.SHELL);
            } catch (IOException e) {
                throw new IllegalStateException("the APK has no list of files", e);
            }
        }
        return updater;
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);

        final Updater up = updater();
        if (up.waiting()) { up.take(); news = 0; }
        shown = up.shownTime();
        final String dir = "/v" + shown + "/";

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setUserAgentString(s.getUserAgentString() + " SealfallApp/1"
                + " SealfallShell/" + BuildConfig.SHELL + " SealfallApk/" + BuildConfig.VERSION_CODE);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Bridge(), "SealfallNative");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (!HOST.equals(u.getHost()) || u.getPath() == null) return null;
                String p = u.getPath();
                InputStream in = null;
                if (p.startsWith(dir)) {
                    p = p.substring(dir.length());
                    try { in = up.open(p); } catch (IOException ignored) { /* answered as not found */ }
                }
                if (in != null) return new WebResourceResponse(Updater.type(p), null, in);
                WebResourceResponse none = new WebResourceResponse("text/plain", "UTF-8", new ByteArrayInputStream(new byte[0]));
                none.setStatusCodeAndReasonPhrase(404, "Not Found");
                return none;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (HOST.equals(u.getHost())) return false; // the app's own pages stay inside
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u)); // anything else opens in the browser
                } catch (Exception ignored) {
                    // nothing on the phone can open it
                }
                return true;
            }
        });

        // Full screen: the status bar and the navigation buttons are hidden (a swipe from an edge shows them for a
        // moment over the page) and the page also fills the camera cutout. Only the keyboard pushes the page up
        // (a WebView ignores its own padding, so the frame takes it).
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.bg));
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 30) {
            root.setOnApplyWindowInsetsListener((v, in) -> {
                Insets bars = in.getInsets(WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsets.CONSUMED;
            });
        }

        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        hideBars();

        // Back closes an open card or menu sheet, and leaves the app when there is none.
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBackOrFinish);
        }

        if (state == null || state.getLong("webVer", 0) != shown || web.restoreState(state) == null)
            web.loadUrl("https://" + HOST + dir + "index.html");
        new Thread(() -> {
            up.clean();
            Updater.deleteAll(new File(getFilesDir(), "web")); // copies that the first native version kept
        }).start();
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) hideBars();
    }

    private void goBackOrFinish() {
        if (web == null) {
            finish();
            return;
        }
        web.evaluateJavascript("(window.SealfallApp && SealfallApp.back && SealfallApp.back()) ? 'handled' : 'none'", result -> {
            if (!"\"handled\"".equals(result)) finish();
        });
    }

    // Older Android (and any version that does not use the callback above) calls this instead.
    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        goBackOrFinish();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
        out.putLong("webVer", shown);
    }

    @Override
    protected void onPause() {
        super.onPause();
        front = false;
        clock.removeCallbacks(look);
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        front = true;
        if (updater().waiting()) web.evaluateJavascript("!!(window.sealfallIdle && sealfallIdle())", r -> { if ("true".equals(r)) openNew(); });
        else clock.postDelayed(look, 1500);
    }

    // ---------- updates ----------

    /** Looks for a newer version while the app is on the screen; after a failure it tries again soon and goes on where it stopped. */
    private void look() {
        clock.removeCallbacks(look);
        if (!front) return;
        if (updater().waiting()) { tell(100); return; }
        new Thread(() -> {
            final int r = updater().check(p -> tell(Math.max(1, p)));
            if (r == Updater.READY) tell(updater().waiting() ? 100 : 0);
            else if (r == Updater.OLD_SHELL) tell(-1);
            else if (r == Updater.NONE) tell(0);
            else if (r == Updater.BUSY) tell(news); // a check that the last screen began: this page hears of it here
            runOnUiThread(() -> {
                if (r != Updater.BUSY) failed = r == Updater.FAILED ? failed + 1 : 0;
                clock.removeCallbacks(look);
                if (front && r != Updater.READY) clock.postDelayed(look, r == Updater.BUSY ? AGAIN[0] : failed == 0 ? REST : AGAIN[Math.min(failed, AGAIN.length) - 1]);
            });
        }).start();
    }

    private void tell(final int p) {
        news = p;
        runOnUiThread(() -> { if (!isDestroyed()) web.evaluateJavascript("window.sealfallNew && sealfallNew(" + p + ")", null); });
    }

    private void openNew() {
        if (front && updater().waiting()) recreate();
    }

    @Override
    protected void onDestroy() {
        clock.removeCallbacks(look);
        web.destroy();
        super.onDestroy();
    }

    /** What the web app can call as window.SealfallNative.* (these run on a background thread). */
    private class Bridge {
        /** How far a newer version is: 0 none, 1 to 99 on its way, 100 ready, -1 needs a new app. */
        @JavascriptInterface
        public int news() { return news; }

        @JavascriptInterface
        public void open() { runOnUiThread(MainActivity.this::openNew); }

        @JavascriptInterface
        public void copy(final String text) {
            runOnUiThread(() -> {
                ClipboardManager cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
                if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("Sealfall", text));
            });
        }
    }
}
