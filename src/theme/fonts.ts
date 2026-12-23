import type { TextStyle } from 'react-native'

/**
 * The font families of each weight. React Native picks a custom font by its family name, not by fontWeight, so each
 * weight is a family of its own. Left out, the system font is used with the weight.
 */
export interface FontFamilies {
  regular?: string
  medium?: string
  semibold?: string
  mono?: string
  monoMedium?: string
}

/**
 * The names `@expo-google-fonts/geist` and `@expo-google-fonts/geist-mono` load Geist under. Pass them to
 * ThemeProvider's `fonts` once they are loaded (see docs/fonts.md); a bare React Native app links the font files
 * under the same names.
 */
export const geistFonts: Required<FontFamilies> = {
  regular: 'Geist_400Regular',
  medium: 'Geist_500Medium',
  semibold: 'Geist_600SemiBold',
  mono: 'GeistMono_400Regular',
  monoMedium: 'GeistMono_500Medium',
}

export type FontWeight = 'regular' | 'medium' | 'semibold'

const WEIGHT: Record<FontWeight, TextStyle['fontWeight']> = { regular: '400', medium: '500', semibold: '600' }

/** The style for a weight, in the sans or the mono family. */
export function fontStyle(fonts: FontFamilies, weight: FontWeight, mono = false): TextStyle {
  const family = mono ? (weight === 'regular' ? fonts.mono : fonts.monoMedium ?? fonts.mono) : fonts[weight]
  if (family) return { fontFamily: family }
  return mono ? { fontFamily: MONO_FALLBACK, fontWeight: WEIGHT[weight] } : { fontWeight: WEIGHT[weight] }
}

const MONO_FALLBACK = 'monospace'
