package app.milop;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ResolveInfo;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.speech.RecognitionListener;
import android.speech.RecognitionService;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.util.Base64;
import android.util.Log;

import org.json.JSONObject;

import java.io.FileInputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;

/**
 * Hears one thing and writes it down. With Milop's own ear, if it has been downloaded: nothing leaves the phone, and it
 * is the same in all of them. If not, with what the phone has, which is different in each: whatever does not answer is
 * left for the next, and the one that did is the first to be tried the next time.
 */
final class Ear {
    private static final int RATE = 16000;

    private final Context c;
    private SpeechRecognizer theirs;
    private Own own;
    private int turn; // what comes from a turn before is left aside
    private boolean on;

    Ear(Context c) {
        this.c = c;
    }

    private static SharedPreferences kept(Context c) {
        return c.getSharedPreferences("voz", Context.MODE_PRIVATE);
    }

    /** The core says whether Milop's own ear is there. */
    static void ready(Context c, boolean yes) {
        kept(c).edit().putBoolean("own", yes).apply();
    }

    static boolean mine(Context c) {
        return kept(c).getBoolean("own", false);
    }

    boolean listening() {
        return on;
    }

    void listen(Voice.Heard h) {
        stop();
        on = true;
        if (mine(c)) {
            own = new Own(h, turn);
            Core.work.execute(own);
        } else {
            next(h, ways(), 0, 0);
        }
    }

    void stop() {
        turn++;
        on = false;
        if (own != null) own.over = true;
        own = null;
        if (theirs != null) theirs.destroy();
        theirs = null;
    }

    private void end(Voice.Heard h, String text, String error, boolean broken) {
        stop();
        h.done(text, error, broken);
    }

    // ---- Milop's own ----

    private final class Own implements Runnable {
        private final Voice.Heard h;
        private final int mine;
        volatile boolean over;

        Own(Voice.Heard h, int mine) {
            this.h = h;
            this.mine = mine;
        }

        private void post(Runnable r) {
            Core.main.post(() -> {
                if (turn == mine) r.run();
            });
        }

        @Override
        public void run() {
            AudioRecord mic = null;
            InputStream file = null; // for the tests: an emulator has no one speaking
            boolean open = false;
            try {
                String test = c.getSharedPreferences("pruebas", Context.MODE_PRIVATE).getString("micro", "");
                if (test.isEmpty()) {
                    // Room for what is said while the ear wakes up
                    int room = Math.max(AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT), RATE * 2 * 8);
                    mic = new AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, room);
                    if (mic.getState() != AudioRecord.STATE_INITIALIZED) throw new Exception("No he podido abrir el micrófono de este móvil.");
                    mic.startRecording();
                    if (mic.getRecordingState() != AudioRecord.RECORDSTATE_RECORDING) throw new Exception("Otra app está usando el micrófono.");
                } else {
                    file = new FileInputStream(test);
                }
                post(() -> h.part(""));
                long from = System.currentTimeMillis();
                try {
                    Core.call(c, "ear-open", null);
                    open = true;
                } catch (Exception e) { // what was downloaded is not there any more, or is spoiled
                    Log.w(Core.TAG, "own ear", e);
                    if (mic != null) mic.release();
                    mic = null;
                    post(() -> next(h, ways(), 0, 0));
                    return;
                }
                Log.i(Core.TAG, "own ear open in " + (System.currentTimeMillis() - from) + " ms");
                byte[] b = new byte[RATE / 10 * 2];
                String last = "";
                while (!over) {
                    int n = 0;
                    while (n < b.length && !over) {
                        int k = mic != null ? mic.read(b, n, b.length - n) : file.read(b, n, b.length - n);
                        if (k < 0 && file != null) { // after what was said, silence; not of the kind that a microphone turned off gives
                            for (; n < b.length; n += 2) b[n] = (byte) (n % 14);
                            Thread.sleep(20);
                            break;
                        }
                        if (k <= 0) throw new Exception("El micrófono se ha cortado. Inténtalo otra vez.");
                        n += k;
                    }
                    if (over) return;
                    JSONObject o = Core.call(c, "hear", Core.json("pcm", Base64.encodeToString(b, Base64.NO_WRAP)));
                    String text = o.optString("text");
                    float level = (float) o.optDouble("level");
                    boolean other = !text.equals(last);
                    last = text;
                    if (o.optBoolean("done")) {
                        Log.i(Core.TAG, "own ear: " + (text.isEmpty() ? "nothing" : text.length() + " letters") + (o.optBoolean("deaf") ? ", no sound at all" : ""));
                        String why = o.optBoolean("deaf") ? "No llega sonido del micrófono. Mira si está apagado en los ajustes rápidos del móvil." : "No te he oído. Inténtalo otra vez.";
                        post(() -> end(h, text.isEmpty() ? null : text, why, false));
                        return;
                    }
                    post(() -> {
                        h.level(level);
                        if (other) h.part(text);
                    });
                }
            } catch (Exception e) {
                Log.w(Core.TAG, "own ear", e);
                String why = e.getMessage() == null ? "No he podido usar el micrófono." : e.getMessage();
                post(() -> end(h, null, why, false));
            } finally {
                if (mic != null) mic.release();
                try {
                    if (file != null) file.close();
                    if (open) Core.call(c, "ear-shut", null);
                } catch (Exception ignored) { // nothing is left to close
                }
            }
        }
    }

    // ---- the phone's ----

    /** One of the ways in which this phone may understand. */
    private static final class Way {
        final String name;
        final ComponentName who; // null: the one Android keeps for doing it inside the phone
        final boolean offline;

        Way(ComponentName who, boolean offline) {
            this.who = who;
            this.offline = offline;
            name = who == null ? "inside" : who.flattenToShortString() + (offline ? " offline" : "");
        }
    }

    private static int rank(ComponentName x, ComponentName chosen) {
        String p = x.getPackageName();
        return x.equals(chosen) ? 0 : p.equals("com.google.android.googlequicksearchbox") ? 1 : p.equals("com.google.android.tts") ? 2 : p.startsWith("com.google.") ? 3 : 4;
    }

    private List<Way> ways() {
        ArrayList<Way> l = new ArrayList<>();
        if (Build.VERSION.SDK_INT >= 31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(c)) l.add(new Way(null, true));
        String s = null;
        try {
            s = Settings.Secure.getString(c.getContentResolver(), "voice_recognition_service");
        } catch (SecurityException ignored) { // then all are the same
        }
        ComponentName chosen = s == null ? null : ComponentName.unflattenFromString(s);
        ArrayList<ComponentName> all = new ArrayList<>();
        for (ResolveInfo r : c.getPackageManager().queryIntentServices(new Intent(RecognitionService.SERVICE_INTERFACE), 0)) {
            if (r.serviceInfo == null || !r.serviceInfo.exported || r.serviceInfo.permission != null || r.serviceInfo.packageName.equals("com.google.android.as")) continue;
            all.add(new ComponentName(r.serviceInfo.packageName, r.serviceInfo.name));
        }
        all.sort((a, b) -> rank(a, chosen) - rank(b, chosen));
        for (ComponentName x : all) l.add(new Way(x, true));
        for (ComponentName x : all) l.add(new Way(x, false));
        String good = kept(c).getString("way", "");
        for (int i = 1; i < l.size(); i++) if (l.get(i).name.equals(good)) l.add(0, l.remove(i));
        return l;
    }

    private static String why(int e) {
        switch (e) {
            case 0:
                return "Este móvil no trae reconocimiento de voz.";
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                return "La app que reconoce la voz en este móvil no tiene permiso para usar el micrófono.";
            case SpeechRecognizer.ERROR_NETWORK:
            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                return "El reconocimiento de voz de Android necesita conexión, o tener descargado el español.";
            case 12: // the language is not supported, or not there
            case 13:
                return "El reconocimiento de voz de Android no tiene descargado el español.";
            default:
                return "El reconocimiento de voz de Android no contesta en este móvil.";
        }
    }

    /** Tries the way number n; `e` is what was wrong with the one before. */
    private void next(Voice.Heard h, List<Way> l, int n, int e) {
        if (n >= l.size()) {
            Log.w(Core.TAG, "no ear works, of " + l.size());
            kept(c).edit().remove("way").apply();
            end(h, null, why(e), true);
            return;
        }
        Way w = l.get(n);
        Log.i(Core.TAG, "ear: " + w.name);
        final SpeechRecognizer mine;
        try {
            mine = w.who == null ? SpeechRecognizer.createOnDeviceSpeechRecognizer(c) : SpeechRecognizer.createSpeechRecognizer(c, w.who);
        } catch (RuntimeException x) {
            next(h, l, n + 1, SpeechRecognizer.ERROR_CLIENT);
            return;
        }
        theirs = mine;
        int now = turn;
        final long from = System.currentTimeMillis();
        mine.setRecognitionListener(new RecognitionListener() {
            private String last = "";
            private boolean ready, spoke;

            {
                Core.main.postDelayed(() -> {
                    if (theirs == mine && !ready) onError(-1);
                }, 5000);
                Core.main.postDelayed(() -> {
                    if (theirs == mine && !spoke) onError(SpeechRecognizer.ERROR_SPEECH_TIMEOUT);
                }, 16000);
            }

            private String best(Bundle b) {
                ArrayList<String> l = b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                return l == null || l.isEmpty() || l.get(0) == null ? "" : l.get(0).trim();
            }

            @Override
            public void onResults(Bundle b) {
                if (theirs != mine) return;
                String s = best(b).isEmpty() ? last : best(b);
                if (!s.isEmpty()) kept(c).edit().putString("way", w.name).apply();
                end(h, s.isEmpty() ? null : s, "No te he oído. Inténtalo otra vez.", false);
            }

            @Override
            public void onPartialResults(Bundle b) {
                if (theirs != mine || best(b).isEmpty()) return;
                spoke = true;
                last = best(b);
                h.part(last);
            }

            @Override
            public void onError(int e) {
                if (theirs != mine) return;
                Log.i(Core.TAG, "ear: " + w.name + ": error " + e);
                boolean nothing = e == SpeechRecognizer.ERROR_NO_MATCH || e == SpeechRecognizer.ERROR_SPEECH_TIMEOUT;
                if (nothing && (spoke || System.currentTimeMillis() - from > 2500)) { // it was listening
                    end(h, null, "No te he oído. Inténtalo otra vez.", false);
                    return;
                }
                theirs = null;
                mine.destroy();
                Core.main.postDelayed(() -> { // letting go of the microphone takes a moment
                    if (turn == now) next(h, l, n + 1, e);
                }, 250);
            }

            @Override
            public void onReadyForSpeech(Bundle b) {
                if (theirs != mine) return;
                ready = true;
                h.part("");
            }

            @Override
            public void onBeginningOfSpeech() {
                spoke = true;
            }

            @Override
            public void onRmsChanged(float v) {
                if (theirs == mine) h.level(Math.max(0, Math.min(1, (v + 1) / 11)));
            }

            @Override
            public void onBufferReceived(byte[] b) {}

            @Override
            public void onEndOfSpeech() {}

            @Override
            public void onEvent(int t, Bundle b) {}
        });
        mine.startListening(new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "es-ES").putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, c.getPackageName())
                .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true).putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, w.offline));
    }
}
