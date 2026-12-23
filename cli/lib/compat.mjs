// @ts-check
import { readFileSync } from 'node:fs'
import { minor, parse, compare } from './semver.mjs'

/**
 * @typedef {object} CompatRow
 * @property {number} expoSdk
 * @property {string} reactNative  The release the row was tested with.
 * @property {string} react
 * @property {Record<string, string>} packages
 */

/**
 * @typedef {object} Compat
 * @property {string} updated
 * @property {{ react: string, 'react-native': string }} library
 * @property {Record<string, CompatRow>} rows
 * @property {Record<string, string>} any  Packages that work with every row, at one version.
 */

/** @type {Compat} */
export const compat = JSON.parse(readFileSync(new URL('../compat.json', import.meta.url), 'utf8'))

/**
 * The tested row for a React Native version.
 * @param {string | null} rnVersion
 * @returns {{ key: string, row: CompatRow } | null}
 */
export function rowFor(rnVersion) {
  const key = minor(rnVersion)
  if (!key) return null
  const row = compat.rows[key]
  return row ? { key, row } : null
}

/** The React Native minors the matrix covers, oldest first. */
export function rowKeys() {
  return Object.keys(compat.rows).sort((a, b) => compare(/** @type {any} */ (parse(a)), /** @type {any} */ (parse(b))))
}

/**
 * The version the matrix gives a package for a React Native version: the row's, or the one for every row.
 * @param {string} name
 * @param {string | null} rnVersion
 * @returns {string | null}
 */
export function testedVersion(name, rnVersion) {
  if (compat.any[name]) return compat.any[name] ?? null
  return rowFor(rnVersion)?.row.packages[name] ?? null
}

/**
 * Whether Reanimated in this setup is version 4 or later, which moved worklets into react-native-worklets (its own
 * package and Babel plugin).
 * @param {string | null} rnVersion
 * @param {string | null} reanimatedVersion  The installed one, if any.
 */
export function usesWorklets(rnVersion, reanimatedVersion) {
  const installed = parse(reanimatedVersion)
  if (installed) return installed[0] >= 4
  const tested = parse(rowFor(rnVersion)?.row.packages['react-native-reanimated'])
  if (tested) return tested[0] >= 4
  const rn = parse(rnVersion)
  return rn ? compare(rn, [0, 80, 0]) >= 0 : true
}

/** The newest React Native release in the matrix: what a new bare app is created with. */
export function newestReactNative() {
  const keys = rowKeys()
  return compat.rows[/** @type {string} */ (keys[keys.length - 1])]?.reactNative ?? null
}
