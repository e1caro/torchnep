import java.io.FileInputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.Signature;
import java.util.Base64;

/** Signs a list of files with this computer's debug key, the one the app is signed with: java Firma.java KEYSTORE LIST SIGNATURE. */
class Firma {
    public static void main(String[] a) throws Exception {
        char[] word = "android".toCharArray(); // the same on every computer: the key is the file, not the word
        KeyStore k = KeyStore.getInstance("PKCS12");
        try (FileInputStream in = new FileInputStream(a[0])) {
            k.load(in, word);
        }
        Signature s = Signature.getInstance("SHA256withRSA");
        s.initSign((PrivateKey) k.getKey("androiddebugkey", word));
        s.update(Files.readAllBytes(Path.of(a[1])));
        Files.writeString(Path.of(a[2]), Base64.getEncoder().encodeToString(s.sign()) + "\n");
    }
}
