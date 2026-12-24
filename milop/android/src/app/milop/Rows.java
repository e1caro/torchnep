package app.milop;

import android.content.Context;
import android.content.Intent;
import android.util.Log;
import android.view.View;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;

import org.json.JSONArray;
import org.json.JSONObject;

/** The list of the day widget: the agenda, the shopping or the messages. */
public final class Rows extends RemoteViewsService {
    @Override
    public RemoteViewsFactory onGetViewFactory(Intent i) {
        return new Factory(getApplicationContext(), i.getIntExtra("widget", 0));
    }

    static final class Factory implements RemoteViewsFactory {
        private final Context c;
        private final int id;
        private JSONArray rows = new JSONArray();
        private Look look;

        Factory(Context c, int id) {
            this.c = c;
            this.id = id;
            look = Look.of(c);
        }

        @Override
        public void onCreate() {}

        @Override
        public void onDataSetChanged() {
            try {
                JSONObject d = Widgets.data(c, id);
                look = Look.of(c, d.optString("look"));
                String tab = Widgets.state(c).getString("tab" + id, "agenda");
                JSONArray l = Core.list(d, tab.equals("compra") ? "buy" : tab.equals("bandeja") ? "inbox" : "rows");
                if (l.length() == 0) l.put(Core.json("k", "none", "text", tab.equals("compra") ? "La lista de la compra está vacía." : Listener.allowed(c) ? "Has leído todo." : "Toca aquí para dejarme ver tus mensajes."));
                rows = l;
                Log.i(Core.TAG, "widget list: " + tab + " " + rows.length());
            } catch (Exception e) {
                Log.e(Core.TAG, "widget list", e);
            }
        }

        @Override
        public RemoteViews getViewAt(int i) {
            JSONObject r = i < rows.length() ? rows.optJSONObject(i) : null;
            if (r == null) return new RemoteViews(c.getPackageName(), R.layout.row_none);
            return row(c, look, r);
        }

        @Override
        public int getCount() {
            return rows.length();
        }

        @Override
        public RemoteViews getLoadingView() {
            return new RemoteViews(c.getPackageName(), R.layout.row_none);
        }

        @Override
        public int getViewTypeCount() {
            return 6;
        }

        @Override
        public long getItemId(int i) {
            JSONObject r = rows.optJSONObject(i);
            return r == null ? i : (r.optString("k") + r.optString("id") + r.optString("text")).hashCode();
        }

        @Override
        public boolean hasStableIds() {
            return true;
        }

        @Override
        public void onDestroy() {}
    }

    private static void sub(RemoteViews v, String s, int color) {
        v.setTextViewText(R.id.sub, s);
        v.setTextColor(R.id.sub, color);
        v.setViewVisibility(R.id.sub, s.isEmpty() ? View.GONE : View.VISIBLE);
    }

    static RemoteViews row(Context c, Look look, JSONObject r) {
        String k = r.optString("k"), id = r.optString("id"), text = r.optString("text"), pkg = c.getPackageName();
        int ink = look.ink, soft = look.soft, faint = look.faint;
        RemoteViews v;
        switch (k) {
            case "head":
                v = new RemoteViews(pkg, R.layout.row_head);
                v.setTextViewText(R.id.text, text);
                v.setTextColor(R.id.text, look.accent);
                return v;
            case "event": {
                v = new RemoteViews(pkg, R.layout.row_event);
                boolean past = r.optBoolean("past"), now = r.optBoolean("now");
                v.setTextViewText(R.id.time, r.optString("time"));
                v.setTextColor(R.id.time, past ? faint : now ? ink : soft);
                v.setTextViewText(R.id.text, text);
                v.setTextColor(R.id.text, past ? soft : ink);
                sub(v, now ? "Ahora. " + r.optString("sub") : r.optString("sub"), past ? faint : soft);
                v.setInt(R.id.mark, "setColorFilter", past ? look.faint : look.tone(r.optString("c")));
                v.setInt(R.id.row, "setBackgroundResource", now ? look.shape(c, "now") : R.drawable.none);
                break;
            }
            case "task": {
                v = new RemoteViews(pkg, R.layout.row_task);
                v.setTextViewText(R.id.text, text);
                v.setInt(R.id.check, "setImageResource", R.drawable.ic_check); // Android gives the rows of the shopping another use
                v.setTextViewText(R.id.time, r.optString("time"));
                v.setViewVisibility(R.id.time, r.optString("time").isEmpty() ? View.GONE : View.VISIBLE);
                sub(v, r.optString("sub"), r.optBoolean("late") ? look.late : soft);
                v.setInt(R.id.check, "setColorFilter", r.optBoolean("prio") ? look.late : faint);
                v.setTextColor(R.id.text, ink);
                v.setTextColor(R.id.time, soft);
                v.setContentDescription(R.id.check, "Marcar como hecha");
                v.setOnClickFillInIntent(R.id.check, new Intent().putExtra("do", "task").putExtra("id", id));
                break;
            }
            case "buy":
                v = new RemoteViews(pkg, R.layout.row_task);
                v.setTextViewText(R.id.text, text);
                v.setViewVisibility(R.id.time, View.GONE);
                v.setViewVisibility(R.id.sub, View.GONE);
                v.setInt(R.id.check, "setImageResource", R.drawable.ic_box);
                v.setInt(R.id.check, "setColorFilter", faint);
                v.setTextColor(R.id.text, ink);
                v.setContentDescription(R.id.check, "Marcar como comprado");
                v.setOnClickFillInIntent(R.id.check, new Intent().putExtra("do", "bought").putExtra("id", id));
                break;
            case "msg": {
                v = new RemoteViews(pkg, R.layout.row_msg);
                int n = r.optInt("count");
                v.setImageViewBitmap(R.id.face, Band.face(c, look, text));
                v.setTextViewText(R.id.text, text);
                v.setTextViewText(R.id.time, r.optString("time"));
                v.setTextViewText(R.id.sub, r.optString("sub"));
                v.setTextViewText(R.id.count, String.valueOf(n));
                v.setInt(R.id.count, "setBackgroundResource", look.shape(c, "count"));
                v.setTextColor(R.id.count, look.goldInk);
                v.setTextColor(R.id.text, ink);
                v.setTextColor(R.id.sub, soft);
                v.setTextColor(R.id.time, soft);
                v.setViewVisibility(R.id.count, n > 1 ? View.VISIBLE : View.GONE);
                break;
            }
            default:
                v = new RemoteViews(pkg, R.layout.row_none);
                v.setTextViewText(R.id.text, text);
                v.setTextColor(R.id.text, soft);
        }
        v.setOnClickFillInIntent(R.id.row, new Intent().putExtra("do", "open").putExtra("kind", k).putExtra("id", id));
        return v;
    }
}
