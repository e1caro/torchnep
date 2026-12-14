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
rsync -a --delete --exclude tools --exclude README.md --exclude ART_PROMPTS.md sealfall/ android-sealfall/app/src/main/assets/www/
gradle -p android-sealfall assembleDebug
```

Launcher icons (square and round mipmaps, the adaptive layers and the one-colour layer for themed icons) are drawn
with the web icons by `python sealfall/tools/make_icon.py`.

## Updating

The app updates itself. Every release `sealfall-N` carries `web.zip`, the whole web app (card illustrations in
`sealfall/art/` included); the app looks for a newer one when it opens (at most every 10 minutes), downloads it in the
background into its own storage and shows it the next time it comes back to the screen. Only a change to this native
shell (or its launcher icon) needs a new APK: raise `sealfallShell` in `app/build.gradle` for shell changes, and
releases marked with that `shell-S` are skipped by older shells. Installing a newer APK over the old one keeps the
data (same signing key: the repository's `FITQUEST_KEYSTORE` secret).
