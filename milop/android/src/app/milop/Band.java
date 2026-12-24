package app.milop;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;

import org.json.JSONArray;
import org.json.JSONObject;

/** The pictures a widget is made of: the current of the day, titles in the letters of the look, and faces. */
final class Band {
    static final int HIGH = 104;

    private Band() {}

    /** The day with its hours as a current of water: what has passed runs thin, what comes shines, and the drop is now. */
    static Bitmap draw(Context c, JSONObject d, Look look, float wdp) {
        float k = Math.min(c.getResources().getDisplayMetrics().density, 1080 / Math.max(1, wdp));
        int w = Math.max(1, Math.round(wdp * k)), h = Math.round(HIGH * k);
        Bitmap bm = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas g = new Canvas(bm);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);

        float left = 20 * k, room = w - 98 * k; // the rest is for the drop one talks to
        p.setTypeface(look.heads);
        p.setColor(look.ink);
        fit(p, d.optString("title"), 31 * k, room);
        g.drawText(d.optString("title"), left, 40 * k, p);
        p.setTypeface(Typeface.create("sans-serif", Typeface.NORMAL));
        p.setColor(look.soft);
        String sub = "de " + d.optString("sub");
        if (!d.optString("temp").isEmpty()) sub += ", " + d.optString("temp") + " y " + d.optString("sky");
        fit(p, sub, 14 * k, room);
        g.drawText(sub, left, 60 * k, p);

        int now = d.optInt("now");
        JSONArray marks = Core.list(d, "marks");
        int from = Math.min(7 * 60, now - 40);
        for (int i = 0; i < marks.length(); i++) from = Math.min(from, marks.optJSONObject(i).optInt("at") - 30);
        from = Math.max(0, from);
        float a = 18 * k, b = w - 18 * k, span = 1440 - from, x = Math.max(a + 9 * k, Math.min(a + (now - from) / span * (b - a), b - 9 * k));
        Path gone = new Path(), next = new Path();
        gone.moveTo(a, wave(a, k));
        next.moveTo(x, wave(x, k));
        for (float s = a; s < x; s += 3 * k) gone.lineTo(s, wave(s, k));
        for (float s = x; s <= b; s += 3 * k) next.lineTo(s, wave(s, k));
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setStrokeJoin(Paint.Join.ROUND);
        p.setStrokeWidth(2 * k);
        p.setColor(look.ink & 0xffffff | 0x4d000000);
        g.drawPath(gone, p);
        p.setStrokeWidth(3.4f * k);
        p.setColor(0xffffffff);
        p.setShader(new LinearGradient(x, 0, b, 0, look.accent, look.accent & 0xffffff | 0x66000000, Shader.TileMode.CLAMP));
        g.drawPath(next, p);
        p.setShader(null);
        p.setStyle(Paint.Style.FILL);

        // The hours, where there is nothing nearer to say
        p.setTextSize(11 * k);
        p.setTextAlign(Paint.Align.CENTER);
        for (int at = 8 * 60; at < 1440; at += 240) {
            float hx = a + (at - from) / span * (b - a);
            if (at < from || hx > b - 6 * k) continue;
            p.setColor(at < now ? look.faint : look.soft);
            g.drawText(String.valueOf(at / 60), hx, h - 5 * k, p);
        }
        for (int i = 0; i < marks.length(); i++) {
            JSONObject m = marks.optJSONObject(i);
            float mx = Math.max(a, Math.min(a + (m.optInt("at") - from) / span * (b - a), b)), my = wave(mx, k);
            boolean past = m.optInt("at") < now;
            p.setColor(past ? look.faint : look.page);
            g.drawCircle(mx, my, (past ? 3.4f : 6.6f) * k, p);
            if (past) continue;
            p.setColor(look.tone(m.optString("c")));
            g.drawCircle(mx, my, 4.9f * k, p);
        }
        Bitmap drop = BitmapFactory.decodeResource(c.getResources(), look.shape(c, "drop"));
        if (drop != null) {
            float y = wave(x, k), r = 12 * k;
            g.drawBitmap(drop, null, new RectF(x - r, y - r, x + r, y + r), p);
        }
        return bm;
    }

    private static float wave(float x, float k) {
        return (79 + 2.6f * (float) Math.sin(x / k / 15) + 1.2f * (float) Math.sin(x / k / 6.3 + 1)) * k;
    }

    private static void fit(Paint p, String s, float size, float room) {
        p.setTextSize(size);
        float wide = p.measureText(s);
        if (wide > room) p.setTextSize(size * room / wide);
    }

    /** A title in the letters of the look, for where a widget cannot use them. */
    static Bitmap title(Context c, Look look, String text, float sp, float room) {
        float k = c.getResources().getDisplayMetrics().density;
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setTypeface(look.heads);
        fit(p, text, sp * k, room * k);
        p.setColor(look.ink);
        Paint.FontMetrics m = p.getFontMetrics();
        Bitmap b = Bitmap.createBitmap(Math.max(1, (int) Math.ceil(p.measureText(text))), (int) Math.ceil(m.descent - m.ascent), Bitmap.Config.ARGB_8888);
        new Canvas(b).drawText(text, 0, -m.ascent, p);
        return b;
    }

    /** A picture with the first letter of whoever wrote: round, or with the corners of the look. */
    static Bitmap face(Context c, Look look, String name) {
        float k = c.getResources().getDisplayMetrics().density;
        int s = Math.round(36 * k);
        Bitmap b = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888);
        Canvas g = new Canvas(b);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        boolean plain = look.name.equals("mercurio") || look.name.equals("tinta");
        int[] tones = {0xff1fa39a, 0xff3f8fe0, 0xffe07a4b, 0xff8a6be8, 0xffd9558f, 0xff4fa75c, 0xffc79a2e};
        p.setColor(plain ? look.main : Look.mix(tones[(name.hashCode() & 0x7fffffff) % tones.length], look.light ? 0xff14284a : 0xff10142a, .12f));
        float r = look.name.equals("mercurio") ? 6 * k : look.name.equals("tinta") ? 3 * k : look.name.equals("aurora") ? 11 * k : s / 2f;
        g.drawRoundRect(0, 0, s, s, r, r, p);
        p.setColor(plain ? look.mainInk : 0xffffffff);
        p.setTextAlign(Paint.Align.CENTER);
        p.setTypeface(look.heads);
        p.setTextSize(17 * k);
        int first = name.isEmpty() ? '?' : name.codePointAt(0);
        g.drawText(new String(Character.toChars(first)).toUpperCase(java.util.Locale.ROOT), s / 2f, s / 2f + 6 * k, p);
        return b;
    }
}
