// @ts-check
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { addWorkletsPlugin, hasWorkletsPlugin } from './babel.mjs'
import { compat, rowFor, testedVersion, usesWorklets } from './compat.mjs'
import { minor, satisfies } from './semver.mjs'
import * as t from './templates.mjs'

/** @typedef {import('./project.mjs').Project} Project */
/** @typedef {import('./args.mjs').Feature} Feature */

/**
 * @typedef {object} Install
 * @property {string} name
 * @property {string} spec  What to pass to the installer: `name@version`, a bare name for `expo install`, or `--from`.
 * @property {'package-manager' | 'expo'} via
 * @property {string} why
 */

/**
 * @typedef {object} FileChange
 * @property {string} path  Relative to the app.
 * @property {'create' | 'replace' | 'same' | 'keep' | 'patch'} action  `keep`: the app has its own file there, left as is.
 * @property {string} content
 * @property {string} why
 */

/**
 * @typedef {object} Plan
 * @property {Record<Feature, boolean>} features
 * @property {Install[]} installs
 * @property {{ name: string, version: string }[]} present  Packages already there, left as they are.
 * @property {FileChange[]} files
 * @property {string[][]} commands  The install commands, in order.
 * @property {string[]} manual  Steps the CLI leaves to the developer.
 * @property {string[]} warnings
 * @property {string[]} errors  Reasons the plan cannot be applied.
 */

/**
 * @typedef {object} PlanOptions
 * @property {Record<Feature, boolean>} features
 * @property {boolean} [isNew]  The app was just created by `init`: its root component may be replaced.
 * @property {string} [from]  Install the library from here (a version, a tarball or a git URL) in place of the registry.
 * @property {boolean} [latest]  Allow the newest versions when the React Native version is not in the matrix.
 * @property {string} libraryVersion
 */

/** @param {string} p */
const toPosix = (p) => p.split(sep).join('/')

/**
 * An import path from one app file to another, without the extension.
 * @param {string} fromFile
 * @param {string} toFile
 */
function importPath(fromFile, toFile) {
  let rel = toPosix(relative(dirname(fromFile), toFile)).replace(/\.(tsx|jsx|ts|js)$/, '')
  if (!rel.startsWith('.')) rel = './' + rel
  return rel
}

/**
 * Works out everything `add` would do to an app, without doing it.
 * @param {Project} project
 * @param {PlanOptions} options
 * @returns {Plan}
 */
export function makePlan(project, options) {
  const features = { ...options.features }
  /** @type {Plan} */
  const plan = { features, installs: [], present: [], files: [], commands: [], manual: [], warnings: [], errors: [] }
  const rn = project.version('react-native')
  const react = project.version('react')
  const row = rowFor(rn)
  const bare = !project.expo

  // The library's own needs.
  if (!rn) plan.errors.push('Could not tell the React Native version. Install the dependencies first (npm install), then run this again.')
  else if (satisfies(rn, compat.library['react-native']) === false)
    plan.errors.push(`Drawing Book needs React Native ${compat.library['react-native']}; this app has ${rn}.`)
  if (react && satisfies(react, compat.library.react) === false)
    plan.errors.push(`Drawing Book needs React ${compat.library.react}; this app has ${react}.`)

  if (features.keyboard && !features.gestures) {
    features.gestures = true
    plan.warnings.push('Keyboard Controller runs on Reanimated, so gestures (Gesture Handler and Reanimated) were added too.')
  }
  if (features.nav && project.router) {
    features.nav = false
    plan.warnings.push('This app uses Expo Router, which already brings React Navigation. React Navigation was not added again.')
  }
  if (features.fonts && bare) {
    features.fonts = false
    plan.manual.push(
      'Fonts: add the Geist .ttf files to the app and link them with `npx react-native-asset` (see docs/fonts.md), then pass `fonts={geistFonts}` to ThemeProvider in src/drawingbook/Providers.',
    )
  }
  if (bare && rn && !row && !options.latest) {
    plan.errors.push(
      `React Native ${minor(rn)} is not in the tested matrix (${Object.keys(compat.rows).join(', ')}). ` +
        'Run `drawingbook compat` to see it, or pass --latest to install the newest versions and check them yourself.',
    )
  }
  if (bare && rn && !row && options.latest) plan.warnings.push(`React Native ${minor(rn)} is not in the tested matrix: installing the newest versions.`)

  // Packages.
  /** @type {{ name: string, why: string }[]} */
  const wanted = [{ name: 'react-native-safe-area-context', why: 'safe areas (notch, home indicator)' }]
  if (features.nav) {
    wanted.push({ name: '@react-navigation/native', why: 'navigation' })
    wanted.push({ name: '@react-navigation/native-stack', why: 'native stack screens' })
    wanted.push({ name: 'react-native-screens', why: 'native screens for the stack' })
  }
  const worklets = usesWorklets(rn, project.installed('react-native-reanimated'))
  if (features.gestures) {
    wanted.push({ name: 'react-native-gesture-handler', why: 'gestures' })
    wanted.push({ name: 'react-native-reanimated', why: 'animations on the UI thread' })
    if (worklets) wanted.push({ name: 'react-native-worklets', why: 'Reanimated 4 runs its worklets from here' })
  }
  if (features.keyboard) wanted.push({ name: 'react-native-keyboard-controller', why: 'keyboard handling' })
  if (features.fonts) {
    wanted.push({ name: 'expo-font', why: 'loads the fonts' })
    wanted.push({ name: '@expo-google-fonts/geist', why: 'Geist' })
    wanted.push({ name: '@expo-google-fonts/geist-mono', why: 'Geist Mono' })
  }

  const libraryDeclared = project.declared(t.LIBRARY)
  if (libraryDeclared && !options.from) plan.present.push({ name: t.LIBRARY, version: project.installed(t.LIBRARY) ?? libraryDeclared })
  else
    plan.installs.push({
      name: t.LIBRARY,
      spec: options.from ? (/^[\d^~<>=]/.test(options.from) ? `${t.LIBRARY}@${options.from}` : options.from) : `${t.LIBRARY}@^${options.libraryVersion}`,
      via: 'package-manager',
      why: 'the components and theme',
    })

  for (const { name, why } of wanted) {
    const have = project.declared(name)
    if (have) {
      const version = project.installed(name) ?? have
      plan.present.push({ name, version })
      const tested = testedVersion(name, rn)
      if (tested && satisfies(version, tested) === false)
        plan.warnings.push(`${name} is ${version}; the tested version for React Native ${minor(rn)} is ${tested}. It was left as is.`)
      continue
    }
    if (project.expo) {
      plan.installs.push({ name, spec: name, via: 'expo', why })
      continue
    }
    const tested = testedVersion(name, rn)
    if (tested) plan.installs.push({ name, spec: `${name}@${tested}`, via: 'package-manager', why })
    else if (options.latest || !row) plan.installs.push({ name, spec: name, via: 'package-manager', why })
    else plan.errors.push(`${name} has no tested version for React Native ${minor(rn)}. Pass --latest to install its newest version.`)
  }

  // Commands.
  const pm = project.packageManager
  const add = pm === 'npm' ? ['npm', 'install'] : [pm, 'add']
  const viaPm = plan.installs.filter((i) => i.via === 'package-manager').map((i) => i.spec)
  const viaExpo = plan.installs.filter((i) => i.via === 'expo').map((i) => i.spec)
  if (viaPm.length) plan.commands.push([...add, ...viaPm])
  if (viaExpo.length) plan.commands.push(['npx', 'expo', 'install', ...viaExpo])

  // Files.
  const ext = project.typescript ? 'tsx' : 'jsx'
  const srcDir = 'src'
  const providersFile = `${srcDir}/drawingbook/Providers.${ext}`
  const screenFile = `${srcDir}/screens/WelcomeScreen.${ext}`
  const navigatorFile = `${srcDir}/navigation/RootNavigator.${ext}`
  /** @type {t.TemplateOptions} */
  const o = { ts: project.typescript, nav: features.nav, gestures: features.gestures, keyboard: features.keyboard, fonts: features.fonts }

  /**
   * Every version of a template the CLI could have written for this app: a file equal to one of them is the CLI's own,
   * unchanged since, and can be updated.
   * @param {(o: t.TemplateOptions) => string} template
   */
  const variants = (template) => {
    /** @type {Set<string>} */
    const all = new Set()
    for (let bits = 0; bits < 16; bits++)
      all.add(template({ ts: project.typescript, nav: !!(bits & 1), gestures: !!(bits & 2), keyboard: !!(bits & 4), fonts: !!(bits & 8) }))
    return all
  }

  /**
   * @param {string} path
   * @param {string} content
   * @param {string} why
   * @param {{ replace?: boolean, earlier?: Set<string> }} [how]  replace: the app is new, its file may be replaced; earlier: the CLI's earlier versions of the file.
   */
  const file = (path, content, why, how = {}) => {
    const abs = join(project.dir, path)
    if (!existsSync(abs)) return plan.files.push({ path, action: 'create', content, why })
    const current = readFileSync(abs, 'utf8')
    if (current === content) return plan.files.push({ path, action: 'same', content, why })
    if (how.replace || how.earlier?.has(current)) return plan.files.push({ path, action: 'replace', content, why })
    plan.files.push({ path, action: 'keep', content, why })
  }
  file(providersFile, t.providers(o), 'theme, safe areas and the toaster at the root', { earlier: variants(t.providers) })
  if (!project.router) file(screenFile, t.welcome(o), 'a sample screen', { earlier: variants(t.welcome) })
  if (features.nav) file(navigatorFile, t.navigator(o), 'a native stack with the theme colors', { earlier: variants(t.navigator) })
  for (const f of plan.files)
    if (f.action === 'keep') plan.warnings.push(`${f.path} already exists and was left as is. Run with --dry-run to see the file the CLI would write.`)

  // The root component.
  const entry = project.entry ?? (project.router ? null : `App.${ext}`)
  if (project.router) {
    plan.manual.push(
      `Wrap your root layout (${project.entry ?? 'app/_layout'}) in Providers:\n\n` +
        t.wrapSnippet({ router: true, nav: false, providersImport: importPath(project.entry ?? 'app/_layout.tsx', providersFile), navigatorImport: '' }),
    )
  } else if (entry) {
    const providersImport = importPath(entry, providersFile)
    /** @param {boolean} nav */
    const appFor = (nav) => t.app({ ...o, nav, providersImport, screenImport: importPath(entry, nav ? navigatorFile : screenFile) })
    const current = existsSync(join(project.dir, entry)) ? readFileSync(join(project.dir, entry), 'utf8') : null
    if (options.isNew || current === null || current === appFor(true) || current === appFor(false)) {
      file(entry, appFor(features.nav), 'the root component, wrapped in Providers', { replace: true })
    } else if (current.includes(providersImport)) {
      if (features.nav && !current.includes('RootNavigator'))
        plan.manual.push(
          `Render the navigator inside Providers in ${entry}:\n\n` + `import { RootNavigator } from '${importPath(entry, navigatorFile)}'\n\n<Providers>\n  <RootNavigator />\n</Providers>`,
        )
    } else {
      plan.manual.push(
        `Wrap your root component (${entry}) in Providers:\n\n` +
          t.wrapSnippet({ router: false, nav: features.nav, providersImport, navigatorImport: importPath(entry, navigatorFile) }),
      )
    }
  }

  // Babel: Expo's preset adds the worklets plugin by itself; a bare app needs it in its config.
  if (features.gestures && bare) {
    const plugin = worklets ? 'react-native-worklets/plugin' : 'react-native-reanimated/plugin'
    const config = project.babelConfig
    const source = config ? readFileSync(join(project.dir, config), 'utf8') : null
    if (source !== null && config && hasWorkletsPlugin(source)) {
      // Already there.
    } else if (source !== null && config && /\.c?js$/.test(config)) {
      const patched = addWorkletsPlugin(source, plugin)
      if (patched?.changed) plan.files.push({ path: config, action: 'patch', content: patched.source, why: `adds '${plugin}' as the last Babel plugin` })
      else plan.manual.push(`Add '${plugin}' as the last entry of \`plugins\` in ${config}.`)
    } else {
      plan.manual.push(`Add '${plugin}' as the last entry of \`plugins\` in your Babel config.`)
    }
  }

  // Native builds.
  const native = plan.installs.some((i) => i.name.startsWith('react-native-') || i.name.startsWith('expo-'))
  if (native && bare && project.ios) plan.manual.push('Install the iOS pods: `cd ios && pod install` (or `bundle exec pod install`).')
  if (native && bare) plan.manual.push('Rebuild the app, since native code was added: `npx react-native run-android` / `npx react-native run-ios`.')
  if (native && project.kind === 'expo-prebuild') plan.manual.push('Rebuild the native projects: `npx expo prebuild`, then `npx expo run:android` / `npx expo run:ios`.')
  if (native && project.kind === 'expo')
    plan.manual.push('Restart Metro with a clear cache: `npx expo start -c`. If Expo Go reports a missing native module, use a development build: `npx expo run:android` / `npx expo run:ios`.')
  if (features.gestures && worklets && project.newArch.value === false)
    plan.errors.push(
      `Reanimated 4 needs the New Architecture, which is off (${project.newArch.source}). Turn it on (newArchEnabled=true) and run this again.`,
    )

  return plan
}

export { importPath }
