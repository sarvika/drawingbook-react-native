// @ts-check
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addWorkletsPlugin } from '../lib/babel.mjs'

const P = 'react-native-worklets/plugin'

test("adds plugins after presets in the bare template's config", () => {
  const src = "module.exports = {\n  presets: ['module:@react-native/babel-preset'],\n};\n"
  assert.equal(
    addWorkletsPlugin(src, P)?.source,
    "module.exports = {\n  presets: ['module:@react-native/babel-preset'],\n  plugins: ['react-native-worklets/plugin'],\n};\n",
  )
})

test('adds plugins to a one-line config', () => {
  const src = "module.exports = { presets: ['module:@react-native/babel-preset'] }\n"
  assert.equal(addWorkletsPlugin(src, P)?.source, "module.exports = { presets: ['module:@react-native/babel-preset'], plugins: ['react-native-worklets/plugin'] }\n")
})

test('puts the plugin last in an existing one-line list', () => {
  const src = "module.exports = { presets: ['x'], plugins: ['a', ['b', { c: 1 }]] }"
  assert.equal(addWorkletsPlugin(src, P)?.source, "module.exports = { presets: ['x'], plugins: ['a', ['b', { c: 1 }], 'react-native-worklets/plugin'] }")
})

test('puts the plugin last in an existing multi-line list', () => {
  const src = "module.exports = {\n  presets: ['x'],\n  plugins: [\n    'a',\n    ['b', { root: ['./src'] }]\n  ],\n};\n"
  assert.equal(
    addWorkletsPlugin(src, P)?.source,
    "module.exports = {\n  presets: ['x'],\n  plugins: [\n    'a',\n    ['b', { root: ['./src'] }],\n    'react-native-worklets/plugin',\n  ],\n};\n",
  )
})

test('fills an empty list', () => {
  assert.equal(addWorkletsPlugin("module.exports = { presets: ['x'], plugins: [] }", P)?.source, "module.exports = { presets: ['x'], plugins: ['react-native-worklets/plugin'] }")
})

test('leaves a config that has the plugin alone', () => {
  const src = "module.exports = { presets: ['x'], plugins: ['react-native-reanimated/plugin'] }"
  assert.deepEqual(addWorkletsPlugin(src, P), { source: src, changed: false })
})

test('does not touch shapes it does not know', () => {
  assert.equal(addWorkletsPlugin('module.exports = function (api) { api.cache(true); return { presets: [] } }', P), null)
  assert.equal(addWorkletsPlugin('export default { presets: [] }', P), null)
})

test('ignores brackets inside strings and comments', () => {
  const src = "module.exports = {\n  // a ] in a comment\n  presets: ['module:]odd'],\n}\n"
  const out = addWorkletsPlugin(src, P)?.source ?? ''
  assert.match(out, /presets: \['module:\]odd'\],\n  plugins: \['react-native-worklets\/plugin'\],\n\}/)
})
