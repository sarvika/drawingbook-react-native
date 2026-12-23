// @ts-check
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readJson } from './project.mjs'

/** @typedef {import('./project.mjs').Project} Project */
/** @typedef {import('./doctor.mjs').Check} Check */

/**
 * The parts of the Expo app config the checks read: app.json only. app.config.js runs code, so it is not read.
 * @param {string} dir
 * @returns {{ found: 'app.json' | 'dynamic' | 'none', expo: Record<string, any> }}
 */
export function appConfig(dir) {
  const json = readJson(join(dir, 'app.json'))
  if (json) return { found: 'app.json', expo: /** @type {Record<string, any>} */ (json).expo ?? json }
  if (['app.config.js', 'app.config.ts', 'app.config.mjs', 'app.config.cjs'].some((f) => existsSync(join(dir, f)))) return { found: 'dynamic', expo: {} }
  return { found: 'none', expo: {} }
}

/**
 * Whether the config's plugins list names a plugin, alone or with options.
 * @param {Record<string, any>} expo
 * @param {string} name
 */
export function hasPlugin(expo, name) {
  const plugins = Array.isArray(expo.plugins) ? expo.plugins : []
  return plugins.some((p) => p === name || (Array.isArray(p) && p[0] === name))
}

/**
 * Files directly in ios/ or one folder down (ios/App/…), as the Xcode project keeps them.
 * @param {string} dir
 * @param {RegExp} name
 * @param {(at: string) => string[]} list
 */
function iosFiles(dir, name, list) {
  const ios = join(dir, 'ios')
  /** @type {string[]} */
  const found = []
  for (const entry of list(ios)) {
    if (name.test(entry)) found.push(join(ios, entry))
    else if (!entry.startsWith('.') && entry !== 'Pods' && entry !== 'build') for (const sub of list(join(ios, entry))) if (name.test(sub)) found.push(join(ios, entry, sub))
  }
  return found
}

/**
 * Checks for local and push notifications: expo-notifications, React Native Firebase messaging and Notifee.
 * Only what is installed is checked; an app without notifications gets nothing.
 * @param {Project} project
 * @param {{ sourceMentions: (dir: string, pattern: RegExp) => boolean, list: (at: string) => string[] }} tools
 * @returns {Check[]}
 */
export function notificationChecks(project, { sourceMentions, list }) {
  /** @type {Check[]} */
  const checks = []
  const expoNotifications = project.installed('expo-notifications')
  const messaging = project.installed('@react-native-firebase/messaging')
  const notifee = project.installed('@notifee/react-native')
  if (!expoNotifications && !messaging && !notifee) return checks
  const config = project.expo ? appConfig(project.dir) : null
  const nativeIos = project.ios && !(project.kind === 'expo')

  if (config?.found === 'dynamic')
    checks.push({ level: 'info', title: 'Notifications: app.config.js is not read', detail: 'The plugin and Firebase file checks below read app.json only.' })

  if (expoNotifications) {
    if (!project.installed('expo'))
      checks.push({ level: 'error', title: 'expo-notifications needs Expo modules', detail: 'It is an Expo module, also in bare React Native.', fix: 'npx install-expo-modules@latest' })

    if (sourceMentions(project.dir, /setNotificationChannelAsync|setUpNotificationChannels/)) checks.push({ level: 'ok', title: 'Notifications: an Android channel is created' })
    else
      checks.push({
        level: 'warn',
        title: 'Notifications: no Android channel is created',
        detail: 'Android 8+ shows notifications only in a channel, and Android 13+ shows the permission prompt only once one exists.',
        fix: "Call setUpNotificationChannels() from '@sarvika/drawingbook-react-native/notifications' at startup, or Notifications.setNotificationChannelAsync.",
      })

    if (sourceMentions(project.dir, /requestPermissionsAsync|askNotificationPermission/)) checks.push({ level: 'ok', title: 'Notifications: the app asks for permission' })
    else
      checks.push({
        level: 'warn',
        title: 'Notifications: permission is never asked',
        detail: 'iOS and Android 13+ show nothing until the person allows notifications.',
        fix: 'Call askNotificationPermission() when the person turns on something that notifies, not at first launch.',
      })

    if (config?.found === 'app.json' && !hasPlugin(config.expo, 'expo-notifications'))
      checks.push({
        level: 'info',
        title: "Notifications: the 'expo-notifications' plugin is not in app.json",
        detail: 'Without it Android draws the app icon, often a white square, in the status bar.',
        fix: `Add ["expo-notifications", { "icon": "./assets/notification-icon.png", "color": "#6040E0" }] to expo.plugins (the icon: white on transparent, 96×96).`,
      })
  }

  if (messaging) {
    const app = project.installed('@react-native-firebase/app')
    if (!app) checks.push({ level: 'error', title: '@react-native-firebase/messaging needs @react-native-firebase/app', fix: `npm install @react-native-firebase/app@${messaging}` })
    else if (app !== messaging)
      checks.push({ level: 'error', title: `@react-native-firebase/app ${app} and messaging ${messaging} differ`, detail: 'React Native Firebase packages must be the same version.', fix: `npm install @react-native-firebase/app@${messaging}` })

    // The Firebase config files.
    if (project.expo && project.kind === 'expo') {
      const android = config?.expo.android?.googleServicesFile
      const ios = config?.expo.ios?.googleServicesFile
      if (config?.found === 'app.json') {
        if (!android || !existsSync(join(project.dir, android)))
          checks.push({ level: 'error', title: 'Push: google-services.json is not set', detail: android ? `${android} does not exist.` : 'expo.android.googleServicesFile is empty.', fix: 'Download it from the Firebase console and set expo.android.googleServicesFile.' })
        if (!ios || !existsSync(join(project.dir, ios)))
          checks.push({ level: 'error', title: 'Push: GoogleService-Info.plist is not set', detail: ios ? `${ios} does not exist.` : 'expo.ios.googleServicesFile is empty.', fix: 'Download it from the Firebase console and set expo.ios.googleServicesFile.' })
        if (!hasPlugin(config.expo, '@react-native-firebase/app'))
          checks.push({ level: 'warn', title: "Push: the '@react-native-firebase/app' plugin is not in app.json", fix: 'Add "@react-native-firebase/app" to expo.plugins.' })
        const props = (config.expo.plugins ?? []).find((/** @type {unknown} */ p) => Array.isArray(p) && p[0] === 'expo-build-properties')
        if (props?.[1]?.ios?.useFrameworks !== 'static')
          checks.push({ level: 'warn', title: 'Push: iOS needs static frameworks for Firebase', fix: 'Add ["expo-build-properties", { "ios": { "useFrameworks": "static" } }] to expo.plugins.' })
      }
      checks.push({ level: 'info', title: 'Push needs a development build', detail: 'Expo Go does not include React Native Firebase.', fix: 'npx expo run:android, or eas build --profile development' })
    } else {
      if (project.android && !existsSync(join(project.dir, 'android', 'app', 'google-services.json')))
        checks.push({ level: 'error', title: 'Push: android/app/google-services.json is missing', fix: 'Download it from the Firebase console into android/app/.' })
      if (nativeIos && iosFiles(project.dir, /^GoogleService-Info\.plist$/, list).length === 0)
        checks.push({ level: 'error', title: 'Push: GoogleService-Info.plist is missing', fix: 'Download it from the Firebase console and add it to the Xcode app target.' })
    }

    if (nativeIos) {
      const entitlements = iosFiles(project.dir, /\.entitlements$/, list)
      if (!entitlements.some((f) => readFileSync(f, 'utf8').includes('aps-environment')))
        checks.push({ level: 'warn', title: 'Push: the iOS Push Notifications capability is off', detail: 'No .entitlements file has aps-environment.', fix: 'In Xcode: the app target > Signing & Capabilities > + Push Notifications.' })
      const plists = iosFiles(project.dir, /^Info\.plist$/, list)
      if (plists.length && !plists.some((f) => /remote-notification/.test(readFileSync(f, 'utf8'))))
        checks.push({ level: 'warn', title: 'Push: iOS background mode "Remote notifications" is off', detail: 'Data-only messages do not wake the app without it.', fix: 'In Xcode: + Background Modes > Remote notifications.' })
    }

    // Android 13+: expo-notifications brings the permission; Firebase messaging alone does not.
    if (!expoNotifications && project.android) {
      const manifest = join(project.dir, 'android', 'app', 'src', 'main', 'AndroidManifest.xml')
      if (existsSync(manifest) && !readFileSync(manifest, 'utf8').includes('android.permission.POST_NOTIFICATIONS'))
        checks.push({ level: 'warn', title: 'Push: POST_NOTIFICATIONS is not in AndroidManifest.xml', detail: 'Android 13+ shows no notifications without it.', fix: 'Add <uses-permission android:name="android.permission.POST_NOTIFICATIONS" /> and ask for it at runtime (PermissionsAndroid).' })
    }
  }

  if (notifee)
    checks.push({
      level: 'warn',
      title: `@notifee/react-native ${notifee}: no release since December 2024`,
      detail: 'Its last release is 9.1.8 (2024-12-20), and it is not tested with current React Native.',
      fix: 'expo-notifications covers local notifications and channels, also in bare apps (with Expo modules).',
    })

  return checks
}
