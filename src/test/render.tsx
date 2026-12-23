import type { ReactElement } from 'react'
import { render } from '@testing-library/react-native'
import { ThemeProvider, type ThemeMode } from '../theme/ThemeProvider'

/** Renders inside a ThemeProvider, light by default. */
export function renderWithTheme(ui: ReactElement, mode: ThemeMode = 'light') {
  return render(<ThemeProvider mode={mode}>{ui}</ThemeProvider>)
}
