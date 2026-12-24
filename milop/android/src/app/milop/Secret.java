package app.milop;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import java.security.KeyStore;
import java.security.SecureRandom;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** The key of the data file, itself encrypted with one that never leaves the phone's Keystore. */
final class Secret {
    private static final String ALIAS = "milop";

    private Secret() {}

    private static SecretKey keystore() throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (!ks.containsAlias(ALIAS)) {
            KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
            g.init(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                    .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
            g.generateKey();
        }
        return (SecretKey) ks.getKey(ALIAS, null);
    }

    /** Answers the key in base64, made the first time. If it can no longer be read this fails: a new one would lock the data away. */
    static synchronized String dataKey(Context c) throws Exception {
        SharedPreferences p = c.getSharedPreferences("llave", Context.MODE_PRIVATE);
        String kept = p.getString("k", null);
        Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
        if (kept != null) {
            String[] parts = kept.split(":");
            x.init(Cipher.DECRYPT_MODE, keystore(), new GCMParameterSpec(128, Base64.decode(parts[0], Base64.NO_WRAP)));
            return Base64.encodeToString(x.doFinal(Base64.decode(parts[1], Base64.NO_WRAP)), Base64.NO_WRAP);
        }
        byte[] key = new byte[32];
        new SecureRandom().nextBytes(key);
        x.init(Cipher.ENCRYPT_MODE, keystore());
        byte[] ct = x.doFinal(key);
        if (!p.edit().putString("k", Base64.encodeToString(x.getIV(), Base64.NO_WRAP) + ":" + Base64.encodeToString(ct, Base64.NO_WRAP)).commit())
            throw new Exception("no se puede guardar la llave de los datos");
        return Base64.encodeToString(key, Base64.NO_WRAP);
    }
}
