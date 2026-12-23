// @ts-check
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { diagnose } from '../lib/doctor.mjs'
import { readProject } from '../lib/project.mjs'
import { bareApp, expoApp } from './fixture.mjs'

const LIB = '@sarvika/drawingbook-react-native'
const libInstalled = { [LIB]: { version: '0.1.0', peerDependencies: { react: '>=19', 'react-native': '>=0.79' } } }

/** @param {string} dir */
function run(dir) {
  const p = readProject(dir)
  assert.ok(p)
  const checks = diagnose(p)
  return {
    checks,
    errors: checks.filter((c) => c.level === 'error').map((c) => c.title),
    warnings: checks.filter((c) => c.level === 'warn').map((c) => c.title),
  }
}

test('a set-up Expo app has no errors or warnings', () => {
  const r = run(
    expoApp({
      dependencies: { [LIB]: '^0.1.0', '@expo-google-fonts/geist': '^0.4.2' },
      installed: {
        ...libInstalled,
        '@expo-google-fonts/geist': '0.4.2',
        'react-native-gesture-handler': '3.3.0',
        'react-native-reanimated': { version: '4.7.1', peerDependencies: { react: '*', 'react-native': '0.86 - 0.88', 'react-native-worklets': '0.13.x' } },
        'react-native-worklets': { version: '0.13.3', peerDependencies: { 'react-native': '0.86 - 0.88' } },
      },
      files: { 'src/drawingbook/Providers.tsx': '<GestureHandlerRootView style={{ flex: 1 }}>' },
    }),
  )
  assert.deepEqual(r.errors, [])
  assert.deepEqual(r.warnings, [])
})

test('reports a peer range the installed React Native is outside of', () => {
  const r = run(
    expoApp({
      installed: {
        'react-native-reanimated': { version: '4.8.1', peerDependencies: { 'react-native': '0.87 - 0.89', 'react-native-worklets': '0.14.x' } },
        'react-native-worklets': { version: '0.13.3', peerDependencies: { 'react-native': '0.86 - 0.88' } },
      },
    }),
  )
  assert.ok(r.errors.includes('react-native-reanimated 4.8.1 does not support react-native-worklets 0.13.3'))
  assert.ok(r.warnings.includes('react-native-reanimated 4.8.1 is not the tested version'))
})

test('reports a missing required peer', () => {
  const r = run(expoApp({ installed: { 'react-native-reanimated': { version: '4.7.1', peerDependencies: { 'react-native-worklets': '0.13.x' } } } }))
  assert.ok(r.errors.includes('react-native-reanimated needs react-native-worklets'))
})

test('bare: a missing Babel plugin, a missing root view and stale pods', () => {
  const r = run(
    bareApp({
      installed: { 'react-native-gesture-handler': '3.3.0', 'react-native-reanimated': '4.7.1', 'react-native-worklets': '0.13.3' },
      files: { 'ios/Podfile.lock': 'PODS:\n  - RNGestureHandler (3.3.0)\n' },
    }),
  )
  assert.ok(r.errors.includes("Babel: 'react-native-worklets/plugin' is missing"))
  assert.ok(r.warnings.includes('No GestureHandlerRootView found'))
  assert.ok(r.warnings.includes('iOS pods are out of date: react-native-reanimated, react-native-worklets'))
})

test('bare: a configured app passes the Babel and pod checks', () => {
  const r = run(
    bareApp({
      installed: { 'react-native-reanimated': '4.7.1', 'react-native-worklets': '0.13.3' },
      files: {
        'babel.config.js': "module.exports = { presets: ['module:@react-native/babel-preset'], plugins: ['react-native-worklets/plugin'] }",
        'ios/Podfile.lock': 'PODS:\n  - RNReanimated (4.7.1)\n  - RNWorklets (0.13.3)\n',
      },
    }),
  )
  assert.equal(r.errors.length, 0)
  assert.ok(r.checks.some((c) => c.title === "Babel: 'react-native-worklets/plugin' is set"))
  assert.ok(r.checks.some((c) => c.title === 'iOS pods include the native packages'))
})

test('reports a second copy of React', () => {
  const r = run(expoApp({ installed: { ...libInstalled, [`${LIB}/node_modules/react`]: '19.2.0' } }))
  assert.ok(r.errors.includes('A second copy of react'))
})

test('React Native below the library floor is an error', () => {
  const r = run(bareApp({ installed: { ...libInstalled, 'react-native': '0.78.2' }, dependencies: { 'react-native': '0.78.2' } }))
  assert.ok(r.errors.includes('React Native 0.78.2 is too old'))
  assert.ok(r.errors.includes('@sarvika/drawingbook-react-native 0.1.0 does not support react-native 0.78.2'))
  assert.ok(r.warnings.includes('React Native 0.78 is not in the tested matrix'))
})
