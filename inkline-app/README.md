# Inkline for iPhone

The native iPhone app of Inkline. It is the web app in `../inkline` inside a Capacitor shell, plus the native
share sheet (Instagram, Save Image / Save Video, Messages) and Photos access for photo backgrounds.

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

- `npm ci`, then `npm run sync`: copies `../inkline` into `www/` and updates the iOS project.
- On a Mac: open `ios/App/App.xcodeproj` in Xcode, pick your team under Signing, and run on the phone.
- `python tools/make_native_assets.py`: redraws the app icon and launch images from the web icon.
- The workflow is `.github/workflows/inkline-ios.yml`. Run it by hand from the Actions tab (workflow_dispatch).

## Files

- `capacitor.config.json`: app id `io.github.e1caro.inkline`, name, background.
- `ios/App/App/Info.plist`: Photos and camera permission texts, portrait only on iPhone.
- `tools/copy-web.mjs`: copies the web app, without its tools, service worker and README.
