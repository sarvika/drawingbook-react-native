// @ts-check
/**
 * Adds the worklets Babel plugin (Reanimated) to a bare app's babel config. Only a config whose shape is recognised
 * is changed; anything else becomes a manual step.
 */

/**
 * Whether the config already has a worklets plugin.
 * @param {string} source
 */
export function hasWorkletsPlugin(source) {
  return /['"]react-native-(worklets|reanimated)\/plugin['"]/.test(source)
}

/**
 * The index of the bracket that closes the one at `open`, skipping strings and comments.
 * @param {string} s
 * @param {number} open
 * @returns {number}
 */
function closing(s, open) {
  let depth = 0
  for (let i = open; i < s.length; i++) {
    const ch = s[i]
    if (ch === '"' || ch === "'" || ch === '`') {
      const q = ch
      i++
      while (i < s.length && s[i] !== q) i += s[i] === '\\' ? 2 : 1
      continue
    }
    if (ch === '/' && s[i + 1] === '/') {
      i = s.indexOf('\n', i)
      if (i < 0) return -1
      continue
    }
    if (ch === '/' && s[i + 1] === '*') {
      i = s.indexOf('*/', i + 2) + 1
      if (i <= 0) return -1
      continue
    }
    if (ch === '[' || ch === '{' || ch === '(') depth++
    else if (ch === ']' || ch === '}' || ch === ')') {
      depth--
      if (depth === 0) return i
    }
  }
  return -1
}

/**
 * Returns the config with the plugin added last (Reanimated asks for it to be the last plugin), or null when the shape
 * is not one the CLI knows how to change safely.
 * @param {string} source
 * @param {string} plugin  `react-native-worklets/plugin` (Reanimated 4) or `react-native-reanimated/plugin` (3).
 * @returns {{ source: string, changed: boolean } | null}
 */
export function addWorkletsPlugin(source, plugin) {
  if (hasWorkletsPlugin(source)) return { source, changed: false }
  // One `module.exports = { ... }` object, no function config.
  const exp = source.match(/module\.exports\s*=\s*\{/)
  if (!exp || exp.index === undefined) return null
  if (/module\.exports\s*=\s*(function|\(|async)/.test(source)) return null
  const objOpen = exp.index + exp[0].length - 1
  const objClose = closing(source, objOpen)
  if (objClose < 0) return null
  const body = source.slice(objOpen, objClose + 1)

  const plugins = body.match(/(^|[\s,{])plugins\s*:\s*\[/)
  if (plugins && plugins.index !== undefined) {
    const open = objOpen + plugins.index + plugins[0].length - 1
    const close = closing(source, open)
    if (close < 0) return null
    const inner = source.slice(open + 1, close)
    const trimmed = inner.replace(/\s+$/, '')
    const multiline = inner.includes('\n')
    let next
    if (trimmed.trim() === '') next = `'${plugin}'`
    else {
      const sep = trimmed.endsWith(',') ? '' : ','
      if (multiline) {
        const indent = (inner.match(/\n([ \t]*)\S/) ?? [])[1] ?? '    '
        const tail = inner.slice(trimmed.length)
        next = `${trimmed}${sep}\n${indent}'${plugin}',${tail.includes('\n') ? tail : '\n'}`
        return { source: source.slice(0, open + 1) + next + source.slice(close), changed: true }
      }
      next = `${trimmed}${sep} '${plugin}'`
    }
    return { source: source.slice(0, open + 1) + next + source.slice(close), changed: true }
  }

  // No plugins key: add one after presets (or as the last key).
  const presets = body.match(/(^|[\s,{])presets\s*:\s*\[/)
  if (presets && presets.index !== undefined) {
    const open = objOpen + presets.index + presets[0].length - 1
    const close = closing(source, open)
    if (close < 0) return null
    let after = close + 1
    const comma = source.slice(after).match(/^\s*,/)
    if (comma) after += comma[0].length
    const multiline = source.slice(objOpen, objClose).includes('\n')
    if (multiline) {
      const indent = (source.slice(objOpen).match(/\n([ \t]*)presets/) ?? [])[1] ?? '  '
      return {
        source: `${source.slice(0, close + 1)},\n${indent}plugins: ['${plugin}'],${source.slice(after).replace(/^[ \t]*(?=\n)/, '')}`,
        changed: true,
      }
    }
    return { source: `${source.slice(0, close + 1)}, plugins: ['${plugin}']${comma ? ',' : ''}${source.slice(after)}`, changed: true }
  }
  return null
}
