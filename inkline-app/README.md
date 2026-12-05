# Inkline for iPhone and Android

The native apps of Inkline. They are the web app in `../inkline` inside a Capacitor shell, plus the native share
sheet (Instagram, Save Image / Save Video, Messages), Photos access for photo backgrounds and, on Android, the back
button (closes the open sheet, then sends the app to the background).

## Get the app on Android

1. On the phone, open https://github.com/e1caro/torchnep/releases/download/inkline-android/Inkline.apk
2. Open the downloaded file. Android asks to allow installing apps from your browser: allow it, go back, tap
   **Install**.
3. Updates: download and open the new `Inkline.apk` the same way. It installs over the old one and keeps your
   writing, because every build is signed with the same key.

### The release key (once)

Android only installs an update signed with the same key as the installed app. The key lives in three repository
secrets that the workflow reads. To make them, on a PC with Python and the `cryptography` package:

```
python inkline-app/tools/make_keystore.py
```

It writes `~/.inkline/inkline-release.p12` and `~/.inkline/inkline-release-password.txt`. Back both up; never commit
them. Then add the secrets (Git Bash, from the repository folder):

```
base64 -w0 ~/.inkline/inkline-release.p12 | gh secret set INKLINE_KEYSTORE_B64
sed -n 's/^password: //p' ~/.inkline/inkline-release-password.txt | tr -d '\r\n' | gh secret set INKLINE_KEYSTORE_PASSWORD
printf inkline | gh secret set INKLINE_KEY_ALIAS
gh workflow run inkline-android.yml --ref master
```

## Get the app on your iPhone (free Apple ID)

GitHub builds `Inkline.ipa` on a Mac every time `inkline/` or `inkline-app/` changes on master. It is unsigned:
Sideloadly signs it with your own Apple ID while it installs it. You need a Windows PC or a Mac, a USB cable and an
Apple ID. No paid developer account.

1. Download `Inkline.ipa` from the release:
   https://github.com/e1caro/torchnep/releases/download/inkline-ios/Inkline.ipa
2. On Windows, install **iTunes** and **iCloud** from apple.com (not the Microsoft Store versions), then install
   **Sideloadly** from https://sideloadly.io.
3. Plug the iPhone in by USB. Unlock it and tap **Trust**.
4. Open Sideloadly. Drag `Inkline.ipa` onto it, type your Apple ID, click **Start** and enter the code Apple sends.
5. On the iPhone, turn on **Settings > Privacy & Security > Developer Mode** and let it restart (iOS 16 and later;
   the switch appears after the first sideloaded install).
6. Open **Settings > General > VPN & Device Management**, tap your Apple ID and tap **Trust**.
7. Open Inkline from the Home Screen.

Limits of a free Apple ID: the app runs for 7 days, then needs signing again (install the same `.ipa` again with
Sideloadly, or turn on its automatic refresh while the phone and PC share Wi-Fi). Your writing stays on the phone
when you reinstall over the old copy. At most 3 sideloaded apps at once.

## Share to Instagram

Style > Share. Pick Post, Square or Story, tap **Share to Instagram**, then tap Instagram in the share sheet and choose
Feed, Stories or Messages. **Save Image** in the same sheet puts it in Photos.

## Build it yourself

- `npm ci`, then `npm run sync` (iOS) or `npm run sync:android`: copies `../inkline` into `www/` and updates the
  native project.
- On a Mac: open `ios/App/App.xcodeproj` in Xcode, pick your team under Signing, and run on the phone.
- Android: open `android/` in Android Studio, or `cd android && ./gradlew assembleDebug` (JDK 21).
- `python tools/make_native_assets.py`: redraws the app icons and launch images (iOS and Android) from the web icon.
- The workflows are `.github/workflows/inkline-ios.yml` and `inkline-android.yml`. Run them by hand from the
  Actions tab (workflow_dispatch).

## Files

- `capacitor.config.json`: app id `io.github.e1caro.inkline`, name, background, dark status bar icons.
- `ios/App/App/Info.plist`: Photos and camera permission texts, portrait only on iPhone.
- `android/app/build.gradle`: release signing from the CI secrets, version code from the CI run number.
- `android/app/src/main/AndroidManifest.xml`: portrait only.
- `tools/copy-web.mjs`: copies the web app, without its tools, service worker and README.
