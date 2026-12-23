// @ts-check
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { compare, format, parse } from './semver.mjs'

/** @typedef {'npm' | 'yarn' | 'pnpm' | 'bun'} PackageManager */
/** @typedef {'expo' | 'expo-prebuild' | 'bare'} ProjectKind */

/**
 * @typedef {object} PackageJson
 * @property {string} [name]
 * @property {string} [version]
 * @property {string} [main]
 * @property {string} [packageManager]
 * @property {Record<string, string>} [dependencies]
 * @property {Record<string, string>} [devDependencies]
 * @property {Record<string, string>} [peerDependencies]
 * @property {Record<string, { optional?: boolean }>} [peerDependenciesMeta]
 */

/**
 * What the CLI knows about an app.
 * @typedef {object} Project
 * @property {string} dir
 * @property {PackageJson} pkg
 * @property {ProjectKind} kind
 * @property {boolean} expo
 * @property {boolean} router  Uses Expo Router (files in app/), which brings its own navigation.
 * @property {PackageManager} packageManager
 * @property {boolean} typescript
 * @property {string | null} entry  The app's root component file, relative to dir.
 * @property {string | null} babelConfig
 * @property {boolean} ios
 * @property {boolean} android
 * @property {{ value: boolean | null, source: string }} newArch
 * @property {(name: string) => string | null} declared  The range package.json asks for.
 * @property {(name: string) => string | null} installed  The version in node_modules.
 * @property {(name: string) => string | null} version  Installed, or else the lowest version the declared range allows.
 * @property {(name: string) => PackageJson | null} manifest  The package.json of an installed package.
 */

/**
 * @param {string} file
 * @returns {any}
 */
export function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

/**
 * The package.json of an installed package, looked up from dir the way Node resolves it (parent folders too, so
 * hoisted packages in a monorepo are found).
 * @param {string} dir
 * @param {string} name
 * @returns {{ file: string, json: PackageJson } | null}
 */
export function findPackage(dir, name) {
  let at = resolve(dir)
  for (;;) {
    const file = join(at, 'node_modules', name, 'package.json')
    if (existsSync(file)) {
      const json = readJson(file)
      if (json) return { file, json }
    }
    const up = dirname(at)
    if (up === at) return null
    at = up
  }
}

/**
 * @param {string} dir
 * @param {PackageJson} pkg
 * @returns {PackageManager}
 */
function detectPackageManager(dir, pkg) {
  const field = pkg.packageManager?.split('@')[0]
  if (field === 'yarn' || field === 'pnpm' || field === 'bun' || field === 'npm') return field
  let at = resolve(dir)
  for (;;) {
    if (existsSync(join(at, 'bun.lockb')) || existsSync(join(at, 'bun.lock'))) return 'bun'
    if (existsSync(join(at, 'pnpm-lock.yaml'))) return 'pnpm'
    if (existsSync(join(at, 'yarn.lock'))) return 'yarn'
    if (existsSync(join(at, 'package-lock.json'))) return 'npm'
    const up = dirname(at)
    if (up === at) break
    at = up
  }
  const agent = process.env.npm_config_user_agent ?? ''
  if (agent.startsWith('yarn')) return 'yarn'
  if (agent.startsWith('pnpm')) return 'pnpm'
  if (agent.startsWith('bun')) return 'bun'
  return 'npm'
}

/**
 * @param {string} dir
 * @param {string[]} names
 */
function first(dir, names) {
  return names.find((n) => existsSync(join(dir, n))) ?? null
}

/**
 * Reads the app in dir. Null when there is no package.json or it is not a React Native app.
 * @param {string} dir
 * @returns {Project | null}
 */
export function readProject(dir) {
  const root = resolve(dir)
  /** @type {PackageJson | null} */
  const pkg = readJson(join(root, 'package.json'))
  if (!pkg) return null
  const deps = { ...pkg.devDependencies, ...pkg.dependencies }
  if (!deps['react-native'] && !deps.expo) return null

  const expo = Boolean(deps.expo)
  const ios = existsSync(join(root, 'ios'))
  const android = existsSync(join(root, 'android'))
  const router = Boolean(deps['expo-router']) || pkg.main === 'expo-router/entry'
  const kind = expo ? (ios || android ? 'expo-prebuild' : 'expo') : 'bare'

  /** @param {string} name */
  const declared = (name) => deps[name] ?? null
  /** @param {string} name */
  const manifest = (name) => findPackage(root, name)?.json ?? null
  /** @param {string} name */
  const installed = (name) => manifest(name)?.version ?? null
  /** @param {string} name */
  const version = (name) => {
    const v = installed(name)
    if (v) return v
    const range = declared(name)
    const p = parse(range)
    return p && !/^(file:|link:|git|http|workspace:)/.test(range ?? '') ? format(p) : null
  }

  const entry = router
    ? first(root, ['app/_layout.tsx', 'app/_layout.jsx', 'app/_layout.js', 'src/app/_layout.tsx', 'src/app/_layout.jsx', 'src/app/_layout.js'])
    : first(root, ['App.tsx', 'App.jsx', 'App.js', 'src/App.tsx', 'src/App.jsx', 'src/App.js'])

  return {
    dir: root,
    pkg,
    kind,
    expo,
    router,
    packageManager: detectPackageManager(root, pkg),
    typescript: existsSync(join(root, 'tsconfig.json')),
    entry,
    babelConfig: first(root, ['babel.config.js', 'babel.config.cjs', 'babel.config.mjs', '.babelrc', '.babelrc.js', 'babel.config.json']),
    ios,
    android,
    newArch: newArchitecture(root, expo, version('react-native')),
    declared,
    installed,
    version,
    manifest,
  }
}

/**
 * Whether the New Architecture is on. React Native 0.82 removed the old one, so from there it is always on.
 * @param {string} root
 * @param {boolean} expo
 * @param {string | null} rn
 * @returns {{ value: boolean | null, source: string }}
 */
function newArchitecture(root, expo, rn) {
  const v = parse(rn)
  if (v && compare(v, [0, 82, 0]) >= 0) return { value: true, source: 'always on from React Native 0.82' }
  const gradle = join(root, 'android', 'gradle.properties')
  if (existsSync(gradle)) {
    const m = readFileSync(gradle, 'utf8').match(/^\s*newArchEnabled\s*=\s*(\w+)/m)
    if (m) return { value: m[1] === 'true', source: 'android/gradle.properties' }
  }
  if (expo) {
    const app = readJson(join(root, 'app.json'))
    const flag = app?.expo?.newArchEnabled
    if (typeof flag === 'boolean') return { value: flag, source: 'app.json' }
    // On by default from SDK 53 (React Native 0.79), which is the lowest the library supports.
    return { value: true, source: 'Expo default' }
  }
  return { value: null, source: 'not set' }
}
