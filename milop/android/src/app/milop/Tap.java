package app.milop;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

/** A touch on a row of a widget. It has no screen: it does it, or opens Milop where it belongs. */
public final class Tap extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Intent i = getIntent();
        String act = String.valueOf(i.getStringExtra("do")), id = String.valueOf(i.getStringExtra("id")), kind = String.valueOf(i.getStringExtra("kind"));
        if (act.equals("task") || act.equals("bought")) {
            Core.ask(getApplicationContext(), act, Core.json("id", id, "done", true), null);
        } else if (kind.equals("msg")) {
            startActivity(Main.at(this, "bandeja/" + Uri.encode(id)));
        } else if (kind.equals("none") && "bandeja".equals(tab()) && !Listener.allowed(this)) {
            startActivity(new Intent(this, Permits.class));
        } else {
            startActivity(Main.at(this, kind.equals("buy") ? "compra" : kind.equals("task") ? "tareas" : "agenda"));
        }
        finish();
    }

    private String tab() {
        int[] ids = android.appwidget.AppWidgetManager.getInstance(this).getAppWidgetIds(new android.content.ComponentName(this, Widgets.Day.class));
        for (int id : ids) if ("bandeja".equals(Widgets.state(this).getString("tab" + id, ""))) return "bandeja";
        return "";
    }
}
