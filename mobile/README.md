# GrowLink mobile (Android & iOS)

Native app built with **Expo SDK 58 / React Native 0.88** and **Expo Router**. It shares its business
logic with the website through [`../shared`](../shared):

| Shared with the website | Lives in |
| --- | --- |
| Types, booking slot rules, cancellation rules, streaks and badges | `shared/types.ts`, `shared/utils/` |
| Data layer (Amplify Data / on-device demo store) and sign-in | `shared/data/` |
| App state: sessions, goals, habits, notifications, … | `shared/context/AppContext.tsx` |

Each platform plugs in its own storage, hashing and AWS client through `shared/data/runtime.ts`
(`src/lib/setup.ts` here, `src/services/backend.ts` on the web). A fix in `shared/` applies to both.

## Screens

- **Welcome, sign in, sign up**: email verification and password reset when connected to AWS
- **Home**: session requests to approve (mentors), next session, feedback prompts, today's habits and streak
- **Mentors**: search, filter by skill, saved mentors; profile with rating, booking and mentorship requests
- **Book**: video or in-person (pick a venue), next 14 days, only genuinely free times
- **Sessions** and **session detail**: approve or decline, add a call link, join the call, cancel (with
  the 24-hour rule), accept or refuse a late cancellation, mark complete, private mentor notes
- **Feedback**: 1–5 stars plus written feedback, optionally anonymous
- **Growth**: goals with tiny habits, a 7-day check-in grid, streaks and badges; new-goal form
- **Me**: profile editing, mentor availability, events, notifications, sign out

Mentor-only accounts don't see the Mentors and Growth tabs.

## Run it

```bash
cd mobile
npm install
npx expo start          # then press "a" for an Android emulator/device with a development build
npm run web             # quick preview in a browser
```

Amplify uses native modules, so **Expo Go is not supported**: use a development build
(`npx expo run:android`) or an installable build (below).

## Data: demo mode vs. the real backend

Without `amplify_outputs.json` the app runs in **demo mode**: accounts and data are stored on the phone
only, with a few demo mentors, venues and events.

To use the same AWS backend as the website, put `amplify_outputs.json` in the repository root (or in
this folder) **before building**. `app.config.ts` embeds it at build time; rebuild after changing it.
Set `EXPO_PUBLIC_FORCE_LOCAL=true` to force demo mode.

## Build an Android APK locally

Requires JDK 17+ and the Android SDK (`ANDROID_HOME` set).

```bash
cd mobile
npx expo prebuild --platform android      # generates ./android (not committed)
cd android
./gradlew assembleRelease                 # all CPU architectures
# faster, modern phones only:
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```

The APK is written to `android/app/build/outputs/apk/release/app-release.apk`. It is signed with the
**debug key**, which is fine for installing on your own phones but **not for the Play Store**.

### Releasing on Google Play

1. Create an upload key and keep it safe (losing it means you can't update the app). EAS can manage this:
   `npx eas-cli@latest credentials`.
2. Build an Android App Bundle: `npx eas-cli@latest build --platform android --profile production`
   (cloud build), or `./gradlew bundleRelease` with your keystore configured.
3. Create the app in Google Play Console (package `app.growlink.mobile`), upload the `.aab`, fill in the
   store listing, privacy policy and data-safety form, then start with an internal test track.

Change the package name in `app.config.ts` *before* the first Play upload if you want a different one;
it can't be changed afterwards.

## iOS

The same code builds for iOS. It needs a Mac with Xcode (`npx expo run:ios`) or EAS Build in the cloud
(`npx eas-cli@latest build --platform ios`), plus an Apple Developer account for TestFlight and the App
Store. Bundle identifier: `app.growlink.mobile`.

## Checks

```bash
npm run typecheck
npx eslint src --max-warnings 0
```

## Google and Apple sign-in

The sign-in and sign-up screens show **Continue with Google** and **Continue with Apple**. They work once the backend is deployed with the providers switched on; see [`docs/SOCIAL_SIGN_IN.md`](../docs/SOCIAL_SIGN_IN.md). The app returns from the browser through the `growlink://callback/` link.
