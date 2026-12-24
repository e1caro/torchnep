package app.milop;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.graphics.Bitmap;
import android.graphics.ImageDecoder;
import android.net.Uri;
import android.os.Build;
import android.os.ParcelFileDescriptor;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.util.Log;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;

/**
 * Photos and documents for a question: picked, taken with the camera or shared from another app. As a provider it lends
 * the camera one file of the app to leave the photo in, so that it does not end up in the gallery.
 */
public final class Photo extends ContentProvider {
    private static final Uri TAKEN = Uri.parse("content://app.milop.foto/foto.jpg");
    private static final int MOST = 20 << 20;

    private static File file(Context c) {
        return new File(c.getCacheDir(), "foto.jpg");
    }

    /** Lets the person choose files or take a photo. */
    static void pick(Activity a, int code) {
        file(a).delete();
        Intent get = new Intent(Intent.ACTION_GET_CONTENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                .putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"image/*", "application/pdf", "text/*",
                        "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.oasis.opendocument.text"});
        Intent shot = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, TAKEN)
                .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        shot.setClipData(ClipData.newRawUri("", TAKEN));
        a.startActivityForResult(Intent.createChooser(get, "Foto o documento").putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{shot}), code);
    }

    /** What came of it. */
    static List<Uri> picked(Context c, Intent data) {
        List<Uri> l = new ArrayList<>();
        ClipData many = data == null ? null : data.getClipData();
        for (int i = 0; many != null && i < Math.min(4, many.getItemCount()); i++) if (many.getItemAt(i).getUri() != null) l.add(many.getItemAt(i).getUri());
        if (l.isEmpty() && data != null && data.getData() != null) l.add(data.getData());
        if (l.isEmpty() && file(c).length() > 0) l.add(TAKEN);
        return l;
    }

    /** The page gets it as if it had been dropped on it. Photos go small and upright, whatever the format of the phone. Not for the main thread. */
    static void hand(Main a, Uri u, boolean ours) {
        String say = null;
        try {
            if (!"content".equals(u.getScheme()) || !ours && "app.milop.foto".equals(u.getAuthority())) return;
            String type = a.getContentResolver().getType(u), name = null;
            if (type == null) type = "";
            try (Cursor q = a.getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
                if (q != null && q.moveToFirst()) name = q.getString(0);
            }
            if (name == null || name.isEmpty()) name = type.startsWith("image/") ? "Foto.jpg" : "Documento";
            byte[] raw;
            if (type.startsWith("image/") && Build.VERSION.SDK_INT >= 28) {
                Bitmap b = ImageDecoder.decodeBitmap(ImageDecoder.createSource(a.getContentResolver(), u), (d, info, s) -> {
                    d.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                    int w = info.getSize().getWidth(), h = info.getSize().getHeight();
                    float k = Math.min(1f, 1600f / Math.max(w, h));
                    d.setTargetSize(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
                });
                ByteArrayOutputStream o = new ByteArrayOutputStream();
                b.compress(Bitmap.CompressFormat.JPEG, 90, o);
                raw = o.toByteArray();
                type = "image/jpeg";
            } else {
                raw = all(a, u);
            }
            String js = "window.milopFile&&milopFile(" + JSONObject.quote(name) + "," + JSONObject.quote(type) + ",'" + Base64.encodeToString(raw, Base64.NO_WRAP) + "')";
            a.runOnUiThread(() -> a.js(js));
        } catch (FileNotFoundException | SecurityException e) {
            Log.w(Core.TAG, "file not given: " + e.getMessage());
            say = "Esa app no me deja leer el archivo";
        } catch (TooBig e) {
            say = "El archivo es demasiado grande";
        } catch (Exception e) {
            Log.w(Core.TAG, "file", e);
            say = "No he podido leer el archivo";
        } finally {
            if (TAKEN.equals(u)) file(a).delete();
        }
        final String text = say;
        if (text != null) a.runOnUiThread(() -> android.widget.Toast.makeText(a, text, android.widget.Toast.LENGTH_LONG).show());
    }

    private static final class TooBig extends Exception {
    }

    private static byte[] all(Context c, Uri u) throws Exception {
        try (InputStream in = c.getContentResolver().openInputStream(u)) {
            if (in == null) throw new FileNotFoundException();
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[1 << 16];
            for (int n; (n = in.read(b)) > 0; ) {
                o.write(b, 0, n);
                if (o.size() > MOST) throw new TooBig();
            }
            return o.toByteArray();
        }
    }

    // ---- the file lent to the camera ----

    @Override
    public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        if (!TAKEN.equals(u)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(file(getContext()), ParcelFileDescriptor.parseMode(mode));
    }

    @Override
    public Cursor query(Uri u, String[] cols, String where, String[] args, String order) {
        MatrixCursor c = new MatrixCursor(new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
        c.addRow(new Object[]{"Foto.jpg", file(getContext()).length()});
        return c;
    }

    @Override
    public boolean onCreate() {
        return true;
    }

    @Override
    public String getType(Uri u) {
        return "image/jpeg";
    }

    @Override
    public Uri insert(Uri u, ContentValues v) {
        return null;
    }

    @Override
    public int delete(Uri u, String where, String[] args) {
        return 0;
    }

    @Override
    public int update(Uri u, ContentValues v, String where, String[] args) {
        return 0;
    }
}
