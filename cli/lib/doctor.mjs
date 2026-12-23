// @ts-check
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { hasWorkletsPlugin } from './babel.mjs'
import { compat, rowFor, testedVersion } from './compat.mjs'
import { notificationChecks } from './notifications.mjs'
import { minor, parse, satisfies } from './semver.mjs'
import { LIBRARY } from './templates.mjs'

/** @typedef {import('./project.mjs').Project} Project */

/**
 * @typedef {object} Check
 * @property {'ok' | 'warn' | 'error' | 'info'} level
 * @property {string} title
 * @property {string} [detail]
 * @property {string} [fix]  A command or change that fixes it.
 */

/** The packages the CLI sets up, with the name of their iOS pod. */
export const NATIVE = /** @type {const} */ ({
  'react-native-safe-area-context': 'react-native-safe-area-context',
  'react-native-screens': 'RNScreens',
  'react-native-gesture-handler': 'RNGestureHandler',
  'react-native-reanimated': 'RNReanimated',
  'react-native-worklets': 'RNWorklets',
  'react-native-keyboard-controller': 'react-native-keyboard-controller',
})

const WATCHED = [...Object.keys(NATIVE), '@react-navigation/native', '@react-navigation/native-stack', LIBRARY]

/**
 * Checks an app's setup. Reads only; changes nothing.
 * @param {Project} project
 * @returns {Check[]}
 */
export function diagnose(project) {
  /** @type {Check[]} */
  const checks = []
  const rn = project.version('react-native')
  const react = project.version('react')
  const row = rowFor(rn)
  const expoVersion = project.version('expo')

  // Node.
  const node = parse(process.versions.node)
  if (node && node[0] < 18) checks.push({ level: 'error', title: `Node ${process.versions.node}`, detail: 'The CLI and Metro need Node 18 or later.' })

  // The app.
  const kind = { expo: 'Expo (managed)', 'expo-prebuild': 'Expo with native folders (prebuild)', bare: 'React Native (bare)' }[project.kind]
  checks.push({
    level: 'info',
    title: `${kind}${project.router ? ', Expo Router' : ''}`,
    detail: [
      `React Native ${rn ?? 'unknown'}`,
      `React ${react ?? 'unknown'}`,
      expoVersion ? `Expo SDK ${parse(expoVersion)?.[0]}` : null,
      project.packageManager,
      project.typescript ? 'TypeScript' : 'JavaScript',
    ]
      .filter(Boolean)
      .join(' · '),
  })
  if (!rn) {
    checks.push({ level: 'error', title: 'react-native is not installed', fix: installCommand(project) })
    return checks
  }

  // The library and its peers.
  const lib = project.installed(LIBRARY)
  if (!lib) checks.push({ level: 'warn', title: 'Drawing Book is not installed', fix: 'npx @sarvika/drawingbook-react-native add' })
  else checks.push({ level: 'ok', title: `Drawing Book ${lib}` })
  if (satisfies(rn, compat.library['react-native']) === false)
    checks.push({ level: 'error', title: `React Native ${rn} is too old`, detail: `Drawing Book needs ${compat.library['react-native']}.` })
  if (react && satisfies(react, compat.library.react) === false)
    checks.push({ level: 'error', title: `React ${react} is too old`, detail: `Drawing Book needs ${compat.library.react}.` })

  // The matrix.
  if (row) checks.push({ level: 'ok', title: `React Native ${row.key} is in the tested matrix`, detail: `the set of Expo SDK ${row.row.expoSdk}` })
  else
    checks.push({
      level: 'warn',
      title: `React Native ${minor(rn)} is not in the tested matrix`,
      detail: `Tested: ${Object.keys(compat.rows).join(', ')}. Versions are checked against the packages' own peer ranges only.`,
    })
  if (row && expoVersion && parse(expoVersion)?.[0] !== row.row.expoSdk)
    checks.push({ level: 'warn', title: `Expo SDK ${parse(expoVersion)?.[0]} with React Native ${rn}`, detail: `SDK ${row.row.expoSdk} is the one built for React Native ${row.key}.`, fix: 'npx expo install --fix' })

  // Each package: the tested version and its own peer ranges.
  for (const name of WATCHED) {
    const version = project.installed(name)
    if (!version) continue
    const tested = name === LIBRARY ? null : testedVersion(name, rn)
    if (tested && satisfies(version, tested) === false)
      checks.push({
        level: 'warn',
        title: `${name} ${version} is not the tested version`,
        detail: `Tested with React Native ${minor(rn)}: ${tested}.`,
        fix: project.expo ? 'npx expo install --fix' : `${addCommand(project)} ${name}@${tested}`,
      })
    const manifest = project.manifest(name)
    for (const [peer, range] of Object.entries(manifest?.peerDependencies ?? {})) {
      const optional = manifest?.peerDependenciesMeta?.[peer]?.optional
      const have = project.installed(peer)
      if (!have) {
        if (!optional && (WATCHED.includes(peer) || peer === 'react-native' || peer === 'react'))
          checks.push({ level: 'error', title: `${name} needs ${peer}`, detail: `It asks for ${peer} ${range}.`, fix: project.expo ? `npx expo install ${peer}` : `${addCommand(project)} ${peer}` })
        continue
      }
      if (satisfies(have, range) === false)
        checks.push({ level: 'error', title: `${name} ${version} does not support ${peer} ${have}`, detail: `It asks for ${peer} ${range}.` })
    }
  }

  // Duplicate copies of React or React Native break hooks and native modules.
  for (const dup of duplicates(project.dir, ['react', 'react-native'])) checks.push({ level: 'error', title: `A second copy of ${dup.name}`, detail: `${dup.path} (${dup.version})`, fix: `Make ${dup.name} a peer dependency of that package, or dedupe it (${project.packageManager === 'npm' ? 'npm dedupe' : 'remove it and install again'}).` })

  // Reanimated: Babel plugin and the New Architecture.
  const reanimated = project.installed('react-native-reanimated')
  if (reanimated) {
    const v4 = (parse(reanimated)?.[0] ?? 0) >= 4
    const plugin = v4 ? 'react-native-worklets/plugin' : 'react-native-reanimated/plugin'
    if (project.expo) checks.push({ level: 'ok', title: 'Babel: babel-preset-expo adds the worklets plugin' })
    else {
      const config = project.babelConfig ? readFileSync(join(project.dir, project.babelConfig), 'utf8') : ''
      if (!hasWorkletsPlugin(config))
        checks.push({ level: 'error', title: `Babel: '${plugin}' is missing`, detail: 'Animations fail at runtime without it.', fix: `Add '${plugin}' as the last plugin in ${project.babelConfig ?? 'babel.config.js'}, then run \`npx react-native start --reset-cache\`.` })
      else if (v4 && config.includes('react-native-reanimated/plugin'))
        checks.push({ level: 'warn', title: "Babel: Reanimated 4 uses 'react-native-worklets/plugin'", fix: "Replace 'react-native-reanimated/plugin' with 'react-native-worklets/plugin'." })
      else checks.push({ level: 'ok', title: `Babel: '${plugin}' is set` })
    }
    if (v4 && project.newArch.value === false)
      checks.push({ level: 'error', title: 'Reanimated 4 needs the New Architecture', detail: `It is off (${project.newArch.source}).`, fix: 'Set newArchEnabled=true.' })
  }

  // Gesture Handler needs a root view.
  if (project.installed('react-native-gesture-handler')) {
    if (sourceMentions(project.dir, /GestureHandlerRootView|gestureHandlerRootHOC/)) checks.push({ level: 'ok', title: 'Gesture Handler has a root view' })
    else
      checks.push({
        level: 'warn',
        title: 'No GestureHandlerRootView found',
        detail: 'Gestures do nothing outside one.',
        fix: 'Wrap the app root in <GestureHandlerRootView style={{ flex: 1 }}> (src/drawingbook/Providers does this).',
      })
  }

  // iOS pods.
  if (!project.expo && project.ios) {
    const lock = join(project.dir, 'ios', 'Podfile.lock')
    const installed = Object.keys(NATIVE).filter((n) => project.installed(n))
    if (!existsSync(lock)) {
      if (installed.length) checks.push({ level: 'warn', title: 'iOS pods are not installed', fix: 'cd ios && pod install' })
    } else {
      const pods = readFileSync(lock, 'utf8')
      const missing = installed.filter((n) => !new RegExp(`^\\s*- ${NATIVE[/** @type {keyof typeof NATIVE} */ (n)]}\\b`, 'm').test(pods))
      if (missing.length) checks.push({ level: 'warn', title: `iOS pods are out of date: ${missing.join(', ')}`, fix: 'cd ios && pod install' })
      else if (installed.length) checks.push({ level: 'ok', title: 'iOS pods include the native packages' })
    }
  }

  // New Architecture.
  if (project.newArch.value === null) checks.push({ level: 'info', title: 'New Architecture: not set', detail: 'React Native before 0.82 can run without it.' })
  else checks.push({ level: project.newArch.value ? 'ok' : 'info', title: `New Architecture: ${project.newArch.value ? 'on' : 'off'}`, detail: project.newArch.source })

  // Fonts.
  if (lib && project.expo && !project.installed('@expo-google-fonts/geist'))
    checks.push({ level: 'info', title: 'Geist is not installed: the components use the system font', fix: 'npx @sarvika/drawingbook-react-native add fonts' })

  // Notifications: only when a notifications package is installed.
  checks.push(...notificationChecks(project, { sourceMentions, list: safeList }))

  if (project.expo) checks.push({ level: 'info', title: 'Expo also checks its own packages', fix: 'npx expo install --check' })
  return checks
}

/** @param {Project} project */
function addCommand(project) {
  return project.packageManager === 'npm' ? 'npm install' : `${project.packageManager} add`
}

/** @param {Project} project */
function installCommand(project) {
  return project.packageManager === 'yarn' ? 'yarn' : `${project.packageManager} install`
}

/**
 * Nested copies of packages inside other packages' node_modules (two levels deep, scoped packages included).
 * @param {string} dir
 * @param {string[]} names
 * @returns {{ name: string, path: string, version: string }[]}
 */
export function duplicates(dir, names) {
  const root = join(dir, 'node_modules')
  if (!existsSync(root)) return []
  /** @type {{ name: string, path: string, version: string }[]} */
  const found = []
  /** @param {string} pkgDir */
  const look = (pkgDir) => {
    for (const name of names) {
      const file = join(pkgDir, 'node_modules', name, 'package.json')
      if (!existsSync(file)) continue
      try {
        const version = JSON.parse(readFileSync(file, 'utf8')).version ?? '?'
        found.push({ name, path: file.slice(dir.length + 1).replace(/[\\/]package\.json$/, ''), version })
      } catch {
        // An unreadable package.json is not a copy we can report.
      }
    }
  }
  for (const entry of safeList(root)) {
    if (entry.startsWith('.')) continue
    const p = join(root, entry)
    if (entry.startsWith('@')) for (const sub of safeList(p)) look(join(p, sub))
    else look(p)
  }
  return found
}

/** @param {string} p */
function safeList(p) {
  try {
    return statSync(p).isDirectory() ? readdirSync(p) : []
  } catch {
    return []
  }
}

/**
 * Whether any source file of the app (outside node_modules and the native folders) matches.
 * @param {string} dir
 * @param {RegExp} pattern
 */
export function sourceMentions(dir, pattern) {
  const skip = new Set(['node_modules', 'ios', 'android', '.git', '.expo', 'dist', 'build', 'web-build'])
  let budget = 2000
  /** @param {string} at */
  const walk = (at) => {
    for (const entry of safeList(at)) {
      if (budget-- <= 0) return false
      if (skip.has(entry) || entry.startsWith('.')) continue
      const p = join(at, entry)
      if (/\.(tsx?|jsx?)$/.test(entry)) {
        try {
          if (pattern.test(readFileSync(p, 'utf8'))) return true
        } catch {
          // Unreadable: skip.
        }
      } else if (!entry.includes('.') && walk(p)) return true
    }
    return false
  }
  return walk(dir)
}
