# Phone apps (Android and iOS)

The same app as the website, inside a native shell made with [Capacitor](https://capacitorjs.com). There's one copy of the code: `build.mjs` copies the site from the folder above into `www/`, packing the scripts and lessons into a few files so the app opens quickly. The apps carry it all with them, so they open and work without a connection. The website doesn't use anything in here, and still has no build step.

**Why Capacitor:** the app is already plain HTML, CSS and JavaScript that works well on a phone. React Native or Flutter would mean writing every page again and keeping two versions in step.

## Install

Every push to `main` that changes the app builds both versions. They're under **Releases → Phone apps** on GitHub.

**Android**: open `TiengViet.apk` on the phone and allow installing from that source. New versions install over the old one.

**iPhone**: Apple only runs apps signed by an Apple account, so `TiengViet.ipa` can't be opened directly.
- *Free*: [Sideloadly](https://sideloadly.io) on Windows. Plug in the iPhone, drop in the `.ipa`, sign in with an Apple ID, then on the phone trust it (*Settings → General → VPN & Device Management*) and turn on *Privacy & Security → Developer Mode*. It stops opening after 7 days until it's installed again.
- *Apple Developer Program* (paid, yearly): lasts, and can be installed through TestFlight or the App Store. The workflow doesn't do this yet.

## Publishing the Android app from GitHub (once)

Android only accepts an update signed with the same key as the installed app. The key is in `~/.tieng-viet-keys` on the PC. **Back that folder up and never commit it**: without it, the app has to be uninstalled before a new version can go on.

GitHub needs a copy to sign its builds: *repo → Settings → Secrets and variables → Actions → New repository secret*, twice:

| Name | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | everything in `app.jks.base64.txt` |
| `ANDROID_KEYSTORE_PASSWORD` | everything in `password.txt` |

Until then the workflow tests the Android app but doesn't publish it.

## What's different from the website

- **Offline**: changes are sent when there's a connection again. If another device changed the same thing meanwhile, the two are merged (`js/merge.js`, `js/sync.js`). A deletion made offline can come back.
- **Export** opens the share sheet.
- **Android's back button** closes what's open, then goes to Today, then leaves the app.
- Icon, splash screen, and room for the notch and home bar (`src/native.css`).

## Build it yourself

Node 24, then `npm install` in this folder. Building inside OneDrive is slow, so a copy of the repo elsewhere is better.

```sh
npm test
npm run sync                # copy the site into both projects
npx cap open android        # Android Studio
npx cap open ios            # a Mac with Xcode 27
```

`node build.mjs --no-sync` leaves out the database. **Use it for anything you're only trying out**: the normal build reads and writes your real progress.

The app's id is `app.vercel.vietnow`. Changing it makes it a different app.

## Files

```
build.mjs               copies the site into www/ and adds the native layer
src/native.js, .css     what the apps add
android/, ios/          the native projects
assets/make_icons.py    draws the icon and splash from the site's seal
test/*.test.mjs         the copied site and offline sync (npm test)
test/android-smoke.mjs  drives the app on an emulator
test/ios-smoke.sh       opens it in iPhone and iPad simulators
../.github/workflows/mobile.yml   builds, checks and publishes both
```

Before an App Store release, add a privacy manifest (`PrivacyInfo.xcprivacy`): the Filesystem plugin's README has it.
