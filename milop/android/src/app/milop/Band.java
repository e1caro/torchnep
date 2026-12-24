package app.milop;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.Shader;
import android.graphics.Typeface;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;

/** The sky of the day, as in the app: left to right are the hours, and the lighthouse stands at this one. */
final class Band {
    private static Typeface heads;

    private Band() {}

    static Typeface heads(Context c) {
        if (heads == null) {
            try {
                heads = Typeface.createFromAsset(c.getAssets(), "titulos.ttf");
            } catch (RuntimeException e) {
                heads = Typeface.DEFAULT_BOLD;
            }
        }
        return heads;
    }

    /** When the sun rises and sets without a forecast at hand: near enough for the Iberian peninsula. */
    private static int[] sun(JSONObject d) {
        if (d.optInt("up") > 0 && d.optInt("down") > 0) return new int[]{d.optInt("up"), d.optInt("down")};
        int n = Calendar.getInstance().get(Calendar.DAY_OF_YEAR);
        double half = 60 * (6.05 - 1.4 * Math.cos(2 * Math.PI * (n + 10) / 365)), noon = (n > 86 && n < 300 ? 14.3 : 13.3) * 60;
        return new int[]{(int) (noon - half), (int) (noon + half)};
    }

    static Bitmap draw(Context c, JSONObject d, float wdp, float hdp) {
        float k = Math.min(c.getResources().getDisplayMetrics().density, 1080 / Math.max(1, wdp));
        int w = Math.max(1, Math.round(wdp * k)), h = Math.max(1, Math.round(hdp * k));
        Bitmap bm = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas g = new Canvas(bm);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        int now = d.optInt("now"), up = sun(d)[0], down = sun(d)[1];
        JSONArray marks = Core.list(d, "marks");
        int from = Math.min(7 * 60, now - 40);
        for (int i = 0; i < marks.length(); i++) from = Math.min(from, marks.optJSONObject(i).optInt("at") - 30);
        from = Math.max(0, from);
        float span = 1440 - from;

        int[][] stops = {{0, 0xff0e2038}, {up - 80, 0xff14304f}, {up - 25, 0xff6f6a8c}, {up + 5, 0xfff0a36b}, {up + 55, 0xff8cc3dd}, {(up + down) / 2, 0xff4f9fc9}, {down - 80, 0xff7db4cf},
                {down - 20, 0xfff2a765}, {down + 12, 0xffb5596a}, {down + 55, 0xff2b3a62}, {1440, 0xff0e2038}};
        int[] colors = new int[stops.length];
        float[] at = new float[stops.length];
        for (int i = 0; i < stops.length; i++) {
            colors[i] = stops[i][1];
            at[i] = (stops[i][0] - from) / span;
        }
        // The part before the first hour shown is outside of the picture: the gradient starts there all the same.
        p.setShader(new LinearGradient(at[0] * w, 0, w, 0, colors, rescale(at), Shader.TileMode.CLAMP));
        g.drawRect(0, 0, w, h, p);
        p.setShader(null);

        float x = Math.max(26 * k, Math.min((now - from) / span * w, w - 26 * k)), sea = h - 17 * k;
        // Stars where it is night
        p.setColor(0xffffffff);
        java.util.Random r = new java.util.Random(7);
        for (int i = 0; i < 46; i++) {
            float sx = r.nextFloat() * w, sy = r.nextFloat() * sea * .7f, size = (.5f + r.nextFloat() * .7f) * k;
            float t = from + sx / w * span;
            if (t > up - 50 && t < down + 45) continue;
            p.setAlpha(90 + r.nextInt(120));
            g.drawCircle(sx, sy, size, p);
        }
        // The beam looks at what is left of the day
        float lamp = sea - 47 * k;
        Path beam = new Path();
        beam.moveTo(x, lamp);
        beam.lineTo(x + 210 * k, lamp - 26 * k);
        beam.lineTo(x + 210 * k, lamp + 30 * k);
        beam.close();
        p.setShader(new LinearGradient(x, 0, x + 210 * k, 0, 0x99ffd978, 0x00ffd978, Shader.TileMode.CLAMP));
        g.drawPath(beam, p);
        p.setShader(new RadialGradient(x, lamp, 24 * k, 0xaaffd978, 0x00ffd978, Shader.TileMode.CLAMP));
        g.drawCircle(x, lamp, 24 * k, p);
        p.setShader(null);

        // Words on the side the lighthouse leaves free
        boolean right = x < w * .42f;
        p.setShader(right ? new LinearGradient(w, 0, w * .3f, 0, 0x9910243e, 0x0010243e, Shader.TileMode.CLAMP) : new LinearGradient(0, 0, w * .7f, 0, 0x9910243e, 0x0010243e, Shader.TileMode.CLAMP));
        g.drawRect(0, 0, w, h, p);
        p.setShader(null);

        // The sea, and the lights of what the day has on it
        p.setColor(0xff163f57);
        g.drawRect(0, sea, w, h, p);
        p.setColor(0x33ffffff);
        g.drawRect(0, sea, w, sea + k, p);
        house(g, p, x, sea + 2 * k, k);
        for (int i = 0; i < marks.length(); i++) {
            JSONObject m = marks.optJSONObject(i);
            float mx = Math.max(9 * k, Math.min((m.optInt("at") - from) / span * w, w - 9 * k)), my = sea + 8.5f * k;
            boolean gone = m.optInt("at") < now, task = "task".equals(m.optString("c"));
            int color = task ? 0xffffffff : Widgets.color(m.optString("c"), 0xffffb627);
            p.setColor(gone ? 0x66ffffff : 0xffffffff);
            g.drawCircle(mx, my, 5 * k, p);
            if (!gone) {
                p.setColor(task ? 0xff163f57 : color);
                g.drawCircle(mx, my, 3.4f * k, p);
            }
        }

        p.setTypeface(heads(c));
        p.setColor(0xffffffff);
        p.setTextAlign(right ? Paint.Align.RIGHT : Paint.Align.LEFT);
        float tx = right ? w - 18 * k : 18 * k;
        p.setTextSize(33 * k);
        p.setShadowLayer(8 * k, 0, 1 * k, 0x5510243e);
        g.drawText(d.optString("title"), tx, 41 * k, p);
        p.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        p.setTextSize(13.5f * k);
        StringBuilder sub = new StringBuilder("de ").append(d.optString("sub"));
        if (!d.optString("temp").isEmpty()) sub.append(", ").append(d.optString("temp")).append(" y ").append(d.optString("sky"));
        g.drawText(sub.toString(), tx, 60 * k, p);
        return bm;
    }

    /** LinearGradient wants places from 0 to 1; `at` begins before the picture. */
    private static float[] rescale(float[] at) {
        float a = at[0], b = at[at.length - 1];
        float[] out = new float[at.length];
        for (int i = 0; i < at.length; i++) out[i] = Math.max(i == 0 ? 0 : out[i - 1], (at[i] - a) / (b - a));
        return out;
    }

    /** The lighthouse, with its foot at x, y. */
    static void house(Canvas g, Paint p, float x, float y, float k) {
        shape(g, p, 0xff2b4a5e, x - 13 * k, y, x - 7 * k, y - 8 * k, x + 7 * k, y - 8 * k, x + 13 * k, y);
        shape(g, p, 0xfff4f8fb, x - 6.5f * k, y - 7 * k, x - 4.2f * k, y - 41 * k, x + 4.2f * k, y - 41 * k, x + 6.500f * k, y - 7 * k);
        shape(g, p, 0xffd8482f, x - 5 * k, y - 28 * k, x - 4.6f * k, y - 35 * k, x + 4.6f * k, y - 35 * k, x + 5 * k, y - 28 * k);
        shape(g, p, 0xffd8482f, x - 6 * k, y - 14 * k, x - 5.500f * k, y - 21 * k, x + 5.500f * k, y - 21 * k, x + 6 * k, y - 14 * k);
        shape(g, p, 0xfff4f8fb, x - 6.500f * k, y - 41 * k, x - 6.500f * k, y - 43.5f * k, x + 6.500f * k, y - 43.5f * k, x + 6.500f * k, y - 41 * k);
        shape(g, p, 0xffffc64d, x - 3.800f * k, y - 43.5f * k, x - 3.800f * k, y - 51 * k, x + 3.800f * k, y - 51 * k, x + 3.800f * k, y - 43.5f * k);
        shape(g, p, 0xffd8482f, x - 6 * k, y - 51 * k, x, y - 57 * k, x + 6 * k, y - 51 * k);
    }

    private static void shape(Canvas g, Paint p, int color, float... xy) {
        Path s = new Path();
        s.moveTo(xy[0], xy[1]);
        for (int i = 2; i < xy.length; i += 2) s.lineTo(xy[i], xy[i + 1]);
        s.close();
        p.setColor(color);
        g.drawPath(s, p);
    }

    /** A title in the letters of Milop, for where a widget cannot use them. */
    static Bitmap title(Context c, String text, int color, float sp) {
        float k = c.getResources().getDisplayMetrics().density;
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setTypeface(heads(c));
        p.setTextSize(sp * k);
        p.setColor(color);
        Paint.FontMetrics m = p.getFontMetrics();
        Bitmap b = Bitmap.createBitmap(Math.max(1, (int) Math.ceil(p.measureText(text))), (int) Math.ceil(m.descent - m.ascent), Bitmap.Config.ARGB_8888);
        new Canvas(b).drawText(text, 0, -m.ascent, p);
        return b;
    }

    /** A round picture with the first letter of whoever wrote. */
    static Bitmap face(Context c, String name) {
        float k = c.getResources().getDisplayMetrics().density;
        int s = Math.round(34 * k);
        Bitmap b = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888);
        Canvas g = new Canvas(b);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        int[] tones = {0xff1d5c7a, 0xff256b4f, 0xff8a4b2f, 0xff5b4b8a, 0xff8a2f55, 0xff4d6078, 0xff7a6420};
        p.setColor(tones[(name.hashCode() & 0x7fffffff) % tones.length]);
        g.drawCircle(s / 2f, s / 2f, s / 2f, p);
        p.setColor(0xffffffff);
        p.setTextAlign(Paint.Align.CENTER);
        p.setTypeface(heads(c));
        p.setTextSize(17 * k);
        int first = name.isEmpty() ? '?' : name.codePointAt(0);
        g.drawText(new String(Character.toChars(first)).toUpperCase(java.util.Locale.ROOT), s / 2f, s / 2f + 6 * k, p);
        return b;
    }
}
