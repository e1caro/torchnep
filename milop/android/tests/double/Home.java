package com.whatsapp;

import android.app.Activity;
import android.appwidget.AppWidgetHost;
import android.appwidget.AppWidgetHostView;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Log;
import android.widget.LinearLayout;

import java.io.OutputStream;

/** A home screen with the widgets asked for: --es show "Bar:372x64,Day:372x560". Or a gallery, which shares a photo of its own: --es share ticket. */
public class Home extends Activity {
    private AppWidgetHost host;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        host = new AppWidgetHost(this, 7);
        if (getIntent().hasExtra("share")) share(getIntent().getStringExtra("share"));
        else show(getIntent().getStringExtra("show"));
    }

    @Override
    protected void onNewIntent(Intent i) {
        if (i.hasExtra("share")) share(i.getStringExtra("share"));
        else show(i.getStringExtra("show"));
    }

    private void share(String name) {
        try {
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, name + ".png");
            v.put(MediaStore.MediaColumns.MIME_TYPE, "image/png");
            Uri u = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
            Bitmap b = Bitmap.createBitmap(900, 1400, Bitmap.Config.ARGB_8888);
            b.eraseColor(0xffe8c06a);
            try (OutputStream o = getContentResolver().openOutputStream(u)) {
                b.compress(Bitmap.CompressFormat.PNG, 100, o);
            }
            startActivity(new Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK)
                    .setComponent(new ComponentName("app.milop", "app.milop.Share")));
            Log.i("Doble", "shared " + u);
        } catch (Exception e) {
            Log.e("Doble", "not shared", e);
        }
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
        for (String one : what == null ? new String[0] : what.split(",")) { // opened as any other app, it shows nothing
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
