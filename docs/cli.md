# Command line

```sh
npx @sarvika/drawingbook-react-native <command> [options]
```

Needs Node 18 or later. Uses only Node's built-in modules.

| Command | What it does |
| --- | --- |
| `init <name>` | Creates an app with `create-expo-app` (default) or the React Native community CLI (`--bare`), then runs `add` in it. |
| `add [features…]` | Sets up Drawing Book in the app in the current folder. Shows its plan, then asks before it changes anything. |
| `doctor` | Checks the app's setup. Reads only. Exits with 1 when it finds an error. |
| `compat` | Prints the tested versions by React Native release. |

## Features

| Feature | Packages | Notes |
| --- | --- | --- |
| (always) | `@sarvika/drawingbook-react-native`, `react-native-safe-area-context` | |
| `nav` | `@react-navigation/native`, `@react-navigation/native-stack`, `react-native-screens` | Skipped in Expo Router apps, which bring their own. |
| `gestures` | `react-native-gesture-handler`, `react-native-reanimated`, `react-native-worklets` (Reanimated 4) | Bare apps get the Babel plugin. |
| `keyboard` | `react-native-keyboard-controller` | Adds `gestures`, since it runs on Reanimated. |
| `fonts` | `expo-font`, `@expo-google-fonts/geist`, `@expo-google-fonts/geist-mono` | Expo only. On a bare app it is a manual step ([fonts.md](fonts.md)). |

Two ways to choose them:

- Words after `add` pick exactly those features: `add nav gestures`.
- Flags turn one on or off from the defaults: `init my-app --keyboard --no-fonts`.

The defaults are `nav`, `gestures` and `fonts` (Expo) for `init`, and `fonts` (Expo) for `add`. In a terminal, the
CLI asks about each feature you did not name.

## Options

| Option | |
| --- | --- |
| `--expo`, `--bare` | The kind of app `init` creates. Default Expo. |
| `--dry-run` | Prints the plan, the commands and the content of every file. Changes nothing. |
| `-y`, `--yes` | Accepts the defaults and the plan. Required outside a terminal (CI). |
| `--skip-install` | Writes the files without installing packages, and prints the install commands. |
| `--latest` | Installs the newest versions when the app's React Native release is not in the matrix. On `init --bare`, creates the app on the newest React Native instead of the newest tested one. |
| `--from <spec>` | Installs the library from a version (`0.2.0`), a tarball or a git URL. |
| `--cwd <dir>` | Runs in another folder. |
| `--json` | `doctor` and `compat` print JSON. |

## What `add` changes

**Packages**
- Expo apps: native packages go through `npx expo install`, which picks the versions for the app's SDK.
- Bare apps: they use the versions in [`cli/compat.json`](../cli/compat.json) for the app's React Native release.
- The library always comes through the app's package manager (npm, yarn, pnpm or bun, read from the lock file).
- A package that is already in `package.json` is left at its version. If that version is outside the tested range,
  the CLI warns.

**Files**

| File | |
| --- | --- |
| `src/drawingbook/Providers.tsx` | Gesture root view, safe areas, keyboard provider, `ThemeProvider` (with Geist once loaded) and `Toaster`, as the features need. |
| `src/screens/WelcomeScreen.tsx` | A sample screen. Not written in Expo Router apps. |
| `src/navigation/RootNavigator.tsx` | A native stack whose colors come from the theme (`nav`). |
| `App.tsx` | Replaced only in an app `init` just created, or when it is the CLI's own earlier version. |
| `babel.config.js` | Bare apps with `gestures`: the worklets plugin, added last. |

JavaScript apps (no `tsconfig.json`) get `.jsx` files without types.

**Rules**
- A file you have is never overwritten. If it differs from what the CLI would write, it is kept and listed.
  `--dry-run` shows the CLI's version.
- A file the CLI wrote earlier and nobody changed is updated, so running `add` again with more features works.
- Every replaced or changed file gets a backup next to it: `App.tsx.drawingbook-backup`.
- Packages install first. If an install fails, no file is changed.
- A Babel config the CLI cannot change safely (a function config, or JSON) becomes a manual step.

**Errors that stop `add`**
- React Native or React older than the library needs (React Native 0.79, React 19).
- On a bare app, a React Native release that is not in the matrix (pass `--latest`).
- Reanimated 4 with the New Architecture turned off.

## Manual steps

The CLI prints the ones that apply at the end:

- **iOS pods** (bare): `cd ios && pod install`.
- **Rebuild** after native packages: `npx react-native run-android` / `run-ios`, or `npx expo run:android` /
  `run:ios` for Expo apps with native folders.
- **Expo Go**: restart Metro with `npx expo start -c`. If Expo Go reports a missing native module, use a development
  build.
- **Root component** of an app you have: wrap what it returns in `<Providers>`. The CLI prints the lines.
- **Expo Router**: wrap the root layout's `<Stack />` in `<Providers>`.
- **Fonts on a bare app**: link the Geist files, then pass `fonts={geistFonts}` ([fonts.md](fonts.md)).

## `doctor`

| Check | Level |
| --- | --- |
| React Native and React against the library's peer ranges | error |
| Each native package against the tested matrix | warning |
| Each installed package's own peer ranges (for example Reanimated 4.8 asks for `react-native-worklets` 0.14.x) | error |
| A second copy of `react` or `react-native` inside another package | error |
| Bare apps with Reanimated: the worklets Babel plugin | error |
| Gesture Handler installed but no `GestureHandlerRootView` in the source | warning |
| Bare iOS: `Podfile.lock` missing, or missing a native package | warning |
| Reanimated 4 with the New Architecture off | error |
| `expo-notifications` without Expo modules (bare) | error |
| `expo-notifications`: no Android channel created, or permission never asked, in the source | warning |
| `expo-notifications`: no config plugin in `app.json` (status bar icon) | info |
| React Native Firebase: `app` and `messaging` at different versions | error |
| Firebase messaging: `google-services.json` or `GoogleService-Info.plist` missing (or not set in `app.json`) | error |
| Firebase messaging in Expo: the `@react-native-firebase/app` plugin, static iOS frameworks | warning |
| Firebase messaging, native iOS: no `aps-environment` entitlement, no "Remote notifications" background mode | warning |
| Firebase messaging on Android without `expo-notifications`: no `POST_NOTIFICATIONS` in the manifest | warning |
| `@notifee/react-native` installed (no release since December 2024) | warning |

The notification checks run only when one of those packages is installed. They read `app.json`; an `app.config.js` is reported as not read.

`doctor --json` prints `{ ok, dir, kind, checks: [{ level, title, detail?, fix? }] }`.

## The compatibility matrix

`cli/compat.json` has one row per React Native release. Each row is the set of native packages an Expo SDK lists in
its `bundledNativeModules.json`; Expo tests those versions together:

| React Native | Expo SDK |
| --- | --- |
| 0.79.6 | 53 |
| 0.81.5 | 54 |
| 0.83.10 | 55 |
| 0.85.3 | 56 |
| 0.86.3 | 57 |
| 0.88.2 | 58 |

React Navigation is not in Expo's list. Version 7 works with every row.

To add a row when a new SDK comes out:
1. Run `npm pack expo@<sdk>`.
2. Copy the versions from `package/bundledNativeModules.json`.
3. Run `npm run test:cli`.
