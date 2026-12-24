package app.milop;

import android.app.Activity;
import android.os.Bundle;
import android.text.TextUtils;
import android.view.Gravity;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

/** The page of an errand in front of the person: to sign in, to give a code, to pay, or just to look. */
public final class Shop extends Activity {
    private static Shop open;
    private FrameLayout frame;
    private TextView site, task, done;
    private Look look;
    private boolean mine; // it is the person's turn

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        look = Look.of(this);
        Main.bars(getWindow(), look);
        LinearLayout all = new LinearLayout(this);
        all.setOrientation(LinearLayout.VERTICAL);
        all.setBackgroundColor(look.page);
        all.setFitsSystemWindows(true);

        LinearLayout top = new LinearLayout(this);
        top.setOrientation(LinearLayout.VERTICAL);
        top.setPadding(dp(18), dp(10), dp(18), dp(10));
        task = text(16, look.ink, true);
        task.setMaxLines(3);
        site = text(13, look.soft, false);
        site.setSingleLine(true);
        site.setEllipsize(TextUtils.TruncateAt.START); // the end of a name is what cannot be faked
        top.addView(task);
        top.addView(site);
        all.addView(top);

        frame = new FrameLayout(this);
        all.addView(frame, new LinearLayout.LayoutParams(-1, 0, 1));

        LinearLayout foot = new LinearLayout(this);
        foot.setGravity(Gravity.CENTER_VERTICAL);
        foot.setPadding(dp(12), dp(8), dp(12), dp(8));
        TextView stop = text(15, look.soft, false);
        stop.setText("Dejar el encargo");
        stop.setPadding(dp(12), dp(14), dp(12), dp(14));
        stop.setOnClickListener(v -> tell("stop"));
        foot.addView(stop, new LinearLayout.LayoutParams(0, -2, 1));
        done = text(16, look.mainInk, true);
        done.setGravity(Gravity.CENTER);
        done.setPadding(dp(22), dp(13), dp(22), dp(13));
        done.setBackgroundResource(look.shape(this, "main"));
        foot.addView(done);
        all.addView(foot);
        setContentView(all);
        state();
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    private TextView text(int size, int color, boolean strong) {
        TextView t = new TextView(this);
        t.setTextSize(size);
        t.setTextColor(color);
        if (strong) t.setTypeface(android.graphics.Typeface.create("sans-serif-medium", 0));
        return t;
    }

    private void state() {
        Core.ask(this, "errand", Core.json("do", "state"), (o, e) -> {
            if (isDestroyed()) return;
            mine = o != null && "tuya".equals(o.optString("state"));
            String ask = o == null ? "" : o.optString("ask"), title = o == null ? "" : o.optString("title");
            task.setText(ask.isEmpty() ? title.isEmpty() ? "La ventana de los encargos" : title : ask);
            done.setText(mine ? "Ya está, sigue tú" : "Volver");
            done.setOnClickListener(v -> {
                if (mine) tell("yes");
                else finish();
            });
        });
    }

    private void tell(String what) {
        Core.ask(this, "errand", Core.json("do", what), (o, e) -> finish());
    }

    @Override
    protected void onStart() {
        super.onStart();
        open = this;
        Main.onScreen = this;
        if (!Web.into(this, frame)) {
            finish();
            return;
        }
        site.setText(Web.host());
        state();
    }

    @Override
    protected void onStop() {
        super.onStop();
        Web.out();
        if (Main.onScreen == this) Main.onScreen = null;
        if (open == this) open = null;
    }

    @Override
    public void onBackPressed() {
        if (!Web.goBack()) finish();
    }

    /** What the errand is at: once the person has done their part, the window goes by itself. */
    static void now(String state) {
        if (open != null && open.mine && !state.equals("tuya")) open.finish();
    }

    /** The page has gone to another. */
    static void moved() {
        if (open != null) open.site.setText(Web.host());
    }

    static void end() {
        if (open != null) open.finish();
    }
}
