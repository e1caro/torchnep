package com.whatsapp;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.inputmethodservice.InputMethodService;
import android.util.Base64;
import android.util.Log;
import android.view.View;
import android.view.inputmethod.InputConnection;

/** A keyboard that writes what it is told, in place of what there was: --es text <base64>. Keys sent one by one get lost on a slow emulator. */
public class Keys extends InputMethodService {
    private static Keys up;

    @Override
    public void onCreate() {
        super.onCreate();
        up = this;
    }

    @Override
    public void onDestroy() {
        up = null;
        super.onDestroy();
    }

    @Override
    public View onCreateInputView() { // as tall as a real one
        final int high = (int) (270 * getResources().getDisplayMetrics().density);
        View v = new View(this) {
            @Override
            protected void onMeasure(int w, int h) { // left to itself it would take the whole screen
                setMeasuredDimension(MeasureSpec.getSize(w), high);
            }
        };
        v.setBackgroundColor(0xffd5dbe3);
        return v;
    }

    @Override
    public boolean onEvaluateFullscreenMode() {
        return false;
    }

    public static class Told extends BroadcastReceiver {
        @Override
        public void onReceive(Context c, Intent i) {
            InputConnection in = up == null ? null : up.getCurrentInputConnection();
            Log.i("Doble", "keys: " + (up == null ? "not up" : in == null ? "nowhere to write" : "written"));
            if (in == null) return;
            in.beginBatchEdit();
            in.performContextMenuAction(android.R.id.selectAll);
            in.commitText(new String(Base64.decode(i.getStringExtra("text"), 0), java.nio.charset.StandardCharsets.UTF_8), 1);
            in.endBatchEdit();
        }
    }
}
