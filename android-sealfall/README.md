# Sealfall for Android

A small native shell (one `MainActivity`) around the web app in `../sealfall`, the same scheme as `../android-poker`
and `../android-blackjack`.

- The whole web app is copied into the APK (`assets/www`) at build time and shown full screen, in portrait, from
  `https://appassets.androidplatform.net`, a secure origin the app serves itself: storage works exactly like on the
  web, so a duel in play is kept, and it works offline. Links to other sites open in the browser.
- *Back* closes an open card or menu sheet, and leaves the app when there is none (`window.SealfallApp.back()` in the
  web app).
- The network is used only to look for a newer version of the web app (and for the typefaces; without it the app uses
  the phone's own).

## Build

CI does it: `.github/workflows/android-sealfall.yml` builds the APK. Pushes to `claude/**` and `ccr-**` branches and
pull requests build a check APK (downloadable from the run's artifacts); a push to master that touches the app, or
running the workflow by hand, publishes a release `sealfall-N` with `Sealfall-1.N.apk`. Locally, with the Android SDK
and Gradle 8.13:

```bash
mkdir -p android-sealfall/app/src/main/assets/www
rsync -a --delete --exclude tools --exclude README.md sealfall/ android-sealfall/app/src/main/assets/www/
python sealfall/tools/make_files_list.py android-sealfall/app/src/main/assets/www "$(git log -1 --format=%ct)"
gradle -p android-sealfall assembleDebug
```

Launcher icons (square and round mipmaps, the adaptive layers and the one-colour layer for themed icons) are drawn
with the web icons by `python sealfall/tools/make_icon.py`.

## Updating

The app updates itself, one file at a time. The published game carries `files.txt`, the list of its files with their
hashes (`sealfall/tools/make_files_list.py`, run by `.github/workflows/docs.yml`); the APK carries the same list of what is
packed in it. While the app is on the screen it looks for a newer list, fetches only the files that changed, checks each
one, and keeps what has arrived, so a broken download goes on where it stopped (`Updater.java`). The home page shows how
far it is and then "New version ready": a touch opens it, and so does coming back to the app on the home page or
starting it again. A duel is never interrupted.

Only a change to this native shell (or its launcher icon) needs a new APK: raise `sealfallShell` in `app/build.gradle`
and the `--shell` number of the list; older apps then ask the player to install the new one. Installing a newer APK over
the old one keeps the data (same signing key: the repository's `FITQUEST_KEYSTORE` secret). Every change of the game needs a
new number in `sealfall/sw.js` and the same one in `const BUILD` of `sealfall/index.html` (the settings show it); the
list is not made when they differ.

Releases still carry `web.zip`, the whole web app, for apps with the first shell.

Tests: `sealfall/tools/updater_test` (the updater alone on a PC, and the whole app on an emulated phone in
`.github/workflows/android-sealfall-update.yml`).
