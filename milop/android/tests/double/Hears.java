package com.whatsapp;

import android.content.Intent;
import android.os.Bundle;
import android.os.RemoteException;
import android.provider.Settings;
import android.speech.RecognitionService;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.util.Log;

import java.util.ArrayList;
import java.util.Collections;

/** What understands speech in a phone, as it is in many: without its Spanish downloaded. What it "hears" is what the test
 *  leaves in the setting milop_oye; with nothing there, it is broken. */
public final class Hears extends RecognitionService {
    @Override
    protected void onStartListening(Intent i, Callback k) {
        String s = Settings.Global.getString(getContentResolver(), "milop_oye");
        boolean offline = i.getBooleanExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, false);
        Log.i("Doble", "asked to hear " + i.getStringExtra(RecognizerIntent.EXTRA_LANGUAGE) + (offline ? " offline" : ""));
        try {
            if (s == null || s.isEmpty() || s.equals("null")) {
                k.error(SpeechRecognizer.ERROR_CLIENT);
                return;
            }
            if (offline) {
                k.error(13); // the language is not there
                return;
            }
            k.readyForSpeech(new Bundle());
            k.beginningOfSpeech();
            k.rmsChanged(6);
            Bundle b = new Bundle();
            b.putStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION, new ArrayList<>(Collections.singletonList(s)));
            k.partialResults(b);
            k.endOfSpeech();
            k.results(b);
        } catch (RemoteException e) {
            Log.e("Doble", "hears", e);
        }
    }

    @Override
    protected void onCancel(Callback k) {}

    @Override
    protected void onStopListening(Callback k) {}
}
