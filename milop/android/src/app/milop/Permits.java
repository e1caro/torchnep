package app.milop;

import android.Manifest;
import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.util.Log;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

/** What Milop needs from the phone, one by one, with what each is for. */
public final class Permits extends Activity {
    private LinearLayout page;
    private Look look;

    private int dp(float v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        look = Look.of(this);
        page = new LinearLayout(this);
        page.setOrientation(LinearLayout.VERTICAL);
        page.setPadding(dp(14), dp(28), dp(14), dp(40));
        ScrollView s = new ScrollView(this);
        s.setBackgroundColor(look.page);
        s.addView(page);
        setContentView(s);
        Main.bars(getWindow(), look);
    }

    @Override
    protected void onResume() {
        super.onResume();
        Main.onScreen = this;
        draw();
        Phone.watchCalendar(this);
    }

    @Override
    protected void onStop() {
        super.onStop();
        if (Main.onScreen == this) Main.onScreen = null;
    }

    private TextView text(String s, float size, int color) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(size);
        t.setTextColor(color);
        t.setLineSpacing(0, 1.15f);
        return t;
    }

    private void draw() {
        page.removeAllViews();
        TextView h = text("Permisos", 34, look.ink);
        h.setTypeface(look.heads);
        h.setPadding(dp(8), 0, 0, 0);
        page.addView(h);
        TextView all = text("Milop solo usa cada uno para lo que dice. Lo que lee se queda cifrado en tus dispositivos.", 16, look.soft);
        all.setPadding(dp(8), dp(6), dp(8), dp(14));
        page.addView(all);
        boolean mine = Listener.allowed(this);
        item("Leer y contestar mensajes", "WhatsApp, Telegram, SMS y otros: los lee de sus notificaciones y contesta con el botón «Responder» que traen."
                + (!mine && Build.VERSION.SDK_INT >= 33 ? "\n\nSi Android dice «Ajuste restringido», pulsa «Abrir ficha», toca los tres puntos de arriba, «Permitir ajustes restringidos», y vuelve a intentarlo." : ""), mine, () -> {
            Intent i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
            if (Build.VERSION.SDK_INT >= 30)
                i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS).putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, new ComponentName(this, Listener.class).flattenToString());
            go(i, new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS));
        }, !mine && Build.VERSION.SDK_INT >= 33);
        if (Build.VERSION.SDK_INT >= 33) ask("Avisarte", "Recordatorios de tareas, citas, correo y temporizadores.", "android.permission.POST_NOTIFICATIONS");
        ask("Ver el calendario del móvil", "Tus citas de Google, Samsung u otros aparecen en los widgets y en los ordenadores.", Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR);
        ask("Oírte", "Para hablarle. Milop solo escucha cuando tocas la gota, y hasta que terminas de hablar.", Manifest.permission.RECORD_AUDIO);
        ask("Ver los contactos", "Para llamar a alguien por su nombre, o escribirle si no te ha escrito antes.", Manifest.permission.READ_CONTACTS);
        ask("Llamar", "Cuando dices «llama a…». Sin él, deja el número marcado y pulsas tú.", Manifest.permission.CALL_PHONE);
        ask("Saber dónde estás", "Para buscar lo que hay cerca. Solo lo mira cuando preguntas, y lo que sale del móvil es la zona, sin nada que diga quién eres.", Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION);
        if (Build.VERSION.SDK_INT >= 34)
            item("Alarmas con la pantalla bloqueada", "Para que una alarma encienda la pantalla y puedas pararla sin desbloquear.", getSystemService(android.app.NotificationManager.class).canUseFullScreenIntent(),
                    () -> go(new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:" + getPackageName())), card()), false);
        boolean free = getSystemService(PowerManager.class).isIgnoringBatteryOptimizations(getPackageName());
        item("Seguir en marcha", "Sin ahorro de batería para Milop, los ordenadores lo encuentran con la pantalla apagada y los mensajes llegan al momento.", free,
                () -> go(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName())), new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)), false);
        if (Build.MANUFACTURER.matches("(?i)xiaomi|redmi|poco")) { // it closes what is not in sight, whatever Android says
            item("Inicio automático", "Xiaomi cierra las apps que no están a la vista. Con esto Milop vuelve solo al reiniciar, y los avisos, los mensajes y los widgets siguen al día.", xiaomi(10008),
                    () -> go(new Intent("miui.intent.action.OP_AUTO_START").addCategory(Intent.CATEGORY_DEFAULT), card()), false);
            item("Abrirse desde fuera", "En «Otros permisos» de Xiaomi: «Mostrar ventanas emergentes mientras se ejecuta en segundo plano» y «Mostrar en la pantalla de bloqueo». Hace falta para llamar o abrir algo cuando se lo pides desde el ordenador, y para las alarmas.", xiaomi(10021) && xiaomi(10020),
                    () -> go(new Intent("miui.intent.action.APP_PERM_EDITOR").addCategory(Intent.CATEGORY_DEFAULT).putExtra("extra_pkgname", getPackageName()), card()), false);
        }
        String who = Settings.Secure.getString(getContentResolver(), "assistant");
        item("Ser el asistente del móvil", "Al mantener pulsado el botón de inicio o deslizar desde una esquina se abre Milop. Es opcional: si lo usas para otro, déjalo.", who != null && who.startsWith(getPackageName() + "/"),
                () -> go(new Intent(Settings.ACTION_VOICE_INPUT_SETTINGS), new Intent(Settings.ACTION_SETTINGS)), false);
        page.addView(button("Listo", true, v -> finish()));
    }

    /** Whether one of the permissions that only Xiaomi has is given. It has no public way to ask. */
    private boolean xiaomi(int op) {
        try {
            Object r = android.app.AppOpsManager.class.getMethod("checkOpNoThrow", int.class, int.class, String.class)
                    .invoke(getSystemService(android.app.AppOpsManager.class), op, android.os.Process.myUid(), getPackageName());
            return r instanceof Integer && (Integer) r == android.app.AppOpsManager.MODE_ALLOWED;
        } catch (ReflectiveOperationException | RuntimeException e) {
            Log.i(Core.TAG, "xiaomi " + op + ": not known");
            return false;
        }
    }

    private void ask(String title, String why, String... names) {
        boolean has = true;
        for (String n : names) has &= App.has(this, n);
        item(title, why, has, () -> {
            boolean before = getPreferences(MODE_PRIVATE).getBoolean(names[0], false);
            // Android asks twice at most: from then on it can only be given in the settings.
            if (before && !shouldShowRequestPermissionRationale(names[0])) go(card(), null);
            else requestPermissions(names, 1);
            getPreferences(MODE_PRIVATE).edit().putBoolean(names[0], true).apply();
        }, false);
    }

    private Intent card() {
        return new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()));
    }

    private void go(Intent i, Intent or) {
        try {
            startActivity(i);
        } catch (RuntimeException e) {
            Log.i(Core.TAG, "no such settings here: " + i.getAction());
            if (or != null) go(or, null);
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] given) {
        draw();
        Phone.watchCalendar(this);
    }

    private void item(String title, String why, boolean has, Runnable give, boolean card) {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(18), dp(16), dp(18), dp(16));
        box.setBackgroundResource(look.shape(this, "card"));
        TextView t = text(title, 18, look.ink);
        t.setTypeface(android.graphics.Typeface.create("sans-serif-medium", 0));
        box.addView(t);
        box.addView(text(why, 15, look.soft));
        LinearLayout row = new LinearLayout(this);
        row.setPadding(0, dp(10), 0, 0);
        if (has) {
            TextView ok = text("Permitido", 15, look.ok);
            ok.setTypeface(android.graphics.Typeface.create("sans-serif-medium", 0));
            row.addView(ok);
        } else {
            row.addView(button("Permitir", true, v -> give.run()));
            if (card) row.addView(button("Abrir ficha", false, v -> go(card(), null)));
        }
        box.addView(row);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2);
        p.bottomMargin = dp(look.name.equals("tinta") ? 0 : 10);
        page.addView(box, p);
        if (!look.name.equals("tinta")) return; // its cards have no edge: a line between them
        View line = new View(this);
        line.setBackgroundColor(look.line);
        page.addView(line, new LinearLayout.LayoutParams(-1, Math.max(1, dp(1))));
    }

    private Button button(String text, boolean main, View.OnClickListener on) {
        Button b = new Button(this, null, 0, android.R.style.Widget_Material_Button_Borderless);
        b.setText(text);
        b.setAllCaps(false);
        b.setTextSize(16);
        b.setMinHeight(dp(46));
        b.setMinimumHeight(dp(46));
        b.setPadding(dp(20), 0, dp(20), 0);
        b.setTextColor(main ? look.mainInk : look.ink);
        b.setBackgroundResource(look.shape(this, main ? "main" : "fill"));
        b.setOnClickListener(on);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-2, -2);
        p.rightMargin = dp(10);
        p.topMargin = text.equals("Listo") ? dp(16) : 0;
        b.setLayoutParams(p);
        return b;
    }
}
