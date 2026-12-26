package app.milop;

import android.app.Notification;
import android.app.PendingIntent;
import android.app.Person;
import android.app.RemoteInput;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.Parcelable;
import android.provider.Settings;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import android.util.Log;

import org.json.JSONArray;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Reads the messages of WhatsApp and the like from their notifications, and answers them with the button they carry.
 * That is what Android offers for it: nothing is done to those apps or to one's account with them.
 */
public final class Listener extends NotificationListenerService {
    private static final Map<String, String> APPS = new java.util.HashMap<>();
    private static final Map<String, Notification.Action> answers = new ConcurrentHashMap<>();

    static {
        String[] l = {"com.whatsapp", "whatsapp", "com.whatsapp.w4b", "whatsapp", "org.telegram.messenger", "telegram", "org.telegram.messenger.web", "telegram", "org.thunderdog.challegram", "telegram",
                "com.google.android.apps.messaging", "sms", "com.samsung.android.messaging", "sms", "com.android.mms", "sms", "com.instagram.android", "instagram", "com.facebook.orca", "messenger",
                "org.thoughtcrime.securesms", "signal", "com.discord", "discord", "com.Slack", "slack", "com.microsoft.teams", "teams"};
        for (int i = 0; i < l.length; i += 2) APPS.put(l[i], l[i + 1]);
    }

    static String packageOf(String app) {
        switch (app) {
            case "whatsapp": return "com.whatsapp";
            case "telegram": return "org.telegram.messenger";
            case "instagram": return "com.instagram.android";
            case "messenger": return "com.facebook.orca";
            case "signal": return "org.thoughtcrime.securesms";
            case "discord": return "com.discord";
            case "slack": return "com.Slack";
            case "teams": return "com.microsoft.teams";
            default: return null;
        }
    }

    static boolean allowed(Context c) {
        String l = Settings.Secure.getString(c.getContentResolver(), "enabled_notification_listeners");
        return l != null && l.contains(new ComponentName(c, Listener.class).flattenToString());
    }

    private static volatile boolean connected;

    /** Some phones do not give the messages back to an app that they closed, or that has just been updated, until it asks. */
    static void again(Context c) {
        if (connected || !allowed(c)) return;
        Log.i(Core.TAG, "asks for the messages again");
        try {
            requestRebind(new ComponentName(c, Listener.class));
        } catch (RuntimeException e) {
            Log.w(Core.TAG, "rebind", e);
        }
    }

    @Override
    public void onListenerConnected() {
        connected = true;
        try {
            for (StatusBarNotification s : getActiveNotifications()) take(s);
        } catch (RuntimeException e) {
            Log.w(Core.TAG, "active notifications", e);
        }
    }

    @Override
    public void onListenerDisconnected() {
        connected = false;
        requestRebind(new ComponentName(this, Listener.class));
    }

    @Override
    public void onNotificationPosted(StatusBarNotification s) {
        try {
            take(s);
        } catch (RuntimeException e) { // a notification made in some unexpected way
            Log.w(Core.TAG, "notification of " + s.getPackageName(), e);
        }
    }

    @Override
    public void onNotificationRemoved(StatusBarNotification s, RankingMap r, int reason) {
        String app = APPS.get(s.getPackageName());
        // Read or answered in its own app: here too.
        if (app == null || reason != REASON_APP_CANCEL && reason != REASON_CLICK || (s.getNotification().flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;
        String chat = chat(s);
        if (!chat.isEmpty()) Core.ask(this, "read", Core.json("app", app, "chat", chat), null);
    }

    private static String str(Bundle b, String key) {
        CharSequence s = b.getCharSequence(key);
        return s == null ? "" : s.toString().trim();
    }

    private static final Map<String, String> names = new ConcurrentHashMap<>(); // the conversation of each notification

    /** Whether a name is the one that an app gives to whoever has the phone. WhatsApp signs what they write as "You". */
    private static boolean me(Bundle x, String name, Person who) {
        if (name.isEmpty() || name.equalsIgnoreCase("you") || name.equalsIgnoreCase("tú")) return true;
        if (Build.VERSION.SDK_INT >= 28) {
            Person self = x.getParcelable(Notification.EXTRA_MESSAGING_PERSON);
            if (self != null && who != null && self.getKey() != null && who.getKey() != null) return self.getKey().equals(who.getKey());
        }
        return name.equals(str(x, Notification.EXTRA_SELF_DISPLAY_NAME));
    }

    private static Person person(Bundle message) {
        return Build.VERSION.SDK_INT >= 28 ? message.<Person>getParcelable("sender_person") : null;
    }

    private static String sender(Bundle message) {
        String from = str(message, "sender");
        Person who = person(message);
        return from.isEmpty() && who != null && who.getName() != null ? who.getName().toString().trim() : from;
    }

    /**
     * The name of the conversation. Android gives a notification the name of whoever wrote last, and once one has
     * answered that is oneself: then it is the name of the other one, or the one that the same notification had before.
     */
    static String chat(StatusBarNotification s) {
        Bundle x = s.getNotification().extras;
        String key = s.getTag() == null ? null : s.getKey(), title = chat(x), name = title;
        if (me(x, title, null)) {
            name = "";
            Parcelable[] l = x.getParcelableArray(Notification.EXTRA_MESSAGES);
            for (int i = l == null || x.getBoolean(Notification.EXTRA_IS_GROUP_CONVERSATION) ? -1 : l.length - 1; i >= 0 && name.isEmpty(); i--)
                if (l[i] instanceof Bundle && !me(x, sender((Bundle) l[i]), person((Bundle) l[i]))) name = sender((Bundle) l[i]);
            if (name.isEmpty() && key != null && names.containsKey(key)) name = names.get(key);
            if (name.isEmpty() && !title.equalsIgnoreCase("you") && !title.equalsIgnoreCase("tú")) name = title; // somebody of the same name
        }
        if (key != null && !name.isEmpty()) names.put(key, name);
        return name;
    }

    /** What the notification has for a name, without the "(3 mensajes)" and the like that some put after it. */
    private static String chat(Bundle x) {
        String name = str(x, Notification.EXTRA_CONVERSATION_TITLE);
        if (name.isEmpty()) {
            name = str(x, Notification.EXTRA_TITLE);
            int colon = name.indexOf(": ");
            if (colon > 0 && x.getBoolean(Notification.EXTRA_IS_GROUP_CONVERSATION)) name = name.substring(0, colon);
        }
        return name.replaceFirst("\\s*\\(\\d+ [^()]{3,20}\\)\\s*(:.*)?$", "").trim();
    }

    private void take(StatusBarNotification s) {
        String app = APPS.get(s.getPackageName());
        Notification n = s.getNotification();
        if (app == null || (n.flags & (Notification.FLAG_GROUP_SUMMARY | Notification.FLAG_ONGOING_EVENT)) != 0) return;
        String cat = n.category == null ? "" : n.category;
        if (cat.equals(Notification.CATEGORY_CALL) || cat.equals(Notification.CATEGORY_PROGRESS) || cat.equals(Notification.CATEGORY_SERVICE) || cat.equals(Notification.CATEGORY_TRANSPORT)) return;
        Bundle x = n.extras;
        String chat = chat(s);
        String own = label(s.getPackageName()).toLowerCase();
        // "Buscando mensajes nuevos", or "WhatsApp Web está activo"
        if (chat.isEmpty() || chat.toLowerCase().equals(own) || !own.isEmpty() && x.getParcelableArray(Notification.EXTRA_MESSAGES) == null && chat.toLowerCase().startsWith(own + " ")) return;
        boolean group = x.getBoolean(Notification.EXTRA_IS_GROUP_CONVERSATION);
        for (Notification.Action a : n.actions == null ? new Notification.Action[0] : n.actions) {
            RemoteInput[] in = a.getRemoteInputs();
            if (in != null && in.length > 0 && in[0].getAllowFreeFormInput()) {
                answers.put(app + "|" + chat, a);
                break;
            }
        }
        JSONArray l = new JSONArray();
        Parcelable[] msgs = x.getParcelableArray(Notification.EXTRA_MESSAGES);
        if (msgs != null) {
            for (Parcelable p : msgs) {
                if (!(p instanceof Bundle)) continue;
                Bundle m = (Bundle) p;
                String from = sender(m);
                boolean out = me(x, from, person(m));
                String text = str(m, "text");
                if (text.isEmpty() && m.getString("type") != null) text = "(" + kind(m.getString("type")) + ")";
                l.put(Core.json("app", app, "chat", chat, "group", group, "from", out ? "" : from, "text", text, "ts", m.getLong("time"), "out", out));
            }
        } else if (!str(x, Notification.EXTRA_TEXT).isEmpty()) {
            String text = str(x, Notification.EXTRA_BIG_TEXT);
            l.put(Core.json("app", app, "chat", chat, "group", group, "from", chat, "text", text.isEmpty() ? str(x, Notification.EXTRA_TEXT) : text, "ts", n.when > 0 ? n.when : s.getPostTime(), "out", false));
        }
        if (l.length() > 0) Core.ask(this, "chat", l, (o, e) -> Log.i(Core.TAG, "messages from " + app + ": " + (o == null ? e : o.optInt("new") + " new")));
    }

    private static String kind(String type) {
        return type.startsWith("image/") ? "foto" : type.startsWith("video/") ? "vídeo" : type.startsWith("audio/") ? "audio" : "archivo";
    }

    private String label(String pkg) {
        try {
            return getPackageManager().getApplicationLabel(getPackageManager().getApplicationInfo(pkg, 0)).toString();
        } catch (android.content.pm.PackageManager.NameNotFoundException e) {
            return "";
        }
    }

    /** Answers a conversation that has written since the phone was turned on. False when there is none like that. */
    static boolean reply(Context c, String app, String chat, String text) {
        Notification.Action a = answers.get(app + "|" + chat);
        if (a == null) return false;
        Intent i = new Intent();
        Bundle b = new Bundle();
        for (RemoteInput in : a.getRemoteInputs()) b.putCharSequence(in.getResultKey(), text);
        RemoteInput.addResultsToIntent(a.getRemoteInputs(), i, b);
        try {
            a.actionIntent.send(c, 0, i);
            return true;
        } catch (PendingIntent.CanceledException e) {
            answers.remove(app + "|" + chat);
            return false;
        }
    }
}
