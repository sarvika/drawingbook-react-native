/*
 * Text search shared by Select, MultiSelect and Autocomplete, so all three match the same way.
 */

/** Lower case without accents, so "jose" finds "José" and "ZURICH" finds "Zürich". */
export function foldText(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

/**
 * The items whose text contains the query, ignoring case and accents. Items whose text starts with the query come
 * first, then those with a word that starts with it, then the rest, each group in its original order.
 */
export function filterByText<T>(items: readonly T[], query: string, text: (item: T) => string): T[] {
  const q = foldText(query.trim())
  if (!q) return items.slice()
  const starts: T[] = []
  const words: T[] = []
  const inside: T[] = []
  for (const item of items) {
    const t = foldText(text(item))
    const at = t.indexOf(q)
    if (at === 0) starts.push(item)
    else if (at > 0 && new RegExp(`[^\\p{L}\\p{N}]${escape(q)}`, 'u').test(t)) words.push(item)
    else if (at > 0) inside.push(item)
  }
  return [...starts, ...words, ...inside]
}

/**
 * Where the query first occurs in the text, ignoring case and accents, as [start, end) in the original text; null when
 * it does not. For drawing the matched part in bold.
 */
export function matchRange(text: string, query: string): [number, number] | null {
  const q = foldText(query.trim())
  if (!q) return null
  // Folding removes combining marks, so build a map from folded positions back to the original text.
  const map: number[] = []
  let folded = ''
  for (let i = 0; i < text.length; ) {
    const ch = String.fromCodePoint(text.codePointAt(i)!)
    const f = foldText(ch)
    for (let k = 0; k < f.length; k++) map.push(i)
    folded += f
    i += ch.length
  }
  map.push(text.length)
  const at = folded.indexOf(q)
  if (at < 0) return null
  const end = at + q.length
  return [map[at] ?? 0, end < map.length - 1 ? (map[end] ?? text.length) : text.length]
}

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
