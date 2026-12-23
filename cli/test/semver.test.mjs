// @ts-check
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { minor, parse, satisfies } from '../lib/semver.mjs'

test('parse reads versions and declared ranges', () => {
  assert.deepEqual(parse('0.88.2'), [0, 88, 2])
  assert.deepEqual(parse('~58.1.4'), [58, 1, 4])
  assert.deepEqual(parse('v1.2'), [1, 2, 0])
  assert.equal(parse('latest'), null)
  assert.equal(minor('0.88.2'), '0.88')
})

/** @type {[string, string, boolean][]} */
const cases = [
  ['0.88.2', '*', true],
  ['0.88.2', '>=0.79', true],
  ['0.78.3', '>=0.79', false],
  ['0.88.2', '0.87 - 0.89', true],
  ['0.89.9', '0.87 - 0.89', true],
  ['0.90.0', '0.87 - 0.89', false],
  ['0.86.0', '0.87-0.89', false],
  ['0.87.0', '0.87-0.89', true],
  ['0.14.2', '0.14.x', true],
  ['0.15.0', '0.14.x', false],
  ['0.10.3', '0.9.x || 0.10.x', true],
  ['0.11.0', '0.10.x - 0.11.x', true],
  ['0.12.0', '0.10.x - 0.11.x', false],
  ['7.6.0', '^7.5.5', true],
  ['8.0.0', '^7.5.5', false],
  ['0.13.9', '^0.13.3', true],
  ['0.14.0', '^0.13.3', false],
  ['5.11.9', '~5.11.1', true],
  ['5.12.0', '~5.11.1', false],
  ['4.7.1', '4.7.1', true],
  ['4.7.2', '4.7.1', false],
  ['19.3.0', '>=18.2.0', true],
  ['2.0.0', '>1', true],
  ['1.9.0', '>1', false],
  ['1.0.0', '<=1', true],
  ['4.31.0', '>=4.0.0', true],
  ['1.2.3', '>= 1.0.0 < 2', true],
]

for (const [version, range, expected] of cases) {
  test(`${version} ${expected ? 'is' : 'is not'} in ${range}`, () => {
    assert.equal(satisfies(version, range), expected)
  })
}

test('an unreadable range gives null', () => {
  assert.equal(satisfies('1.0.0', 'github:foo/bar'), null)
  assert.equal(satisfies('nope', '*'), null)
})
