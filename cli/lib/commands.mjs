// @ts-check
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { applyPlan, run } from './apply.mjs'
import { FEATURES } from './args.mjs'
import { compat, newestReactNative, rowKeys } from './compat.mjs'
import { diagnose } from './doctor.mjs'
import { makePlan } from './plan.mjs'
import { readProject } from './project.mjs'
import { c, confirm as ask, interactive as isInteractive, mark } from './ui.mjs'

/** @typedef {import('./args.mjs').Args} Args */
/** @typedef {import('./args.mjs').Feature} Feature */
/** @typedef {import('./ui.mjs').Out} Out */
/** @typedef {import('./plan.mjs').Plan} Plan */

/**
 * What a command reaches outside itself, so tests can replace it.
 * @typedef {object} Deps
 * @property {Out} out
 * @property {import('./apply.mjs').Runner} [runner]
 * @property {(question: string, fallback: boolean) => Promise<boolean>} [confirm]
 * @property {boolean} [interactive]
 */

export const VERSION = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version

export const HELP = `Drawing Book for React Native ${VERSION}

Usage
  npx @sarvika/drawingbook-react-native <command> [options]

Commands
  init <name>        Create an app (Expo or bare React Native) set up with Drawing Book
  add [features…]    Add Drawing Book to the app in this folder
  doctor             Check this app's setup; changes nothing
  compat             Show the tested versions by React Native release

Features (for init and add)
  nav                React Navigation with a native stack
  gestures           Gesture Handler and Reanimated
  keyboard           Keyboard Controller (adds gestures)
  fonts              Geist through expo-font (Expo); a manual step on bare apps
  add nav gestures   set up exactly these
  --nav, --no-nav    turn one on or off from the defaults
  Defaults: init nav, gestures, fonts (Expo); add fonts (Expo). In a terminal, the rest are asked.

Options
  --expo, --bare     The kind of app init creates (default: Expo)
  --dry-run          Show the plan, the commands and the files; do nothing
  -y, --yes          Accept the defaults and the plan without asking
  --skip-install     Write the files but do not install packages
  --latest           Allow the newest versions when React Native is not in the matrix
  --from <spec>      Install the library from a version, a tarball or a git URL
  --cwd <dir>        Run in another folder
  --json             doctor: print the result as JSON
  -h, --help         Show this help
  -v, --version      Show the version
`

const QUESTIONS = /** @type {Record<Feature, string>} */ ({
  nav: 'Add React Navigation (native stack)?',
  gestures: 'Add Gesture Handler and Reanimated?',
  keyboard: 'Add Keyboard Controller (keyboard-aware forms and chat)?',
  fonts: 'Load the Geist fonts with expo-font?',
})

/**
 * The features to set up: the ones named, else the defaults (asked one by one in a terminal).
 * @param {Args} args
 * @param {Record<Feature, boolean>} defaults
 * @param {{ expo: boolean }} app
 * @param {Deps} deps
 * @returns {Promise<Record<Feature, boolean>>}
 */
async function chooseFeatures(args, defaults, app, deps) {
  /** @type {Record<Feature, boolean>} */
  const out = { ...defaults }
  if (args.only.length) for (const f of FEATURES) out[f] = args.only.includes(f)
  for (const [f, on] of Object.entries(args.features)) out[/** @type {Feature} */ (f)] = Boolean(on)
  if (args.only.length || args.yes || !deps.interactive) return out
  for (const f of FEATURES) {
    if (f === 'fonts' && !app.expo) continue
    if (f in args.features) continue
    if (f === 'keyboard' && !out.gestures) {
      out.keyboard = false
      continue
    }
    out[f] = await (deps.confirm ?? ask)(QUESTIONS[f], out[f])
  }
  return out
}

/**
 * @param {Plan} plan
 * @param {Out} out
 * @param {boolean} showContent
 */
export function printPlan(plan, out, showContent) {
  const on = FEATURES.filter((f) => plan.features[f])
  out.log(`${c.bold('Features')}  ${['theme', 'safe areas', ...on].join(', ')}`)
  if (plan.installs.length) {
    out.log('')
    out.log(c.bold('Install'))
    for (const i of plan.installs) out.log(`  ${c.green('+')} ${i.spec}${i.via === 'expo' ? c.dim(' (version picked by expo install)') : ''}  ${c.dim(i.why)}`)
  }
  if (plan.present.length) {
    out.log('')
    out.log(c.bold('Already installed, left as is'))
    for (const p of plan.present) out.log(`  ${c.dim('=')} ${p.name} ${c.dim(p.version)}`)
  }
  if (plan.files.length) {
    out.log('')
    out.log(c.bold('Files'))
    const sign = { create: c.green('+'), replace: c.yellow('~'), patch: c.yellow('~'), same: c.dim('='), keep: c.dim('=') }
    const note = { create: '', replace: ' (replaced; a backup is kept)', patch: ' (changed; a backup is kept)', same: ' (already up to date)', keep: ' (yours, left as is)' }
    for (const f of plan.files) {
      out.log(`  ${sign[f.action]} ${f.path}${c.dim(note[f.action])}  ${c.dim(f.why)}`)
      if (showContent && f.action !== 'same') {
        for (const line of f.content.replace(/\n$/, '').split('\n')) out.log(c.dim('    │ ') + line)
      }
    }
  }
  if (plan.commands.length) {
    out.log('')
    out.log(c.bold('Commands'))
    for (const cmd of plan.commands) out.log(`  ${c.dim('$')} ${cmd.join(' ')}`)
  }
  if (plan.warnings.length) {
    out.log('')
    for (const w of plan.warnings) out.log(`${mark.warn} ${w}`)
  }
}

/**
 * @param {Plan} plan
 * @param {Out} out
 */
function printManual(plan, out) {
  if (!plan.manual.length) return
  out.log('')
  out.log(c.bold('Left for you to do'))
  plan.manual.forEach((m, i) => {
    const [head, ...rest] = m.split('\n')
    out.log(`  ${i + 1}. ${head}`)
    for (const line of rest) out.log(line ? `       ${c.cyan(line)}` : '')
  })
}

/**
 * @param {Args} args
 * @param {Deps} deps
 */
export async function add(args, deps) {
  const { out } = deps
  const dir = resolve(args.cwd ?? process.cwd())
  const project = readProject(dir)
  if (!project) {
    out.error(`${mark.error} No React Native app in ${dir} (no package.json with react-native or expo).`)
    out.error(`  To create one: npx @sarvika/drawingbook-react-native init my-app`)
    return 1
  }
  out.log(c.bold('Drawing Book · add'))
  out.log(c.dim(`${dir}`))
  out.log('')
  const features = await chooseFeatures(args, { nav: false, gestures: false, keyboard: false, fonts: project.expo }, project, deps)
  return execute(project, features, args, deps, false)
}

/**
 * Plans, shows, asks, applies.
 * @param {import('./project.mjs').Project} project
 * @param {Record<Feature, boolean>} features
 * @param {Args} args
 * @param {Deps} deps
 * @param {boolean} isNew
 */
async function execute(project, features, args, deps, isNew) {
  const { out } = deps
  const plan = makePlan(project, { features, isNew, from: args.from, latest: args.latest, libraryVersion: VERSION })
  printPlan(plan, out, args.dryRun)
  if (plan.errors.length) {
    out.log('')
    for (const e of plan.errors) out.error(`${mark.error} ${e}`)
    return 1
  }
  if (args.dryRun) {
    printManual(plan, out)
    out.log('')
    out.log(c.dim('Dry run: nothing was installed or written.'))
    return 0
  }
  const changes = plan.installs.length + plan.files.filter((f) => f.action !== 'keep' && f.action !== 'same').length
  if (changes === 0) {
    out.log('')
    out.log(`${mark.ok} Nothing to change.`)
    printManual(plan, out)
    return 0
  }
  if (!isNew && !args.yes) {
    if (!deps.interactive) {
      out.error('')
      out.error(`${mark.error} Not a terminal: pass --yes to apply this plan, or --dry-run to only show it.`)
      return 1
    }
    out.log('')
    if (!(await (deps.confirm ?? ask)('Apply this plan?', true))) {
      out.log('Nothing was changed.')
      return 0
    }
  }
  out.log('')
  try {
    const { written, backups } = applyPlan(plan, project.dir, { skipInstall: args.skipInstall, runner: deps.runner })
    out.log('')
    if (args.skipInstall && plan.commands.length) out.log(`${mark.warn} Packages were not installed (--skip-install). Run:\n${plan.commands.map((cmd) => '    ' + cmd.join(' ')).join('\n')}`)
    for (const w of written) out.log(`${mark.ok} ${w}`)
    for (const b of backups) out.log(`${mark.info} backup: ${b}`)
  } catch (e) {
    out.error(`${mark.error} ${/** @type {Error} */ (e).message}`)
    return 1
  }
  printManual(plan, out)
  return 0
}

/**
 * @param {Args} args
 * @param {Deps} deps
 */
export async function init(args, deps) {
  const { out } = deps
  const name = args.positionals[0]
  if (!name) {
    out.error(`${mark.error} Name the app: npx @sarvika/drawingbook-react-native init my-app`)
    return 2
  }
  const parent = resolve(args.cwd ?? process.cwd())
  const target = resolve(parent, name)
  if (existsSync(target) && readdirSync(target).length > 0) {
    out.error(`${mark.error} ${target} already exists and is not empty. Pick another name, or run \`add\` inside it.`)
    return 1
  }
  let template = args.template
  if (!template && !args.yes && deps.interactive) template = (await (deps.confirm ?? ask)('Use Expo? (No creates a bare React Native app)', true)) ? 'expo' : 'bare'
  template ??= 'expo'
  if (template === 'bare' && !/^[A-Za-z][A-Za-z0-9]*$/.test(name)) {
    out.error(`${mark.error} A bare React Native app's name is letters and digits only, starting with a letter (MyApp).`)
    return 2
  }
  if (template === 'expo' && !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name)) {
    out.error(`${mark.error} Use letters, digits, dots, dashes and underscores for the app's folder name.`)
    return 2
  }
  out.log(c.bold('Drawing Book · init'))
  out.log('')
  const features = await chooseFeatures(args, { nav: true, gestures: true, keyboard: false, fonts: template === 'expo' }, { expo: template === 'expo' }, deps)
  if (template === 'bare') features.fonts = false

  const create =
    template === 'expo'
      ? ['npx', 'create-expo-app@latest', name, '--template', 'blank-typescript']
      : ['npx', '@react-native-community/cli@latest', 'init', name, ...(args.latest ? [] : ['--version', String(newestReactNative())])]
  out.log(`${c.bold('Create')}    ${create.join(' ')}`)
  out.log(`${c.bold('Then add')}  ${['theme', 'safe areas', ...FEATURES.filter((f) => features[f])].join(', ')}`)
  if (args.dryRun) {
    out.log('')
    out.log(c.dim('Dry run: nothing was created. The full plan is shown once the app exists (run `add --dry-run` inside it).'))
    return 0
  }
  out.log('')
  const code = (deps.runner ?? run)(create, parent)
  if (code !== 0) {
    out.error(`${mark.error} \`${create.join(' ')}\` failed (exit code ${code}).`)
    return 1
  }
  const project = readProject(target)
  if (!project) {
    out.error(`${mark.error} ${target} was not created as expected.`)
    return 1
  }
  out.log('')
  const result = await execute(project, features, { ...args, yes: true }, deps, true)
  if (result !== 0) {
    out.error('')
    out.error(`The app was created in ${name}, but Drawing Book was not set up. Fix the above, then run inside it:`)
    out.error(`  npx @sarvika/drawingbook-react-native add${FEATURES.filter((f) => features[f]).map((f) => ' ' + f).join('')}`)
    return result
  }
  out.log('')
  out.log(c.bold('Next'))
  out.log(`  cd ${name}`)
  out.log(template === 'expo' ? '  npx expo start' : '  npx react-native run-android   (or run-ios)')
  out.log(`  npx @sarvika/drawingbook-react-native doctor`)
  return 0
}

/**
 * @param {Args} args
 * @param {Deps} deps
 */
export function doctor(args, deps) {
  const { out } = deps
  const dir = resolve(args.cwd ?? process.cwd())
  const project = readProject(dir)
  if (!project) {
    if (args.json) out.log(JSON.stringify({ ok: false, error: 'not a React Native app', dir }, null, 2))
    else out.error(`${mark.error} No React Native app in ${dir}.`)
    return 1
  }
  const checks = diagnose(project)
  const errors = checks.filter((x) => x.level === 'error').length
  const warnings = checks.filter((x) => x.level === 'warn').length
  if (args.json) {
    out.log(JSON.stringify({ ok: errors === 0, dir, kind: project.kind, checks }, null, 2))
    return errors ? 1 : 0
  }
  out.log(c.bold('Drawing Book · doctor'))
  out.log(c.dim(dir))
  out.log('')
  for (const check of checks) {
    out.log(`${mark[check.level]} ${check.title}${check.detail ? c.dim(' — ' + check.detail) : ''}`)
    if (check.fix) out.log(`    ${c.cyan(check.fix)}`)
  }
  out.log('')
  out.log(errors ? c.red(`${errors} to fix, ${warnings} to look at.`) : warnings ? c.yellow(`No errors, ${warnings} to look at.`) : c.green('All good.'))
  return errors ? 1 : 0
}

/**
 * @param {Args} args
 * @param {Deps} deps
 */
export function compatTable(args, deps) {
  const { out } = deps
  if (args.json) {
    out.log(JSON.stringify(compat, null, 2))
    return 0
  }
  const keys = rowKeys()
  const names = [...new Set(keys.flatMap((k) => Object.keys(compat.rows[k]?.packages ?? {})))]
  const header = ['', ...keys.map((k) => `RN ${k}`)]
  const rows = [
    ['Expo SDK', ...keys.map((k) => String(compat.rows[k]?.expoSdk ?? ''))],
    ['react', ...keys.map((k) => compat.rows[k]?.react ?? '')],
    ...names.map((n) => [n, ...keys.map((k) => compat.rows[k]?.packages[n] ?? '—')]),
  ]
  const widths = header.map((_, i) => Math.max(...[header, ...rows].map((r) => (r[i] ?? '').length)))
  /** @param {string[]} r */
  const line = (r) => r.map((cell, i) => cell.padEnd(widths[i] ?? 0)).join('  ')
  out.log(c.bold(line(header)))
  for (const r of rows) out.log(line(r))
  out.log('')
  for (const [n, v] of Object.entries(compat.any)) out.log(`${n} ${v} ${c.dim('(every row)')}`)
  out.log(c.dim(`Drawing Book needs react ${compat.library.react} and react-native ${compat.library['react-native']}. Updated ${compat.updated}.`))
  return 0
}

export { isInteractive }
