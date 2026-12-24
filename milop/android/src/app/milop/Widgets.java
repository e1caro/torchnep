package app.milop;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.ColorStateList;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The three widgets: the day (whole), the month, and the bar. */
final class Widgets {
    static final Class<?>[] KINDS = {Day.class, Month.class, Bar.class};

    private Widgets() {}

    public static class Day extends Base {}

    public static class Month extends Base {}

    public static class Bar extends Base {}

    /** What the three have in common: they are drawn again whole, from what the core answers. */
    public abstract static class Base extends AppWidgetProvider {
        @Override
        public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
            PendingResult r = goAsync();
            Core.work.execute(() -> {
                for (int id : ids) draw(c, id);
                r.finish();
            });
        }

        @Override
        public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) {
            onUpdate(c, m, new int[]{id});
        }

        @Override
        public void onDeleted(Context c, int[] ids) {
            SharedPreferences.Editor e = state(c).edit();
            for (int id : ids) e.remove("day" + id).remove("month" + id).remove("tab" + id).remove("open" + id);
            e.apply();
        }

        @Override
        public void onReceive(Context c, Intent i) {
            if (!"move".equals(i.getAction())) {
                super.onReceive(c, i);
                return;
            }
            // A day, a month or a section chosen in the widget
            int id = i.getIntExtra("widget", 0);
            SharedPreferences.Editor e = state(c).edit();
            for (String k : new String[]{"day", "month", "tab"}) if (i.hasExtra(k)) e.putString(k + id, i.getStringExtra(k));
            if (i.hasExtra("open")) e.putBoolean("open" + id, i.getBooleanExtra("open", false));
            e.putLong("at" + id, System.currentTimeMillis()).apply();
            onUpdate(c, null, new int[]{id});
        }
    }

    static SharedPreferences state(Context c) {
        return c.getSharedPreferences("widgets", Context.MODE_PRIVATE);
    }

    static void refresh(Context c) {
        if (c == null) return;
        Core.work.execute(() -> {
            for (Class<?> k : KINDS) for (int id : AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, k))) draw(c, id);
        });
    }

    private static synchronized void draw(Context c, int id) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        if (m.getAppWidgetInfo(id) == null) return;
        String kind = m.getAppWidgetInfo(id).provider.getClassName();
        Bundle o = m.getAppWidgetOptions(id);
        boolean wide = c.getResources().getConfiguration().orientation == android.content.res.Configuration.ORIENTATION_LANDSCAPE;
        float w = o.getInt(wide ? AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH : AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 340);
        float h = o.getInt(wide ? AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT : AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 420);
        if (w < 60) w = 340;
        if (h < 40) h = kind.endsWith("Bar") ? 60 : 420;
        try {
            RemoteViews v = kind.endsWith("Bar") ? bar(c, id, w) : kind.endsWith("Month") ? month(c, id, w, h) : day(c, id, w, h);
            m.updateAppWidget(id, v);
            if (kind.endsWith("Day")) m.notifyAppWidgetViewDataChanged(id, R.id.list);
            Log.i(Core.TAG, "widget drawn: " + kind.substring(kind.indexOf('$') + 1) + " " + Math.round(w) + "x" + Math.round(h));
        } catch (Exception e) {
            Log.e(Core.TAG, "widget " + kind, e);
        }
    }

    /** What the core gives for a widget, at the day and month it is showing. After an hour it is back at today. */
    static JSONObject data(Context c, int id) throws Exception {
        SharedPreferences s = state(c);
        boolean fresh = System.currentTimeMillis() - s.getLong("at" + id, 0) < 3600 * 1000;
        return Core.call(c, "widget", Core.json("day", fresh ? s.getString("day" + id, "") : "", "month", fresh ? s.getString("month" + id, "") : ""));
    }

    static int color(String s, int or) {
        try {
            return s == null || s.isEmpty() ? or : android.graphics.Color.parseColor(s);
        } catch (IllegalArgumentException e) {
            return or;
        }
    }

    static int mix(int a, int b, float t) {
        int out = 0xff;
        for (int s = 16; s >= 0; s -= 8) out = out << 8 | Math.round((a >> s & 255) * (1 - t) + (b >> s & 255) * t);
        return out;
    }

    // ---- where a touch leads ----

    static PendingIntent view(Context c, String view) {
        return PendingIntent.getActivity(c, 100, Main.at(c, view), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static PendingIntent quick(Context c, String kind, String date, boolean listen) {
        Intent i = new Intent(c, Quick.class).setData(Uri.parse("milop-quick:" + kind + "/" + date + "/" + listen)).putExtra("kind", kind).putExtra("date", date).putExtra("listen", listen)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        return PendingIntent.getActivity(c, 101, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static PendingIntent move(Context c, Class<?> kind, int id, String key, Object to, String... more) {
        Intent i = new Intent(c, kind).setAction("move").setData(Uri.parse("milop-widget:" + id + "/" + key + "/" + to + "/" + String.join("/", more))).putExtra("widget", id);
        if (to instanceof Boolean) i.putExtra(key, (Boolean) to);
        else i.putExtra(key, (String) to);
        for (int k = 0; k + 1 < more.length; k += 2) i.putExtra(more[k], more[k + 1]);
        return PendingIntent.getBroadcast(c, 102, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static String shift(String month, int by) {
        int n = Integer.parseInt(month.substring(0, 4)) * 12 + Integer.parseInt(month.substring(5, 7)) - 1 + by;
        return String.format(java.util.Locale.ROOT, "%04d-%02d", n / 12, n % 12 + 1);
    }

    // ---- the day ----

    private static final int[] TABS = {R.id.tab1, R.id.tab2, R.id.tab3}, LINES = {R.id.line1, R.id.line2, R.id.line3}, DOTS = {R.id.dot1, R.id.dot2, R.id.dot3};
    private static final String[] SECTIONS = {"agenda", "compra", "bandeja"};

    static RemoteViews day(Context c, int id, float w, float h) throws Exception {
        JSONObject d = data(c, id);
        SharedPreferences s = state(c);
        boolean open = s.getBoolean("open" + id, false) && h >= 330;
        String tab = s.getString("tab" + id, "agenda"), sel = d.getString("sel");
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_day);

        boolean band = h >= (open ? 520 : 250);
        v.setViewVisibility(R.id.band, band ? View.VISIBLE : View.GONE);
        if (band) {
            v.setImageViewBitmap(R.id.band, Band.draw(c, d, w, 86));
            v.setContentDescription(R.id.band, d.optString("title") + " de " + d.optString("sub") + ". " + d.optString("temp") + " " + d.optString("sky"));
            v.setOnClickPendingIntent(R.id.band, view(c, "hoy"));
        }

        v.setViewVisibility(R.id.week, open ? View.GONE : View.VISIBLE);
        v.setViewVisibility(R.id.month, open ? View.VISIBLE : View.GONE);
        if (open) {
            String m = d.getString("month");
            v.setImageViewBitmap(R.id.month_name, Band.title(c, d.getString("monthName"), c.getColor(R.color.ink), 19));
            v.setContentDescription(R.id.month_name, d.getString("monthName"));
            v.setOnClickPendingIntent(R.id.before, move(c, Day.class, id, "month", shift(m, -1), "day", sel));
            v.setOnClickPendingIntent(R.id.after, move(c, Day.class, id, "month", shift(m, 1), "day", sel));
            v.setOnClickPendingIntent(R.id.fold, move(c, Day.class, id, "open", false, "month", "", "day", ""));
            v.removeAllViews(R.id.weeks);
            JSONArray cells = d.getJSONArray("cells");
            for (int i = 0; i < cells.length(); i += 7) {
                RemoteViews row = new RemoteViews(c.getPackageName(), R.layout.w_row);
                for (int k = i; k < i + 7; k++) row.addView(R.id.row, cell(c, id, cells.getJSONObject(k), false, m));
                v.addView(R.id.weeks, row);
            }
        } else {
            v.removeAllViews(R.id.days);
            JSONArray week = d.getJSONArray("week");
            for (int i = 0; i < week.length(); i++) v.addView(R.id.days, cell(c, id, week.getJSONObject(i), true, ""));
            v.setOnClickPendingIntent(R.id.unfold, move(c, Day.class, id, "open", true));
            v.setViewVisibility(R.id.unfold, h >= 330 ? View.VISIBLE : View.GONE);
        }

        int buy = Core.list(d, "buy").length(), unread = d.optInt("unread");
        String[] names = {"Agenda", buy > 0 ? "Compra " + buy : "Compra", unread > 0 ? "Mensajes " + unread : "Mensajes"};
        for (int i = 0; i < 3; i++) {
            boolean on = SECTIONS[i].equals(tab);
            v.setTextViewText(TABS[i], names[i]);
            v.setTextColor(TABS[i], c.getColor(on ? R.color.ink : R.color.soft));
            v.setInt(LINES[i], "setBackgroundResource", on ? R.drawable.tab_on : R.drawable.none);
            v.setOnClickPendingIntent(TABS[i], move(c, Day.class, id, "tab", SECTIONS[i]));
        }

        Intent rows = new Intent(c, Rows.class).setData(Uri.parse("milop-rows:" + id)).putExtra("widget", id);
        v.setRemoteAdapter(R.id.list, rows);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0); // each row says what it is
        v.setPendingIntentTemplate(R.id.list, PendingIntent.getActivity(c, 103, new Intent(c, Tap.class), flags));

        String kind = tab.equals("compra") ? "buy" : tab.equals("bandeja") ? "ask" : "task";
        v.setOnClickPendingIntent(R.id.ask, quick(c, "ask", "", false));
        v.setOnClickPendingIntent(R.id.mic, quick(c, "ask", "", true));
        v.setOnClickPendingIntent(R.id.add, quick(c, kind.equals("ask") ? "task" : kind, sel.equals(d.getString("today")) ? "" : sel, false));
        return v;
    }

    /** A day of the strip or of the small month. */
    private static RemoteViews cell(Context c, int id, JSONObject x, boolean week, String month) throws JSONException {
        RemoteViews v = new RemoteViews(c.getPackageName(), week ? R.layout.w_day : R.layout.w_cell);
        boolean today = x.optBoolean("today"), sel = x.optBoolean("sel");
        if (week) v.setTextViewText(R.id.letter, x.getString("wd"));
        v.setTextViewText(R.id.number, x.optString("n"));
        v.setInt(R.id.number, "setBackgroundResource", sel ? R.drawable.day_sel : today ? R.drawable.day_today : R.drawable.none);
        v.setTextColor(R.id.number, sel ? 0xff10243e : c.getColor(!week && x.optBoolean("out") ? R.color.faint : R.color.ink));
        JSONArray items = x.getJSONArray("items");
        for (int i = 0; i < 3; i++) {
            v.setViewVisibility(DOTS[i], i < items.length() ? View.VISIBLE : View.GONE);
            if (i < items.length()) v.setInt(DOTS[i], "setColorFilter", tone(c, items.getJSONObject(i).optString("c")));
        }
        v.setContentDescription(R.id.cell, x.getString("date") + (items.length() == 0 ? ", nada" : ", " + items.length() + " cosas"));
        v.setOnClickPendingIntent(R.id.cell, move(c, Day.class, id, "day", x.getString("date"), "tab", "agenda", "month", month));
        return v;
    }

    /** The colour of an appointment, that can be seen on paper by day and by night. */
    static int tone(Context c, String s) {
        if (s.equals("task")) return c.getColor(R.color.soft);
        int x = color(s, c.getColor(R.color.sea));
        return App.night(c) ? mix(x, 0xffcfe6ff, .38f) : mix(x, 0xff10243e, .08f);
    }

    // ---- the month ----

    static RemoteViews month(Context c, int id, float w, float h) throws Exception {
        JSONObject d = data(c, id);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_month);
        String m = d.getString("month"), today = d.getString("today");
        v.setImageViewBitmap(R.id.month_name, Band.title(c, d.getString("monthName"), c.getColor(R.color.ink), 23));
        v.setContentDescription(R.id.month_name, d.getString("monthName"));
        v.setOnClickPendingIntent(R.id.month_name, move(c, Month.class, id, "month", ""));
        v.setOnClickPendingIntent(R.id.before, move(c, Month.class, id, "month", shift(m, -1)));
        v.setOnClickPendingIntent(R.id.after, move(c, Month.class, id, "month", shift(m, 1)));
        v.setOnClickPendingIntent(R.id.add, quick(c, "event", "", false));
        v.setOnClickPendingIntent(R.id.mic, quick(c, "ask", "", true));
        JSONArray cells = d.getJSONArray("cells");
        int weeks = cells.length() / 7;
        float each = (h - 82) / weeks;
        int fit = Math.max(0, Math.min(4, (int) ((each - 23) / 15))); // how many lines of text a day has room for
        v.removeAllViews(R.id.weeks);
        for (int i = 0; i < weeks; i++) {
            RemoteViews row = new RemoteViews(c.getPackageName(), R.layout.w_row_tall);
            for (int k = i * 7; k < i * 7 + 7; k++) {
                JSONObject x = cells.getJSONObject(k);
                boolean out = x.optBoolean("out"), now = x.optBoolean("today");
                RemoteViews b = new RemoteViews(c.getPackageName(), R.layout.w_box);
                b.setTextViewText(R.id.number, x.optString("n"));
                b.setInt(R.id.number, "setBackgroundResource", now ? R.drawable.day_sel : R.drawable.none);
                b.setTextColor(R.id.number, now ? 0xff10243e : c.getColor(out ? R.color.faint : k % 7 > 4 ? R.color.soft : R.color.ink));
                JSONArray items = x.getJSONArray("items");
                int n = items.length(), show = n > fit ? Math.max(0, fit - 1) : n;
                for (int j = 0; j < show; j++) {
                    JSONObject e = items.getJSONObject(j);
                    RemoteViews chip = new RemoteViews(c.getPackageName(), R.layout.w_chip);
                    chip.setTextViewText(R.id.text, e.optString("t"));
                    int paper = c.getColor(R.color.paper), tone = tone(c, e.optString("c"));
                    int back = mix(paper, tone, out ? .1f : .24f);
                    if (Build.VERSION.SDK_INT >= 31) chip.setColorStateList(R.id.text, "setBackgroundTintList", ColorStateList.valueOf(back));
                    else chip.setInt(R.id.text, "setBackgroundColor", back);
                    chip.setTextColor(R.id.text, c.getColor(out ? R.color.soft : R.color.ink));
                    b.addView(R.id.chips, chip);
                }
                if (n > show && fit > 0) {
                    RemoteViews more = new RemoteViews(c.getPackageName(), R.layout.w_more);
                    more.setTextViewText(R.id.text, show == 0 ? n + (n == 1 ? " cosa" : " cosas") : "+" + (n - show));
                    b.addView(R.id.chips, more);
                }
                b.setContentDescription(R.id.cell, x.getString("date") + (n == 0 ? ", nada" : ", " + n + " cosas"));
                b.setOnClickPendingIntent(R.id.cell, PendingIntent.getActivity(c, 100, Main.at(c, "agenda/" + x.getString("date")), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
                row.addView(R.id.row, b);
            }
            v.addView(R.id.weeks, row);
        }
        v.setViewVisibility(R.id.today, m.equals(today.substring(0, 7)) ? View.GONE : View.VISIBLE);
        v.setOnClickPendingIntent(R.id.today, move(c, Month.class, id, "month", ""));
        return v;
    }

    // ---- the bar ----

    static RemoteViews bar(Context c, int id, float w) throws Exception {
        JSONObject d = data(c, id);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_bar);
        String next = d.optString("next");
        int due = d.optInt("due"), unread = d.optInt("unread");
        StringBuilder s = new StringBuilder();
        if (due > 0) s.append(due).append(due == 1 ? " tarea" : " tareas");
        if (unread > 0) s.append(s.length() > 0 ? " y " : "").append(unread).append(unread == 1 ? " mensaje" : " mensajes");
        v.setTextViewText(R.id.text, next.isEmpty() ? "Pídeme algo" : next);
        v.setTextViewText(R.id.sub, s);
        v.setViewVisibility(R.id.sub, s.length() > 0 ? View.VISIBLE : View.GONE);
        v.setOnClickPendingIntent(R.id.icon, view(c, "hoy"));
        v.setOnClickPendingIntent(R.id.ask, next.isEmpty() ? quick(c, "ask", "", false) : view(c, "hoy"));
        v.setOnClickPendingIntent(R.id.mic, quick(c, "ask", "", true));
        v.setOnClickPendingIntent(R.id.add, quick(c, "task", "", false));
        v.setViewVisibility(R.id.add, w < 230 ? View.GONE : View.VISIBLE);
        return v;
    }
}
