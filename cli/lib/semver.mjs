// @ts-check
/**
 * The part of semver the CLI needs: read a version, compare two, and test a version against the ranges npm packages
 * declare (`*`, `1.2.3`, `^`, `~`, `>=` and the other comparators, `x` and partial versions, `a - b`, `||`).
 * Pre-release tags are ignored when comparing.
 */

/** @typedef {[number, number, number]} Version */

/**
 * Reads the first version in a string: `0.88.2`, `~58.1.4`, `v1.2`. Missing parts are 0.
 * @param {string | undefined | null} text
 * @returns {Version | null}
 */
export function parse(text) {
  if (!text) return null
  const m = String(text).match(/(\d+)(?:\.(\d+))?(?:\.(\d+))?/)
  if (!m) return null
  return [Number(m[1]), Number(m[2] ?? 0), Number(m[3] ?? 0)]
}

/**
 * @param {Version} a
 * @param {Version} b
 * @returns {number} below 0 when a is lower, 0 when equal, above 0 when a is higher
 */
export function compare(a, b) {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2]
}

/** @param {Version} v */
export function format(v) {
  return v.join('.')
}

/** `0.88` for 0.88.2: React Native's releases are told apart by the minor version. */
export function minor(/** @type {string | undefined | null} */ text) {
  const v = parse(text)
  return v ? `${v[0]}.${v[1]}` : null
}

/**
 * A partial version: the number of parts given, the `x`/`*` parts as missing.
 * @param {string} text
 * @returns {{ v: Version, parts: number } | null}
 */
function partial(text) {
  const t = text.trim().replace(/^v/, '').replace(/[-+].*$/, '')
  if (t === '' || t === '*' || t === 'x' || t === 'X') return { v: [0, 0, 0], parts: 0 }
  const bits = t.split('.')
  /** @type {number[]} */
  const nums = []
  for (const b of bits) {
    if (b === 'x' || b === 'X' || b === '*') break
    if (!/^\d+$/.test(b)) return null
    nums.push(Number(b))
  }
  return { v: [nums[0] ?? 0, nums[1] ?? 0, nums[2] ?? 0], parts: Math.min(nums.length, 3) }
}

/**
 * The version after the last given part: 0.87 -> 0.88.0, 1 -> 2.0.0.
 * @param {Version} v
 * @param {number} parts
 * @returns {Version}
 */
function bump(v, parts) {
  if (parts <= 1) return [v[0] + 1, 0, 0]
  if (parts === 2) return [v[0], v[1] + 1, 0]
  return [v[0], v[1], v[2] + 1]
}

/** @typedef {{ op: '>=' | '<' | '>' | '<=' | '=', v: Version }} Comparator */

/**
 * @param {string} token
 * @returns {Comparator[] | null}
 */
function comparators(token) {
  const m = token.match(/^(\^|~>?|>=|<=|>|<|=)?\s*(.*)$/)
  if (!m) return null
  const op = m[1] ?? ''
  const p = partial(m[2] ?? '')
  if (!p) return null
  const { v, parts } = p
  if (parts === 0) return op === '<' || op === '>' ? [{ op: '<', v: [0, 0, 0] }] : []
  switch (op) {
    case '':
    case '=':
      return parts === 3 ? [{ op: '=', v }] : [{ op: '>=', v }, { op: '<', v: bump(v, parts) }]
    case '^': {
      // ^1.2.3 := <2, ^0.2.3 := <0.3, ^0.0.3 := <0.0.4
      /** @type {Version} */
      let hi
      if (v[0] > 0 || parts === 1) hi = [v[0] + 1, 0, 0]
      else if (v[1] > 0 || parts === 2) hi = [0, v[1] + 1, 0]
      else hi = [0, 0, v[2] + 1]
      return [{ op: '>=', v }, { op: '<', v: hi }]
    }
    case '~':
    case '~>':
      return [{ op: '>=', v }, { op: '<', v: parts === 1 ? [v[0] + 1, 0, 0] : [v[0], v[1] + 1, 0] }]
    case '>':
      return parts === 3 ? [{ op: '>', v }] : [{ op: '>=', v: bump(v, parts) }]
    case '<=':
      return parts === 3 ? [{ op: '<=', v }] : [{ op: '<', v: bump(v, parts) }]
    case '>=':
    case '<':
      return [{ op, v }]
  }
  return null
}

/**
 * @param {Version} v
 * @param {Comparator} c
 */
function test(v, c) {
  const d = compare(v, c.v)
  switch (c.op) {
    case '>=': return d >= 0
    case '>': return d > 0
    case '<=': return d <= 0
    case '<': return d < 0
    default: return d === 0
  }
}

/**
 * Whether a version is in a range. An unreadable range or version gives null: the caller decides what that means.
 * @param {string | Version} version
 * @param {string} range
 * @returns {boolean | null}
 */
export function satisfies(version, range) {
  const v = typeof version === 'string' ? parse(version) : version
  if (!v) return null
  for (const alt of String(range).split('||')) {
    const set = alt.trim()
    /** @type {Comparator[]} */
    const all = []
    const hyphen = set.match(/^(\S+)\s+-\s+(\S+)$/)
    if (hyphen) {
      const lo = partial(hyphen[1] ?? '')
      const hi = partial(hyphen[2] ?? '')
      if (!lo || !hi) return null
      all.push({ op: '>=', v: lo.v })
      if (hi.parts === 3) all.push({ op: '<=', v: hi.v })
      else if (hi.parts > 0) all.push({ op: '<', v: bump(hi.v, hi.parts) })
    } else {
      const tokens = set.replace(/(\^|~>?|>=|<=|>|<|=)\s+/g, '$1').split(/\s+/).filter(Boolean)
      if (tokens.length === 0) tokens.push('*')
      for (const t of tokens) {
        const c = comparators(t)
        if (!c) return null
        all.push(...c)
      }
    }
    if (all.every((c) => test(v, c))) return true
  }
  return false
}
