import { View } from 'react-native'

/*
 * Small status marks drawn with Views, so the library needs no icon set: the tick for done, "i" for information and
 * "!" for a warning or an error. Each fills a square `size` wide and is hidden from screen readers; the words next to
 * it say the same thing.
 */

const hidden = { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const }

export function TickGlyph({ color, size = 16 }: { color: string; size?: number }) {
  const w = size * 0.56
  return (
    <View {...hidden} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: w, height: w * 0.5, marginTop: -size * 0.12, borderLeftWidth: Math.max(1.5, size / 8), borderBottomWidth: Math.max(1.5, size / 8), borderColor: color, transform: [{ rotate: '-45deg' }] }} />
    </View>
  )
}

/** "i" when `bang` is false, "!" when it is true. */
function Stroke({ color, size, bang }: { color: string; size: number; bang: boolean }) {
  const t = Math.max(1.75, size / 7.5)
  const dot = <View style={{ width: t, height: t, borderRadius: t / 2, backgroundColor: color }} />
  const bar = <View style={{ width: t, height: size * 0.42, borderRadius: t / 2, backgroundColor: color }} />
  return (
    <View {...hidden} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', gap: t * 0.9 }}>
      {bang ? bar : dot}
      {bang ? dot : bar}
    </View>
  )
}

export function InfoGlyph({ color, size = 16 }: { color: string; size?: number }) {
  return <Stroke color={color} size={size} bang={false} />
}

export function AlertGlyph({ color, size = 16 }: { color: string; size?: number }) {
  return <Stroke color={color} size={size} bang />
}
