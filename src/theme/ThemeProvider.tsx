import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { useColorScheme } from 'react-native'
import type { FontFamilies } from './fonts'
import { darkColors, lightColors, shadows, type Colors, type Shadows } from './tokens.generated'

/** `system` follows the phone's setting. */
export type ThemeMode = 'light' | 'dark' | 'system'
export type ColorScheme = 'light' | 'dark'

export interface Theme {
  /** The theme in use: the mode, with `system` resolved. */
  scheme: ColorScheme
  /** The chosen mode. */
  mode: ThemeMode
  setMode: (mode: ThemeMode) => void
  colors: Colors
  shadows: Shadows
  fonts: FontFamilies
}

const ThemeContext = createContext<Theme | null>(null)

interface ThemeProviderProps {
  /** The mode to start in. Default `system`. */
  mode?: ThemeMode
  /** The families of each weight, once the app has loaded them. Default the system font. */
  fonts?: FontFamilies
  children: ReactNode
}

/** Gives the components below it the tokens of the light or dark theme, and the fonts. Put it once at the app's root. */
export function ThemeProvider({ mode: initial = 'system', fonts = {}, children }: ThemeProviderProps) {
  const [mode, setMode] = useState<ThemeMode>(initial)
  const system = useColorScheme()
  const scheme: ColorScheme = mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode
  const value = useMemo<Theme>(
    () => ({
      scheme,
      mode,
      setMode,
      colors: scheme === 'dark' ? darkColors : lightColors,
      shadows: shadows[scheme],
      fonts,
    }),
    [scheme, mode, fonts],
  )
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

/** The theme of the nearest ThemeProvider. Outside one it is the light theme with the system font. */
export function useTheme(): Theme {
  return useContext(ThemeContext) ?? FALLBACK
}

const FALLBACK: Theme = {
  scheme: 'light',
  mode: 'light',
  setMode: () => {},
  colors: lightColors,
  shadows: shadows.light,
  fonts: {},
}
