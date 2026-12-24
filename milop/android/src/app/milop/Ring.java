package app.milop;

import android.app.Activity;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** An alarm, over the locked screen: the time, what it is for, and the two things one wants to press half asleep. */
public final class Ring extends Activity {
    static Ring open;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        open = this;
        Look look = Look.of(this);
        Main.bars(getWindow(), look);
        String id = getIntent().getStringExtra("notice"), title = getIntent().getStringExtra("title");
        LinearLayout all = new LinearLayout(this);
        all.setOrientation(LinearLayout.VERTICAL);
        all.setGravity(Gravity.CENTER);
        all.setPadding(dp(28), dp(40), dp(28), dp(40));
        all.setBackgroundColor(look.page);
        TextView time = text(new SimpleDateFormat("H:mm", Locale.ROOT).format(new Date()), 88, look.ink);
        time.setTypeface(look.heads);
        all.addView(time);
        TextView what = text(title, 22, look.soft);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2);
        p.bottomMargin = dp(70);
        all.addView(what, p);
        all.addView(button("Parar", look, true, v -> done("ring-stop", id)));
        if (id != null && id.startsWith("a-")) all.addView(button("5 minutos más", look, false, v -> done("ring-again", id)));
        setContentView(all);
    }

    private void done(String what, String id) {
        sendBroadcast(new Intent(this, Wake.class).setAction(what).putExtra("notice", id).putExtra("title", getIntent().getStringExtra("title")));
        finish();
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    private TextView text(String s, int size, int color) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(size);
        t.setTextColor(color);
        t.setGravity(Gravity.CENTER);
        return t;
    }

    private View button(String s, Look look, boolean main, View.OnClickListener on) {
        TextView t = text(s, 21, main ? look.mainInk : look.ink);
        t.setTypeface(android.graphics.Typeface.create("sans-serif-medium", 0));
        t.setPadding(dp(20), dp(20), dp(20), dp(20));
        t.setBackgroundResource(look.shape(this, main ? "main" : "fill"));
        t.setOnClickListener(on);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2);
        p.bottomMargin = dp(14);
        t.setLayoutParams(p);
        return t;
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        if (open == this) open = null;
    }
}
