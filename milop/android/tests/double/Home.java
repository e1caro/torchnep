package com.whatsapp;

import android.app.Activity;
import android.appwidget.AppWidgetHost;
import android.appwidget.AppWidgetHostView;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Intent;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.util.Log;
import android.widget.LinearLayout;

/** A home screen with the widgets asked for: --es show "Bar:372x64,Day:372x560". */
public class Home extends Activity {
    private AppWidgetHost host;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        host = new AppWidgetHost(this, 7);
        show(getIntent().getStringExtra("show"));
    }

    @Override
    protected void onNewIntent(Intent i) {
        show(i.getStringExtra("show"));
    }

    private void show(String what) {
        host.deleteHost();
        float k = getResources().getDisplayMetrics().density;
        LinearLayout page = new LinearLayout(this);
        page.setOrientation(LinearLayout.VERTICAL);
        page.setGravity(android.view.Gravity.CENTER_HORIZONTAL);
        page.setPadding(0, (int) (44 * k), 0, 0);
        page.setBackground(new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{0xff6f8f8a, 0xff3c5a6b, 0xff8a6f7e}));
        AppWidgetManager m = AppWidgetManager.getInstance(this);
        for (String one : what.split(",")) {
            String[] p = one.split("[:x]");
            int w = Integer.parseInt(p[1]), h = Integer.parseInt(p[2]), id = host.allocateAppWidgetId();
            Bundle o = new Bundle();
            o.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, w);
            o.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, w);
            o.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, h);
            o.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, h);
            if (!m.bindAppWidgetIdIfAllowed(id, new ComponentName("app.milop", "app.milop.Widgets$" + p[0]), o)) {
                Log.e("Doble", "not allowed to show " + one);
                continue;
            }
            AppWidgetHostView v = host.createView(getApplicationContext(), id, m.getAppWidgetInfo(id));
            v.setPadding(0, 0, 0, 0);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams((int) (w * k), (int) (h * k));
            lp.bottomMargin = (int) (14 * k);
            page.addView(v, lp);
        }
        setContentView(page);
        host.startListening();
    }
}
