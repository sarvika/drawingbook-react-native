// @ts-check
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { parseArgs } from '../lib/args.mjs'
import { add, init } from '../lib/commands.mjs'
import { bareApp, capture, expoApp, fixture } from './fixture.mjs'

const BIN = fileURLToPath(new URL('../index.mjs', import.meta.url))

/** @param {string[]} argv */
function cli(argv) {
  const r = spawnSync(process.execPath, [BIN, ...argv], { encoding: 'utf8', env: { ...process.env, NO_COLOR: '1', CI: '1' } })
  return { code: r.status, out: r.stdout + r.stderr }
}

test('parseArgs reads features as words and flags', () => {
  const a = parseArgs(['add', 'nav', 'gestures', '--no-fonts', '--dry-run', '--from=../x.tgz', '--cwd', 'app'])
  assert.equal(a.command, 'add')
  assert.deepEqual(a.only, ['nav', 'gestures'])
  assert.deepEqual(a.features, { fonts: false })
  assert.equal(a.dryRun, true)
  assert.equal(a.from, '../x.tgz')
  assert.equal(a.cwd, 'app')
  assert.deepEqual(parseArgs(['init', 'my-app', '--bare', '--bogus']).unknown, ['--bogus'])
})

test('--help and --version', () => {
  assert.match(cli(['--help']).out, /init <name>/)
  assert.match(cli(['--version']).out, /^\d+\.\d+\.\d+/)
  assert.equal(cli([]).code, 1)
  assert.equal(cli(['frobnicate']).code, 2)
  assert.equal(cli(['add', '--bogus']).code, 2)
})

test('add --dry-run prints the plan and writes nothing', () => {
  const dir = expoApp()
  const r = cli(['add', 'nav', '--dry-run', '--cwd', dir])
  assert.equal(r.code, 0)
  assert.match(r.out, /\+ src\/navigation\/RootNavigator\.tsx/)
  assert.match(r.out, /\$ npx expo install react-native-safe-area-context @react-navigation\/native/)
  assert.match(r.out, /Dry run: nothing was installed or written/)
  assert.equal(existsSync(join(dir, 'src')), false)
})

test('add outside a terminal needs --yes', () => {
  const dir = expoApp()
  const r = cli(['add', '--cwd', dir])
  assert.equal(r.code, 1)
  assert.match(r.out, /pass --yes/)
  assert.equal(existsSync(join(dir, 'src')), false)
})

test('add --yes --skip-install writes the files', () => {
  const dir = bareApp()
  const r = cli(['add', 'gestures', '--yes', '--skip-install', '--cwd', dir])
  assert.equal(r.code, 0, r.out)
  assert.ok(existsSync(join(dir, 'src/drawingbook/Providers.tsx')))
  assert.ok(existsSync(join(dir, 'babel.config.js.drawingbook-backup')))
  assert.match(r.out, /Packages were not installed/)
  assert.match(r.out, /pod install/)
})

test('add in a folder without an app fails clearly', () => {
  const r = cli(['add', '--yes', '--cwd', fixture({ dependencies: { lodash: '1.0.0' } })])
  assert.equal(r.code, 1)
  assert.match(r.out, /No React Native app/)
})

test('doctor --json', () => {
  const r = cli(['doctor', '--json', '--cwd', expoApp()])
  assert.equal(r.code, 0)
  const json = JSON.parse(r.out)
  assert.equal(json.ok, true)
  assert.equal(json.kind, 'expo')
})

test('compat prints the matrix', () => {
  const r = cli(['compat'])
  assert.match(r.out, /RN 0\.88/)
  assert.match(r.out, /react-native-reanimated\s+~3\.17\.4/)
})

test('add asks for each feature in a terminal', async () => {
  const dir = expoApp()
  const { out, text } = capture()
  /** @type {string[]} */
  const asked = []
  const code = await add(parseArgs(['add', '--dry-run', '--cwd', dir]), {
    out,
    interactive: true,
    confirm: async (q) => (asked.push(q), q.includes('Navigation')),
  })
  assert.equal(code, 0)
  assert.deepEqual(asked, ['Add React Navigation (native stack)?', 'Add Gesture Handler and Reanimated?', 'Load the Geist fonts with expo-font?'])
  assert.match(text(), /Features {2}theme, safe areas, nav/)
})

test('init runs the creator, then sets up the new app', async () => {
  const parent = fixture()
  const { out, text } = capture()
  /** @type {string[][]} */
  const ran = []
  const code = await init(parseArgs(['init', 'my-app', '--expo', '--yes', '--cwd', parent]), {
    out,
    interactive: false,
    runner: (cmd, cwd) => {
      ran.push(cmd)
      // Stand in for create-expo-app.
      if (cmd.includes('create-expo-app@latest')) {
        const made = expoApp()
        spawnSync('cp', ['-r', made, join(cwd, 'my-app')])
      }
      return 0
    },
  })
  assert.equal(code, 0, text())
  assert.deepEqual(ran[0], ['npx', 'create-expo-app@latest', 'my-app', '--template', 'blank-typescript'])
  assert.deepEqual(ran[1], ['npm', 'install', '@sarvika/drawingbook-react-native@^0.1.0'])
  assert.equal(ran[2]?.slice(0, 3).join(' '), 'npx expo install')
  const files = readdirSync(join(parent, 'my-app', 'src'))
  assert.deepEqual(files.sort(), ['drawingbook', 'navigation', 'screens'])
  assert.match(text(), /cd my-app/)
})

test('a bare app is created on the newest tested React Native', async () => {
  const { out, text } = capture()
  const code = await init(parseArgs(['init', 'MyApp', '--bare', '--dry-run', '--cwd', fixture()]), { out })
  assert.equal(code, 0)
  assert.match(text(), /npx @react-native-community\/cli@latest init MyApp --version 0\.88\.2/)
})

test('init flags add to the defaults', async () => {
  const { out, text } = capture()
  const code = await init(parseArgs(['init', 'my-app', '--expo', '--keyboard', '--no-fonts', '--dry-run', '--cwd', fixture()]), { out })
  assert.equal(code, 0)
  assert.match(text(), /Then add {2}theme, safe areas, nav, gestures, keyboard\n/)
})

test('init refuses a folder that is not empty and a bad bare name', async () => {
  const parent = fixture({ files: { 'taken/file.txt': 'x' } })
  const a = capture()
  assert.equal(await init(parseArgs(['init', 'taken', '--yes', '--cwd', parent]), { out: a.out }), 1)
  const b = capture()
  assert.equal(await init(parseArgs(['init', 'my-app', '--bare', '--yes', '--cwd', parent]), { out: b.out }), 2)
  assert.match(b.text(), /letters and digits only/)
})
