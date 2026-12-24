package app.milop;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Typeface;
import android.os.Build;

/** The look chosen in the interface, for what the phone draws by itself. looks.py has the colours and the shapes. */
final class Look {
    private static Look last;

    final String name;
    final boolean light;
    final int ink, soft, faint, line, main, mainInk, accent, gold, goldInk, late, ok, page, solid, fill;
    final Typeface heads;

    private Look(Context c, String name) {
        this.name = name;
        light = name.equals("nube") || name.equals("tinta");
        int[] x = c.getResources().getIntArray(id(c, "array", "look"));
        ink = x[0];
        soft = x[1];
        faint = x[2];
        line = x[3];
        main = x[4];
        mainInk = x[5];
        accent = x[6];
        gold = x[7];
        goldInk = x[8];
        late = x[9];
        ok = x[10];
        page = x[11];
        solid = x[12];
        fill = x[13];
        Typeface t;
        try {
            t = Typeface.createFromAsset(c.getAssets(), "fonts/" + name + ".ttf");
        } catch (RuntimeException e) {
            t = Typeface.DEFAULT_BOLD;
        }
        heads = t;
    }

    private static SharedPreferences kept(Context c) {
        return c.getSharedPreferences("look", Context.MODE_PRIVATE);
    }

    static synchronized Look of(Context c) {
        return of(c, kept(c).getString("name", "laguna"));
    }

    /** The look of that name, or the first one if there is none such. It is kept for the next time. */
    static synchronized Look of(Context c, String name) {
        if (last != null && last.name.equals(name)) return last;
        if (!name.matches("[a-z]+") || c.getResources().getIdentifier("look_" + name, "array", c.getPackageName()) == 0) name = "laguna";
        if (last == null || !last.name.equals(name)) last = new Look(c, name);
        if (!kept(c).getString("name", "").equals(name)) kept(c).edit().putString("name", name).apply();
        return last;
    }

    private int id(Context c, String type, String what) {
        return c.getResources().getIdentifier(what + "_" + name, type, c.getPackageName());
    }

    /** One of the shapes of looks.py, or of the pictures of pictures.js. */
    int shape(Context c, String what) {
        return id(c, "drawable", what);
    }

    /** What is behind everything in a widget: its water, or a gradient where Android does not round the corners of a picture. */
    void behind(Context c, android.widget.RemoteViews v) {
        v.setInt(android.R.id.background, "setBackgroundResource", shape(c, "root"));
        boolean round = Build.VERSION.SDK_INT >= 31;
        v.setViewVisibility(R.id.scene, round ? android.view.View.VISIBLE : android.view.View.GONE);
        if (round) v.setImageViewResource(R.id.scene, shape(c, "scene"));
    }

    static int mix(int a, int b, float t) {
        int out = 0xff;
        for (int s = 16; s >= 0; s -= 8) out = out << 8 | Math.round((a >> s & 255) * (1 - t) + (b >> s & 255) * t);
        return out;
    }

    /** The colour of an appointment, so that it can be seen on this look. */
    int tone(String s) {
        if (s.equals("task")) return soft;
        int x = accent;
        try {
            if (!s.isEmpty()) x = android.graphics.Color.parseColor(s);
        } catch (IllegalArgumentException e) {
            // not a colour: the one of the look
        }
        float[] hsv = new float[3];
        android.graphics.Color.colorToHSV(x, hsv);
        hsv[1] = light ? Math.max(hsv[1], Math.min(.5f, hsv[1] * 2)) : Math.min(hsv[1], .58f);
        hsv[2] = light ? Math.max(.52f, Math.min(hsv[2], .78f)) : Math.max(hsv[2], .93f);
        return android.graphics.Color.HSVToColor(hsv);
    }
}
