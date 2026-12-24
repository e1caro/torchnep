package app.milop;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.util.Log;

import java.util.ArrayList;
import java.util.Locale;

/** Listens and talks with what the phone itself has: without internet when its Spanish is installed. */
final class Voice {
    interface Heard {
        void part(String text);

        void done(String text, String error);
    }

    private final Context c;
    private SpeechRecognizer ear;
    private TextToSpeech mouth;
    private String pending;
    private boolean canTalk;

    Voice(Context c) {
        this.c = c;
    }

    static boolean allowed(Context c) {
        return App.has(c, Manifest.permission.RECORD_AUDIO);
    }

    void listen(Heard h) {
        listen(h, Build.VERSION.SDK_INT >= 31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(c));
    }

    private void listen(Heard h, boolean inside) {
        stop();
        if (!inside && !SpeechRecognizer.isRecognitionAvailable(c)) {
            h.done(null, "Este móvil no tiene reconocimiento de voz. Instala «Servicios de voz de Google» o escribe la orden.");
            return;
        }
        ear = inside ? SpeechRecognizer.createOnDeviceSpeechRecognizer(c) : SpeechRecognizer.createSpeechRecognizer(c);
        final SpeechRecognizer mine = ear;
        ear.setRecognitionListener(new RecognitionListener() {
            private String last = "";

            private String best(Bundle b) {
                ArrayList<String> l = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                return l == null || l.isEmpty() ? "" : l.get(0).trim();
            }

            @Override
            public void onResults(Bundle b) {
                if (ear != mine) return;
                String s = best(b).isEmpty() ? last : best(b);
                stop();
                h.done(s.isEmpty() ? null : s, "No te he oído. Inténtalo otra vez.");
            }

            @Override
            public void onPartialResults(Bundle b) {
                if (ear != mine || best(b).isEmpty()) return;
                last = best(b);
                h.part(last);
            }

            @Override
            public void onError(int e) {
                if (ear != mine) return;
                Log.i(Core.TAG, "speech error " + e + (inside ? " on the device" : ""));
                stop();
                if (inside && (e == 12 || e == 13 || e == SpeechRecognizer.ERROR_CLIENT || e == SpeechRecognizer.ERROR_SERVER)) { // its Spanish is not there
                    listen(h, false);
                    return;
                }
                h.done(null, e == SpeechRecognizer.ERROR_NETWORK || e == SpeechRecognizer.ERROR_NETWORK_TIMEOUT ? "La voz necesita conexión: descarga el español sin conexión en los ajustes de voz del móvil."
                        : e == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ? "Falta el permiso del micrófono." : "No te he oído. Inténtalo otra vez.");
            }

            @Override
            public void onReadyForSpeech(Bundle b) {
                h.part("");
            }

            @Override
            public void onBeginningOfSpeech() {}

            @Override
            public void onRmsChanged(float v) {}

            @Override
            public void onBufferReceived(byte[] b) {}

            @Override
            public void onEndOfSpeech() {}

            @Override
            public void onEvent(int t, Bundle b) {}
        });
        if (mouth != null) mouth.stop();
        ear.startListening(new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "es-ES").putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true).putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true));
    }

    void stop() {
        if (ear != null) ear.destroy();
        ear = null;
    }

    void say(String text) {
        if (mouth == null) {
            pending = text;
            mouth = new TextToSpeech(c, ok -> {
                canTalk = ok == TextToSpeech.SUCCESS && mouth != null && mouth.setLanguage(new Locale("es", "ES")) >= TextToSpeech.LANG_AVAILABLE;
                if (canTalk && pending != null) mouth.speak(pending, TextToSpeech.QUEUE_FLUSH, null, "milop");
                pending = null;
            });
        } else if (pending != null) {
            pending = text;
        } else if (canTalk) {
            mouth.speak(text, TextToSpeech.QUEUE_FLUSH, null, "milop");
        }
    }

    void close() {
        stop();
        if (mouth != null) mouth.shutdown();
        mouth = null;
    }
}
