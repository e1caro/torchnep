package com.whatsapp;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Person;
import android.app.RemoteInput;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.util.Log;

/**
 * Someone writes: --es from "Irene" --es text "…" [--es group "Piso"]. What is answered is written in the log.
 * With --es mine "…" whoever has the phone has answered after it, and WhatsApp signs that as "You"; with --ez alone
 * true, only what they answered is left.
 */
public class Chat extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        Bundle r = RemoteInput.getResultsFromIntent(i);
        if (r != null) {
            Log.i("Doble", "answered: " + r.getCharSequence("answer"));
            return;
        }
        NotificationManager m = c.getSystemService(NotificationManager.class);
        m.createNotificationChannel(new NotificationChannel("chats", "Chats", NotificationManager.IMPORTANCE_HIGH));
        Person them = new Person.Builder().setName(i.getStringExtra("from")).build(), me = new Person.Builder().setName("You").build();
        if (i.hasExtra("notice")) { // not a message, but something the app says of itself
            m.notify(7, new Notification.Builder(c, "chats").setSmallIcon(android.R.drawable.sym_action_chat).setContentTitle(i.getStringExtra("notice")).setContentText(i.getStringExtra("text")).build());
            Log.i("Doble", "posted a notice");
            return;
        }
        Notification.MessagingStyle s = new Notification.MessagingStyle(me);
        if (!i.getBooleanExtra("alone", false)) s.addMessage(i.getStringExtra("text"), System.currentTimeMillis(), them);
        if (i.hasExtra("mine")) s.addMessage(i.getStringExtra("mine"), System.currentTimeMillis(), me);
        if (i.hasExtra("group")) s.setConversationTitle(i.getStringExtra("group")).setGroupConversation(true);
        PendingIntent p = PendingIntent.getBroadcast(c, 1, new Intent(c, Chat.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE);
        Notification.Action a = new Notification.Action.Builder(null, "Responder", p).addRemoteInput(new RemoteInput.Builder("answer").setLabel("Mensaje").build()).build();
        m.notify(i.getStringExtra("from"), 1, new Notification.Builder(c, "chats").setSmallIcon(android.R.drawable.sym_action_chat).setStyle(s).addAction(a).setCategory(Notification.CATEGORY_MESSAGE).build());
        Log.i("Doble", "posted");
    }
}
