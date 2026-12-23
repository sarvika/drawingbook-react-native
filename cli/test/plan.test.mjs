// @ts-check
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { applyPlan } from '../lib/apply.mjs'
import { makePlan } from '../lib/plan.mjs'
import { readProject } from '../lib/project.mjs'
import { bareApp, expoApp } from './fixture.mjs'

const ALL = { nav: true, gestures: true, keyboard: true, fonts: true }
const NONE = { nav: false, gestures: false, keyboard: false, fonts: false }

/** @param {string} dir */
const project = (dir) => {
  const p = readProject(dir)
  assert.ok(p)
  return p
}

test('Expo: native packages go through expo install, the library through the package manager', () => {
  const plan = makePlan(project(expoApp()), { features: ALL, libraryVersion: '0.1.0' })
  assert.deepEqual(plan.errors, [])
  assert.deepEqual(plan.commands, [
    ['npm', 'install', '@sarvika/drawingbook-react-native@^0.1.0'],
    [
      'npx', 'expo', 'install',
      'react-native-safe-area-context', '@react-navigation/native', '@react-navigation/native-stack', 'react-native-screens',
      'react-native-gesture-handler', 'react-native-reanimated', 'react-native-worklets', 'react-native-keyboard-controller',
      'expo-font', '@expo-google-fonts/geist', '@expo-google-fonts/geist-mono',
    ],
  ])
  // Expo's Babel preset adds the worklets plugin: no patch.
  assert.equal(plan.files.some((f) => f.action === 'patch'), false)
  assert.deepEqual(plan.files.map((f) => [f.path, f.action]), [
    ['src/drawingbook/Providers.tsx', 'create'],
    ['src/screens/WelcomeScreen.tsx', 'create'],
    ['src/navigation/RootNavigator.tsx', 'create'],
  ])
  // An existing app's root is not rewritten: it is a manual step.
  assert.match(plan.manual.join('\n'), /Wrap your root component \(App\.tsx\) in Providers/)
})

test('bare: versions come from the matrix row, the Babel config is patched, pods and rebuild are manual', () => {
  const plan = makePlan(project(bareApp()), { features: { ...NONE, gestures: true }, libraryVersion: '0.1.0' })
  assert.deepEqual(plan.errors, [])
  assert.deepEqual(plan.commands, [
    [
      'yarn', 'add', '@sarvika/drawingbook-react-native@^0.1.0', 'react-native-safe-area-context@~5.11.1',
      'react-native-gesture-handler@~3.3.0', 'react-native-reanimated@4.7.1', 'react-native-worklets@0.13.3',
    ],
  ])
  const babel = plan.files.find((f) => f.path === 'babel.config.js')
  assert.equal(babel?.action, 'patch')
  assert.match(babel?.content ?? '', /plugins: \['react-native-worklets\/plugin'\]/)
  assert.match(plan.manual.join('\n'), /pod install/)
  assert.match(plan.manual.join('\n'), /Rebuild the app/)
})

test('bare: fonts become a manual step', () => {
  const plan = makePlan(project(bareApp()), { features: { ...NONE, fonts: true }, libraryVersion: '0.1.0' })
  assert.equal(plan.features.fonts, false)
  assert.match(plan.manual.join('\n'), /react-native-asset/)
})

test('bare: a React Native version outside the matrix stops, unless --latest', () => {
  const dir = bareApp({ dependencies: { 'react-native': '0.89.0' }, installed: { 'react-native': '0.89.0' } })
  const stopped = makePlan(project(dir), { features: NONE, libraryVersion: '0.1.0' })
  assert.match(stopped.errors.join('\n'), /0\.89 is not in the tested matrix/)
  const latest = makePlan(project(dir), { features: NONE, latest: true, libraryVersion: '0.1.0' })
  assert.deepEqual(latest.errors, [])
  assert.deepEqual(latest.commands, [['yarn', 'add', '@sarvika/drawingbook-react-native@^0.1.0', 'react-native-safe-area-context']])
})

test('React Native older than the library supports is an error', () => {
  const dir = bareApp({ dependencies: { 'react-native': '0.78.2', react: '19.0.0' }, installed: { 'react-native': '0.78.2', react: '19.0.0' } })
  assert.match(makePlan(project(dir), { features: NONE, latest: true, libraryVersion: '0.1.0' }).errors.join('\n'), /needs React Native >=0\.79/)
})

test('React Native 0.79 uses Reanimated 3 and its own Babel plugin', () => {
  const dir = bareApp({ dependencies: { 'react-native': '0.79.6', react: '19.0.0' }, installed: { 'react-native': '0.79.6', react: '19.0.0' } })
  const plan = makePlan(project(dir), { features: { ...NONE, gestures: true }, libraryVersion: '0.1.0' })
  assert.deepEqual(plan.errors, [])
  assert.ok(plan.installs.some((i) => i.spec === 'react-native-reanimated@~3.17.4'))
  assert.equal(plan.installs.some((i) => i.name === 'react-native-worklets'), false)
  assert.match(plan.files.find((f) => f.path === 'babel.config.js')?.content ?? '', /react-native-reanimated\/plugin/)
})

test('Reanimated 4 with the New Architecture off is an error', () => {
  const dir = bareApp({
    dependencies: { 'react-native': '0.81.5' },
    installed: { 'react-native': '0.81.5' },
    files: { 'android/gradle.properties': 'newArchEnabled=false\n' },
  })
  assert.match(makePlan(project(dir), { features: { ...NONE, gestures: true }, libraryVersion: '0.1.0' }).errors.join('\n'), /New Architecture/)
})

test('keyboard brings gestures with it', () => {
  const plan = makePlan(project(bareApp()), { features: { ...NONE, keyboard: true }, libraryVersion: '0.1.0' })
  assert.equal(plan.features.gestures, true)
  assert.ok(plan.installs.some((i) => i.name === 'react-native-reanimated'))
  assert.ok(plan.installs.some((i) => i.spec === 'react-native-keyboard-controller@1.22.7'))
})

test('installed packages are kept, with a warning when off the tested version', () => {
  const dir = bareApp({
    dependencies: { 'react-native-safe-area-context': '5.4.0', '@react-navigation/native': '^7.0.0' },
    installed: { 'react-native-safe-area-context': '5.4.0', '@react-navigation/native': '7.5.5' },
  })
  const plan = makePlan(project(dir), { features: { ...NONE, nav: true }, libraryVersion: '0.1.0' })
  assert.deepEqual(plan.present.map((p) => p.name), ['react-native-safe-area-context', '@react-navigation/native'])
  assert.match(plan.warnings.join('\n'), /react-native-safe-area-context is 5\.4\.0; the tested version for React Native 0\.88 is ~5\.11\.1/)
  assert.equal(plan.installs.some((i) => i.name === 'react-native-safe-area-context'), false)
})

test('Expo Router: no React Navigation, and the layout is a manual step', () => {
  const dir = expoApp({ dependencies: { 'expo-router': '~6.0.0' }, files: { 'app/_layout.tsx': 'export default function L() { return null }\n' } })
  const plan = makePlan(project(dir), { features: { ...NONE, nav: true }, libraryVersion: '0.1.0' })
  assert.equal(plan.features.nav, false)
  assert.equal(plan.installs.some((i) => i.name.startsWith('@react-navigation')), false)
  assert.equal(plan.files.some((f) => f.path.includes('RootNavigator') || f.path.includes('WelcomeScreen')), false)
  assert.match(plan.manual.join('\n'), /from '\.\.\/src\/drawingbook\/Providers'/)
})

test("the app's own files are kept; identical ones are left alone", () => {
  const dir = expoApp({ files: { 'src/drawingbook/Providers.tsx': '// mine\n' } })
  const plan = makePlan(project(dir), { features: NONE, libraryVersion: '0.1.0' })
  assert.equal(plan.files.find((f) => f.path === 'src/drawingbook/Providers.tsx')?.action, 'keep')
  assert.match(plan.warnings.join('\n'), /already exists and was left as is/)
})

test('JavaScript apps get .jsx files without types', () => {
  const dir = expoApp()
  const plan = makePlan({ ...project(dir), typescript: false }, { features: { ...NONE, nav: true }, libraryVersion: '0.1.0' })
  const nav = plan.files.find((f) => f.path === 'src/navigation/RootNavigator.jsx')
  assert.ok(nav)
  assert.doesNotMatch(nav.content, /RootStackParamList|: \{ children/)
})

test('--from installs the library from a tarball or a version', () => {
  const a = makePlan(project(expoApp()), { features: NONE, from: '../drawingbook.tgz', libraryVersion: '0.1.0' })
  assert.equal(a.installs[0]?.spec, '../drawingbook.tgz')
  const b = makePlan(project(expoApp()), { features: NONE, from: '0.2.0', libraryVersion: '0.1.0' })
  assert.equal(b.installs[0]?.spec, '@sarvika/drawingbook-react-native@0.2.0')
})

test('a new app gets its root component replaced, with a backup', () => {
  const dir = expoApp()
  const plan = makePlan(project(dir), { features: { ...NONE, nav: true }, isNew: true, libraryVersion: '0.1.0' })
  /** @type {string[][]} */
  const ran = []
  const result = applyPlan(plan, dir, { runner: (cmd) => (ran.push(cmd), 0) })
  assert.deepEqual(ran, plan.commands)
  assert.deepEqual(result.backups, ['App.tsx.drawingbook-backup'])
  const app = readFileSync(join(dir, 'App.tsx'), 'utf8')
  assert.match(app, /import \{ Providers \} from '\.\/src\/drawingbook\/Providers'/)
  assert.match(app, /<RootNavigator \/>/)
  assert.ok(existsSync(join(dir, 'src/navigation/RootNavigator.tsx')))
})

test('a failed install changes no files', () => {
  const dir = bareApp()
  const plan = makePlan(project(dir), { features: { ...NONE, gestures: true }, libraryVersion: '0.1.0' })
  const before = readFileSync(join(dir, 'babel.config.js'), 'utf8')
  assert.throws(() => applyPlan(plan, dir, { runner: () => 1 }), /failed \(exit code 1\)\. No files were changed/)
  assert.equal(readFileSync(join(dir, 'babel.config.js'), 'utf8'), before)
  assert.equal(existsSync(join(dir, 'src')), false)
})

test("files the CLI wrote earlier and nobody changed are updated; the root then renders the navigator", () => {
  const dir = expoApp()
  const first = makePlan(project(dir), { features: NONE, isNew: true, libraryVersion: '0.1.0' })
  applyPlan(first, dir, { skipInstall: true })
  const second = makePlan(project(dir), { features: { ...NONE, nav: true, fonts: true }, libraryVersion: '0.1.0' })
  assert.deepEqual(second.files.map((f) => [f.path, f.action]), [
    ['src/drawingbook/Providers.tsx', 'replace'],
    ['src/screens/WelcomeScreen.tsx', 'replace'],
    ['src/navigation/RootNavigator.tsx', 'create'],
    ['App.tsx', 'replace'],
  ])
  assert.equal(second.manual.some((m) => m.includes('Providers')), false)
  applyPlan(second, dir, { skipInstall: true })
  assert.match(readFileSync(join(dir, 'App.tsx'), 'utf8'), /<RootNavigator \/>/)
  assert.match(readFileSync(join(dir, 'src/drawingbook/Providers.tsx'), 'utf8'), /useFonts/)
})

test('a root that already uses Providers only gets the navigator step', () => {
  const dir = expoApp({
    files: { 'App.tsx': "import { Providers } from './src/drawingbook/Providers'\nexport default function App() {\n  return <Providers>{null}</Providers>\n}\n" },
  })
  const plan = makePlan(project(dir), { features: { ...NONE, nav: true }, libraryVersion: '0.1.0' })
  assert.equal(plan.files.some((f) => f.path === 'App.tsx'), false)
  assert.equal(plan.manual.length, 2)
  assert.match(plan.manual[0] ?? '', /^Render the navigator inside Providers in App\.tsx/)
})
