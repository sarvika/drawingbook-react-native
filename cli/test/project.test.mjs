// @ts-check
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readProject } from '../lib/project.mjs'
import { bareApp, expoApp, fixture } from './fixture.mjs'

test('reads an Expo app', () => {
  const p = readProject(expoApp())
  assert.ok(p)
  assert.equal(p.kind, 'expo')
  assert.equal(p.expo, true)
  assert.equal(p.router, false)
  assert.equal(p.packageManager, 'npm')
  assert.equal(p.typescript, true)
  assert.equal(p.entry, 'App.tsx')
  assert.equal(p.version('react-native'), '0.88.2')
  assert.deepEqual(p.newArch, { value: true, source: 'always on from React Native 0.82' })
})

test('reads a bare app', () => {
  const p = readProject(bareApp())
  assert.ok(p)
  assert.equal(p.kind, 'bare')
  assert.equal(p.packageManager, 'yarn')
  assert.equal(p.babelConfig, 'babel.config.js')
  assert.equal(p.ios, true)
})

test('tells Expo with native folders and Expo Router apart', () => {
  const p = readProject(expoApp({ dependencies: { 'expo-router': '~6.0.0' }, files: { 'ios/Podfile': '', 'app/_layout.tsx': '' } }))
  assert.equal(p?.kind, 'expo-prebuild')
  assert.equal(p?.router, true)
  assert.equal(p?.entry, 'app/_layout.tsx')
})

test('falls back to the declared range when nothing is installed', () => {
  const p = readProject(fixture({ dependencies: { 'react-native': '^0.85.0' } }))
  assert.equal(p?.installed('react-native'), null)
  assert.equal(p?.version('react-native'), '0.85.0')
})

test('reads the New Architecture flag before React Native 0.82', () => {
  const dir = bareApp({ dependencies: { 'react-native': '0.79.6' }, installed: { 'react-native': '0.79.6' }, files: { 'android/gradle.properties': 'newArchEnabled=false\n' } })
  assert.deepEqual(readProject(dir)?.newArch, { value: false, source: 'android/gradle.properties' })
})

test('is null outside a React Native app', () => {
  assert.equal(readProject(fixture({ dependencies: { react: '19.3.0' } })), null)
  assert.equal(readProject('/nonexistent-folder'), null)
})
