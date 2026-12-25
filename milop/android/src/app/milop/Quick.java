package app.milop;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.graphics.drawable.Drawable;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.HorizontalScrollView;
import android.widget.ImageButton;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * A card over whatever is on the screen, to ask for something or write it down without opening Milop: from the widgets,
 * the long press of the home button (when Milop is the phone's assistant) or the text selected in another app.
 */
public final class Quick extends Activity {
    private static final String[][] KINDS = {{"ask", "Preguntar"}, {"task", "Tarea"}, {"event", "Cita"}, {"buy", "Compra"}, {"spend", "Gasto"}};
    private static final String[] HINTS = {"Pídeme algo", "Llamar a Marta mañana a las 10", "Cena el sábado a las 21:00", "Leche, huevos y pan", "12,50 en gasolina"};

    private String kind = "ask", date = "";
    private EditText input;
    private TextView said;
    private LinearLayout chips, answers;
    private ScrollView scroll;
    private Voice voice;
    private boolean spoken, busy;
    private Look look;
    private ImageView drop;

    private int dp(float v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    private Drawable shape(String what) {
        return getDrawable(look.shape(this, what)).mutate();
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        look = Look.of(this);
        voice = new Voice(this, (state, v) -> swell(v));
        Core.ask(this, "warm", null, null);
        getWindow().setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        getWindow().setGravity(Gravity.BOTTOM);

        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(18), dp(16), dp(18), dp(18));
        card.setBackground(shape("sheet"));

        scroll = new ScrollView(this);
        LinearLayout talk = new LinearLayout(this);
        talk.setOrientation(LinearLayout.VERTICAL);
        said = new TextView(this);
        said.setTextSize(17);
        said.setTextColor(look.ink);
        said.setLineSpacing(0, 1.2f);
        said.setPadding(dp(4), 0, dp(4), dp(10));
        said.setTextIsSelectable(true);
        answers = new LinearLayout(this);
        answers.setOrientation(LinearLayout.VERTICAL);
        talk.addView(said);
        talk.addView(answers);
        scroll.addView(talk);
        scroll.setVisibility(View.GONE);
        card.addView(scroll, new LinearLayout.LayoutParams(-1, -2, 1)); // what does not fit is taken from the answer, never from the box to write in

        chips = new LinearLayout(this);
        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        hs.addView(chips);
        card.addView(hs);

        LinearLayout line = new LinearLayout(this);
        line.setGravity(Gravity.CENTER_VERTICAL);
        line.setPadding(0, dp(12), 0, 0);
        // The drop: touched, it listens, and it moves with who speaks.
        drop = new ImageView(this);
        drop.setImageResource(look.shape(this, "drop"));
        drop.setContentDescription("Hablar");
        drop.setOnClickListener(v -> listen());
        LinearLayout.LayoutParams dl = new LinearLayout.LayoutParams(dp(54), dp(54));
        dl.rightMargin = dp(10);
        line.addView(drop, dl);
        input = new EditText(this);
        input.setTextSize(17);
        input.setTextColor(look.ink);
        input.setHintTextColor(look.soft);
        input.setBackground(shape("fill"));
        input.setPadding(dp(16), dp(12), dp(16), dp(12));
        input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES | InputType.TYPE_TEXT_FLAG_AUTO_CORRECT);
        input.setImeOptions(EditorInfo.IME_ACTION_SEND);
        input.setHorizontallyScrolling(false);
        input.setMaxLines(4);
        input.setOnEditorActionListener((v, a, e) -> {
            send();
            return true;
        });
        line.addView(input, new LinearLayout.LayoutParams(0, -2, 1));
        line.addView(round(R.drawable.ic_send, "Enviar", v -> send()));
        card.addView(line);
        setContentView(card);
        take(getIntent(), b == null);
    }

    /** The drop grows and shrinks with the voice. */
    private void swell(float v) {
        drop.animate().scaleX(1 + .28f * v).scaleY(1 + .2f * v).rotation(v * 9).setDuration(90).start();
    }

    private ImageButton round(int icon, String name, View.OnClickListener on) {
        ImageButton x = new ImageButton(this);
        x.setImageResource(icon);
        x.setColorFilter(look.mainInk);
        x.setBackground(shape("main"));
        x.setContentDescription(name);
        x.setOnClickListener(on);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(dp(48), dp(48));
        p.leftMargin = dp(8);
        x.setLayoutParams(p);
        return x;
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        take(i, true);
    }

    private void take(Intent i, boolean fresh) {
        String k = i.getStringExtra("kind");
        kind = k == null ? "ask" : k;
        date = i.getStringExtra("date") == null ? "" : i.getStringExtra("date");
        CharSequence shared = i.getCharSequenceExtra(Intent.ACTION_PROCESS_TEXT.equals(i.getAction()) ? Intent.EXTRA_PROCESS_TEXT : Intent.EXTRA_TEXT);
        if (shared != null) {
            kind = "task";
            input.setText(shared.length() > 1000 ? shared.subSequence(0, 1000) : shared);
        }
        draw();
        boolean assist = Intent.ACTION_ASSIST.equals(i.getAction()) || Intent.ACTION_VOICE_COMMAND.equals(i.getAction());
        if (fresh && (assist || i.getBooleanExtra("listen", false))) {
            listen();
        } else {
            getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE | WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
            input.requestFocus();
        }
    }

    private void draw() {
        chips.removeAllViews();
        for (int n = 0; n < KINDS.length; n++) {
            final String id = KINDS[n][0];
            boolean on = id.equals(kind);
            TextView t = new TextView(this);
            t.setText(KINDS[n][1]);
            t.setTextSize(15);
            t.setGravity(Gravity.CENTER);
            t.setMinHeight(dp(40));
            t.setPadding(dp(15), 0, dp(15), 0);
            t.setTextColor(on ? look.mainInk : look.ink);
            t.setBackground(shape(on ? "main" : "fill"));
            t.setOnClickListener(v -> {
                kind = id;
                draw();
            });
            LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-2, dp(40));
            p.rightMargin = dp(7);
            chips.addView(t, p);
            if (on) input.setHint(HINTS[n]);
        }
    }

    private void listen() {
        if (!Voice.allowed(this)) {
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 1);
            return;
        }
        if (voice.listening()) { // touched again, it stops
            voice.stop();
            swell(0);
            draw();
            return;
        }
        ((InputMethodManager) getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(input.getWindowToken(), 0);
        input.setText("");
        input.setHint("Te escucho…");
        voice.listen(new Voice.Heard() {
            @Override
            public void level(float v) {
                swell(v);
            }

            @Override
            public void part(String text) {
                if (!text.isEmpty()) input.setText(text);
            }

            @Override
            public void done(String text, String error, boolean broken) {
                swell(0);
                draw();
                if (text == null) {
                    tell(error);
                    answers.removeAllViews();
                    if (broken) answers.addView(button("Que me entienda Milop", true, v -> {
                        startActivity(Main.at(Quick.this, "ajustes/voz"));
                        finish();
                    }));
                    return;
                }
                input.setText(text);
                spoken = true;
                send();
            }
        });
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] given) {
        if (given.length > 0 && given[0] == 0) {
            listen();
            return;
        }
        tell("Sin el micrófono no puedo oírte. Escríbemelo aquí.");
        answers.removeAllViews();
        // Said no for good, Android does not ask any more: it is in the settings.
        if (names.length > 0 && !shouldShowRequestPermissionRationale(names[0])) answers.addView(button("Dar permiso", true, v -> {
            startActivity(new Intent(this, Permits.class));
            finish();
        }));
    }

    private void tell(String text) {
        said.setText(text);
        scroll.setVisibility(View.VISIBLE);
        // Not higher than half the screen, however long the answer is
        scroll.post(() -> {
            int max = getResources().getDisplayMetrics().heightPixels / 2;
            if (scroll.getHeight() > max) scroll.getLayoutParams().height = max;
            scroll.requestLayout();
        });
    }

    private void send() {
        String text = input.getText().toString().trim();
        if (text.isEmpty() || busy) return;
        busy = true;
        answers.removeAllViews();
        scroll.getLayoutParams().height = -2;
        boolean voiced = spoken;
        spoken = false;
        if (!kind.equals("ask")) {
            Core.ask(this, "quick", Core.json("kind", kind, "text", text, "date", date), (o, e) -> {
                busy = false;
                if (e != null) {
                    tell(Character.toUpperCase(e.charAt(0)) + e.substring(1));
                    return;
                }
                android.widget.Toast.makeText(getApplicationContext(), "Apuntado", android.widget.Toast.LENGTH_SHORT).show();
                finish();
            });
            return;
        }
        tell("Un momento…");
        input.setText("");
        Core.ask(this, "ask", Core.json("text", text, "voice", voiced), (o, e) -> {
            busy = false;
            if (isDestroyed()) return;
            if (e != null) {
                tell(e);
                return;
            }
            tell(o.optString("text"));
            if (voiced) voice.say(o.optString("text"));
            JSONArray props = Core.list(o, "props");
            for (int n = 0; n < props.length(); n++) prop(props.optString(n));
            String view = o.optString("view");
            if (!view.isEmpty()) answers.addView(button("Abrir en Milop", false, v -> {
                startActivity(Main.at(this, view));
                finish();
            }));
        });
    }

    /** Something Milop will only do if the person says so. */
    private void prop(String id) {
        Core.ask(this, "prop", Core.json("id", id), (p, e) -> {
            if (p == null || isDestroyed()) return;
            LinearLayout box = new LinearLayout(this);
            box.setOrientation(LinearLayout.VERTICAL);
            box.setPadding(dp(14), dp(12), dp(14), dp(12));
            box.setBackground(shape("now"));
            TextView t = new TextView(this);
            t.setTextSize(16);
            t.setTextColor(look.ink);
            String detail = p.optString("detail");
            t.setText(p.optString("title") + (detail.isEmpty() ? "" : "\n" + detail));
            box.addView(t);
            LinearLayout row = new LinearLayout(this);
            row.setPadding(0, dp(10), 0, 0);
            JSONObject pay = p.optJSONObject("payload");
            String kindOf = p.optString("kind");
            if (kindOf.equals("web")) { // it has just begun: there is nothing to say yes to, and it asks by itself when there is
                row.addView(button("Ver cómo va", true, v -> {
                    startActivity(Main.at(this, "hoy"));
                    finish();
                }));
                row.addView(button("Dejarlo", false, v -> {
                    answers.removeView(box);
                    Core.ask(this, "errand", Core.json("id", id, "do", "stop"), (r, err) -> {
                        if (!isDestroyed()) tell(err != null ? err : r.optString("text"));
                    });
                }));
                box.addView(row);
                answers.addView(box, 0, apart());
                return;
            }
            String yes = kindOf.equals("delete") ? "Borrar" : kindOf.equals("control") ? "Hacerlo" : kindOf.equals("cart") ? "Ver enlaces" : kindOf.equals("mail") || kindOf.equals("message") ? "Enviar" : "Sí";
            row.addView(button(yes, true, v -> {
                box.setAlpha(.5f);
                Core.ask(this, "confirm", Core.json("id", id, "yes", true), (r, err) -> {
                    if (isDestroyed()) return;
                    answers.removeView(box);
                    tell(err != null ? err : r.optString("text"));
                });
                if (kindOf.equals("cart") && pay != null) startActivity(Main.at(this, "compra"));
            }));
            row.addView(button("No", false, v -> {
                Core.ask(this, "confirm", Core.json("id", id, "yes", false), null);
                answers.removeView(box);
            }));
            box.addView(row);
            answers.addView(box, 0, apart());
        });
    }

    private LinearLayout.LayoutParams apart() {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2);
        p.bottomMargin = dp(12);
        return p;
    }

    private Button button(String text, boolean main, View.OnClickListener on) {
        Button b = new Button(this, null, 0, android.R.style.Widget_Material_Button_Borderless);
        b.setText(text);
        b.setAllCaps(false);
        b.setTextSize(15);
        b.setMinHeight(dp(44));
        b.setMinimumHeight(dp(44));
        b.setPadding(dp(18), 0, dp(18), 0);
        b.setTextColor(main ? look.mainInk : look.ink);
        b.setBackground(shape(main ? "main" : "fill"));
        b.setOnClickListener(on);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-2, -2);
        p.rightMargin = dp(8);
        p.bottomMargin = dp(10);
        b.setLayoutParams(p);
        return b;
    }

    @Override
    protected void onResume() {
        super.onResume();
        Main.onScreen = this;
    }

    @Override
    protected void onStop() {
        super.onStop();
        if (Main.onScreen == this) Main.onScreen = null;
        voice.stop();
        Core.work.execute(() -> Wake.set(App.me));
    }

    @Override
    protected void onDestroy() {
        voice.close();
        super.onDestroy();
    }
}
