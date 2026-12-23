// @ts-check
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after } from 'node:test'

/** @type {string[]} */
const made = []
after(() => {
  for (const dir of made) rmSync(dir, { recursive: true, force: true })
})

/**
 * @typedef {object} FixtureOptions
 * @property {Record<string, string>} [dependencies]  Declared in package.json.
 * @property {Record<string, string | { version: string, peerDependencies?: Record<string, string>, peerDependenciesMeta?: Record<string, { optional?: boolean }> }>} [installed]  Written to node_modules.
 * @property {Record<string, string>} [files]  Any other files, by path.
 * @property {Record<string, unknown>} [pkg]  More package.json fields.
 */

/**
 * A throwaway app folder: package.json, a fake node_modules and any files. Removed when the test file ends.
 * @param {FixtureOptions} options
 */
export function fixture(options = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'drawingbook-cli-'))
  made.push(dir)
  /** @param {string} rel @param {string} content */
  const write = (rel, content) => {
    const abs = join(dir, rel)
    mkdirSync(dirname(abs), { recursive: true })
    writeFileSync(abs, content)
  }
  write('package.json', JSON.stringify({ name: 'app', version: '1.0.0', ...options.pkg, dependencies: options.dependencies ?? {} }, null, 2))
  for (const [name, meta] of Object.entries(options.installed ?? {})) {
    const json = typeof meta === 'string' ? { name, version: meta } : { name, ...meta }
    write(`node_modules/${name}/package.json`, JSON.stringify(json))
  }
  for (const [rel, content] of Object.entries(options.files ?? {})) write(rel, content)
  return dir
}

/** An Expo SDK 58 app as create-expo-app's blank-typescript template makes it, installed. */
export function expoApp(/** @type {FixtureOptions} */ extra = {}) {
  return fixture({
    dependencies: { expo: '~58.1.4', react: '19.3.0', 'react-native': '0.88.2', ...extra.dependencies },
    installed: { expo: '58.1.4', react: '19.3.0', 'react-native': '0.88.2', ...extra.installed },
    files: {
      'tsconfig.json': '{ "extends": "expo/tsconfig.base" }',
      'App.tsx': "export default function App() {\n  return null\n}\n",
      'package-lock.json': '{}',
      ...extra.files,
    },
    pkg: extra.pkg,
  })
}

/** A bare React Native 0.88 app as the community CLI's template makes it, installed. */
export function bareApp(/** @type {FixtureOptions} */ extra = {}) {
  return fixture({
    dependencies: { react: '19.3.0', 'react-native': '0.88.2', ...extra.dependencies },
    installed: { react: '19.3.0', 'react-native': '0.88.2', ...extra.installed },
    files: {
      'tsconfig.json': '{ "extends": "@react-native/typescript-config" }',
      'App.tsx': "function App() {\n  return null\n}\n\nexport default App\n",
      'babel.config.js': "module.exports = {\n  presets: ['module:@react-native/babel-preset'],\n};\n",
      'ios/Podfile': '',
      'android/gradle.properties': 'newArchEnabled=true\n',
      'yarn.lock': '',
      ...extra.files,
    },
    pkg: extra.pkg,
  })
}

/** Collects what a command prints. */
export function capture() {
  /** @type {string[]} */
  const lines = []
  return {
    lines,
    text: () => lines.join('\n'),
    out: { log: (/** @type {string} */ l = '') => lines.push(l), error: (/** @type {string} */ l = '') => lines.push(l) },
  }
}
