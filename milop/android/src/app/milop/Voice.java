package app.milop;

import android.Manifest;
import android.content.Context;
import android.media.AudioFormat;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Log;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Listens, with what Ear finds, and talks with the voice of the phone. */
final class Voice {
    interface Heard {
        void part(String text);

        /** broken: it is not that nothing was said, but that this phone has no way to hear. */
        void done(String text, String error, boolean broken);

        /** How loud, from 0 to 1. */
        default void level(float v) {}
    }

    /** The drop follows this voice: speaking and how loud, or ready. */
    interface Moves {
        void move(String state, float level);
    }

    private static final int STEP = 60; // ms between two levels

    private final Context c;
    private final Ear ear;
    private TextToSpeech mouth;
    private String pending;
    private boolean ready, canTalk, told, again;
    private volatile long longest; // more than it can take to say the last thing
    private final Moves moves;
    private final ArrayList<Float> levels = new ArrayList<>(); // of what is being said, as it is made
    private volatile int turn;

    Voice(Context c, Moves moves) {
        this.c = c;
        this.moves = moves;
        ear = new Ear(c);
    }

    static boolean allowed(Context c) {
        return App.has(c, Manifest.permission.RECORD_AUDIO);
    }

    static void own(Context c, boolean ready) {
        Ear.ready(c, ready);
    }

    boolean listening() {
        return ear.listening();
    }

    void listen(Heard h) {
        if (mouth != null) mouth.stop();
        ear.listen(h);
    }

    void stop() {
        ear.stop();
    }

    void say(String text) {
        pending = text;
        if (mouth == null) open(null, new ArrayList<>());
        else if (ready) speak();
    }

    private void speak() {
        if (canTalk && pending != null) {
            longest = 4000 + 150L * pending.length();
            if (mouth.speak(pending, TextToSpeech.QUEUE_FLUSH, null, "milop") != TextToSpeech.SUCCESS && !again) { // it was updated, or closed: it is opened again
                Log.i(Core.TAG, "the voice was gone");
                again = true;
                mouth.shutdown();
                open(null, new ArrayList<>());
                return;
            }
            again = false;
        } else if (pending != null && !told) {
            told = true;
            android.widget.Toast.makeText(c, "Para que te conteste en voz alta, instala la voz en español en los ajustes de Android, «Salida de texto a voz».", android.widget.Toast.LENGTH_LONG).show();
        }
        pending = null;
    }

    /** Opens what reads aloud in this phone. If that one does not know Spanish, the others it may have. */
    private void open(String engine, List<String> tried) {
        ready = false;
        final TextToSpeech[] me = new TextToSpeech[1];
        me[0] = new TextToSpeech(c, ok -> Core.main.post(() -> {
            if (mouth == null || mouth != me[0]) return;
            canTalk = ok == TextToSpeech.SUCCESS && spanish(mouth);
            if (!canTalk) {
                tried.add(engine == null ? String.valueOf(mouth.getDefaultEngine()) : engine);
                for (TextToSpeech.EngineInfo e : mouth.getEngines()) {
                    if (tried.contains(e.name)) continue;
                    mouth.shutdown();
                    open(e.name, tried);
                    return;
                }
            }
            Log.i(Core.TAG, "it reads aloud: " + canTalk + (engine == null ? "" : " with " + engine));
            ready = true;
            speak();
        }), engine);
        mouth = me[0];
        mouth.setOnUtteranceProgressListener(new Follow());
    }

    private static boolean spanish(TextToSpeech t) {
        for (Locale l : new Locale[]{new Locale("es", "ES"), new Locale("es", "US"), new Locale("es")}) if (t.setLanguage(l) >= TextToSpeech.LANG_AVAILABLE) return true;
        return false;
    }

    /** The sound comes from the phone's voice a little before it is heard: its levels are kept, and told in time. */
    private final class Follow extends UtteranceProgressListener {
        private int rate = 22050, bytes = 2;
        private double sum;
        private int n;

        @Override
        public void onBeginSynthesis(String id, int hz, int format, int channels) {
            synchronized (levels) {
                levels.clear();
            }
            rate = hz * Math.max(1, channels);
            bytes = format == AudioFormat.ENCODING_PCM_16BIT ? 2 : 0;
            sum = n = 0;
        }

        @Override
        public void onAudioAvailable(String id, byte[] b) {
            if (bytes == 0) return;
            for (int i = 0; i + 1 < b.length; i += 2) {
                float s = (short) (b[i] & 255 | b[i + 1] << 8) / 32768f;
                sum += s * s;
                if (++n < rate * STEP / 1000) continue;
                synchronized (levels) {
                    levels.add((float) Math.min(1, Math.sqrt(sum / n) * 5));
                }
                sum = n = 0;
            }
        }

        @Override
        public void onStart(String id) {
            int mine = ++turn;
            Core.main.post(() -> tick(mine, System.currentTimeMillis()));
        }

        @Override
        public void onDone(String id) {
            end();
        }

        @Override
        public void onStop(String id, boolean interrupted) {
            end();
        }

        @Override
        public void onError(String id) {
            end();
        }

        private void end() {
            turn++;
            Core.main.post(() -> {
                if (moves != null) moves.move("ready", 0);
            });
        }
    }

    private void tick(int mine, long from) {
        if (mine != turn || moves == null) return;
        long spent = System.currentTimeMillis() - from;
        int i = (int) (spent / STEP);
        // Closed halfway, the voice does not say that it is over.
        if (spent > longest || i % 16 == 15 && (mouth == null || !mouth.isSpeaking())) {
            Log.i(Core.TAG, "it stopped talking without saying so");
            turn++;
            moves.move("ready", 0);
            return;
        }
        float v;
        synchronized (levels) {
            v = i < levels.size() ? levels.get(i) : levels.isEmpty() ? .35f + .3f * (float) Math.sin(i * .9) * (float) Math.sin(i * .37) : 0;
        }
        moves.move("speaking", v);
        Core.main.postDelayed(() -> tick(mine, from), STEP);
    }

    void close() {
        turn++;
        stop();
        if (mouth != null) mouth.shutdown();
        mouth = null;
    }
}
