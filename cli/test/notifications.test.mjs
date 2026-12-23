// @ts-check
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { diagnose } from '../lib/doctor.mjs'
import { readProject } from '../lib/project.mjs'
import { bareApp, expoApp } from './fixture.mjs'

/** @param {string} dir */
function run(dir) {
  const p = readProject(dir)
  assert.ok(p)
  const checks = diagnose(p)
  const by = (/** @type {string} */ level) => checks.filter((c) => c.level === level).map((c) => c.title)
  return { checks, errors: by('error'), warnings: by('warn'), infos: by('info'), oks: by('ok') }
}

test('an app without notifications gets no notification checks', () => {
  const r = run(expoApp())
  assert.ok(!r.checks.some((c) => /notification|push/i.test(c.title)))
})

test('expo-notifications without a channel, a permission request or the plugin', () => {
  const r = run(expoApp({ installed: { 'expo-notifications': '58.1.12' }, files: { 'app.json': JSON.stringify({ expo: { name: 'app' } }) } }))
  assert.ok(r.warnings.includes('Notifications: no Android channel is created'))
  assert.ok(r.warnings.includes('Notifications: permission is never asked'))
  assert.ok(r.infos.includes("Notifications: the 'expo-notifications' plugin is not in app.json"))
})

test('expo-notifications set up through the library helpers passes', () => {
  const r = run(
    expoApp({
      installed: { 'expo-notifications': '58.1.12' },
      files: {
        'app.json': JSON.stringify({ expo: { plugins: [['expo-notifications', { color: '#6040E0' }]] } }),
        'src/notify.ts': "setUpNotificationChannels([{ id: 'reminders', name: 'Reminders' }])\nawait askNotificationPermission()",
      },
    }),
  )
  assert.ok(r.oks.includes('Notifications: an Android channel is created'))
  assert.ok(r.oks.includes('Notifications: the app asks for permission'))
  assert.ok(!r.checks.some((c) => c.level !== 'ok' && /^Notifications:/.test(c.title)))
})

test('bare: expo-notifications without Expo modules is an error', () => {
  const r = run(bareApp({ installed: { 'expo-notifications': '58.1.12' } }))
  assert.ok(r.errors.includes('expo-notifications needs Expo modules'))
})

test('Expo with Firebase messaging: versions, config files, plugins and Expo Go', () => {
  const r = run(
    expoApp({
      installed: { '@react-native-firebase/messaging': '23.4.0', '@react-native-firebase/app': '23.3.0' },
      files: { 'app.json': JSON.stringify({ expo: { android: { googleServicesFile: './google-services.json' } } }) },
    }),
  )
  assert.ok(r.errors.includes('@react-native-firebase/app 23.3.0 and messaging 23.4.0 differ'))
  assert.ok(r.errors.includes('Push: google-services.json is not set'))
  assert.ok(r.errors.includes('Push: GoogleService-Info.plist is not set'))
  assert.ok(r.warnings.includes("Push: the '@react-native-firebase/app' plugin is not in app.json"))
  assert.ok(r.warnings.includes('Push: iOS needs static frameworks for Firebase'))
  assert.ok(r.infos.includes('Push needs a development build'))
})

test('Expo with Firebase messaging set up passes', () => {
  const r = run(
    expoApp({
      installed: { '@react-native-firebase/messaging': '23.4.0', '@react-native-firebase/app': '23.4.0' },
      files: {
        'google-services.json': '{}',
        'GoogleService-Info.plist': '<plist/>',
        'app.json': JSON.stringify({
          expo: {
            android: { googleServicesFile: './google-services.json' },
            ios: { googleServicesFile: './GoogleService-Info.plist' },
            plugins: ['@react-native-firebase/app', ['expo-build-properties', { ios: { useFrameworks: 'static' } }]],
          },
        }),
      },
    }),
  )
  assert.deepEqual(r.errors, [])
  assert.ok(!r.warnings.some((w) => w.startsWith('Push')))
})

test('bare with Firebase messaging: files, capability, background mode and Android 13 permission', () => {
  const r = run(
    bareApp({
      installed: { '@react-native-firebase/messaging': '23.4.0', '@react-native-firebase/app': '23.4.0' },
      files: {
        'android/app/src/main/AndroidManifest.xml': '<manifest><uses-permission android:name="android.permission.INTERNET" /></manifest>',
        'ios/App/Info.plist': '<plist><dict></dict></plist>',
        'ios/App/App.entitlements': '<plist><dict></dict></plist>',
      },
    }),
  )
  assert.ok(r.errors.includes('Push: android/app/google-services.json is missing'))
  assert.ok(r.errors.includes('Push: GoogleService-Info.plist is missing'))
  assert.ok(r.warnings.includes('Push: the iOS Push Notifications capability is off'))
  assert.ok(r.warnings.includes('Push: iOS background mode "Remote notifications" is off'))
  assert.ok(r.warnings.includes('Push: POST_NOTIFICATIONS is not in AndroidManifest.xml'))
})

test('bare with Firebase messaging set up passes', () => {
  const r = run(
    bareApp({
      installed: { '@react-native-firebase/messaging': '23.4.0', '@react-native-firebase/app': '23.4.0' },
      files: {
        'android/app/google-services.json': '{}',
        'android/app/src/main/AndroidManifest.xml': '<manifest><uses-permission android:name="android.permission.POST_NOTIFICATIONS" /></manifest>',
        'ios/App/GoogleService-Info.plist': '<plist/>',
        'ios/App/Info.plist': '<key>UIBackgroundModes</key><array><string>remote-notification</string></array>',
        'ios/App/App.entitlements': '<key>aps-environment</key><string>development</string>',
      },
    }),
  )
  assert.ok(!r.checks.some((c) => (c.level === 'error' || c.level === 'warn') && c.title.startsWith('Push')))
})

test('Notifee is reported as unmaintained', () => {
  const r = run(bareApp({ installed: { '@notifee/react-native': '9.1.8' } }))
  assert.ok(r.warnings.includes('@notifee/react-native 9.1.8: no release since December 2024'))
})

test('app.config.js is reported as not read', () => {
  const r = run(expoApp({ installed: { 'expo-notifications': '58.1.12' }, files: { 'app.config.js': 'module.exports = {}' } }))
  assert.ok(r.infos.includes('Notifications: app.config.js is not read'))
})
