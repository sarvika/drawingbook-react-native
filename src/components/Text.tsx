import { createContext, useContext, type ReactNode } from 'react'
import { Text as NativeText, type TextProps as NativeTextProps, type TextStyle } from 'react-native'
import type { Writable } from '../theme/color'
import { fontStyle, type FontWeight } from '../theme/fonts'
import { useTheme } from '../theme/ThemeProvider'
import { textScale, type TextSize } from '../theme/tokens.generated'

export type { TextSize }
/** Text colors by job. */
export type TextTone = 'ink' | 'ink-2' | 'muted' | 'subtle' | 'faint' | 'accent' | 'ok' | 'warn' | 'bad'
export type TextWeight = FontWeight

export interface TextProps extends Omit<NativeTextProps, 'children'> {
  size?: TextSize
  tone?: TextTone
  weight?: TextWeight
  /** Geist Mono, for code, keys and identifiers. */
  mono?: boolean
  /** Digits of equal width, for numbers that line up or change in place. */
  tabular?: boolean
  /** Cuts the text to one line with an ellipsis. */
  truncate?: boolean
  align?: 'start' | 'center' | 'end'
  children?: ReactNode
}

const TONE: Record<TextTone, 'ink' | 'ink2' | 'muted' | 'subtle' | 'faint' | 'accent' | 'ok' | 'warn' | 'bad'> = {
  ink: 'ink',
  'ink-2': 'ink2',
  muted: 'muted',
  subtle: 'subtle',
  faint: 'faint',
  accent: 'accent',
  ok: 'ok',
  warn: 'warn',
  bad: 'bad',
}

/** Set inside a Text, so a Text in it keeps what it leaves out from its parent, as on the web. */
const Nested = createContext(false)

/**
 * Text on the type scale: a size, a color by job and a weight, all from the tokens. At the top it defaults to 14px
 * regular ink; inside another Text each prop left out is taken from the parent.
 */
export function Text({ size, tone, weight, mono, tabular, truncate, align, style, children, ...rest }: TextProps) {
  const { colors, fonts } = useTheme()
  const nested = useContext(Nested)
  const s: Writable<TextStyle> = {}
  const sz = size ?? (nested ? undefined : 'base')
  if (sz) Object.assign(s, textScale[sz])
  const tn = tone ?? (nested ? undefined : 'ink')
  if (tn) s.color = colors[TONE[tn]]
  const w = weight ?? (nested && !mono ? undefined : 'regular')
  if (w) Object.assign(s, fontStyle(fonts, w, mono))
  if (tabular) s.fontVariant = ['tabular-nums']
  if (align) s.textAlign = align === 'start' ? 'left' : align === 'end' ? 'right' : 'center'
  return (
    <Nested.Provider value>
      <NativeText {...rest} numberOfLines={truncate ? 1 : rest.numberOfLines} style={[s, style]}>
        {children}
      </NativeText>
    </Nested.Provider>
  )
}

export interface HeadingProps extends Omit<TextProps, 'mono'> {
  /** 1 is the screen title (24px), 2 a card or section title (14px), 3 a group inside one (13px). */
  level: 1 | 2 | 3
}

const HEADING_SIZE: Record<HeadingProps['level'], TextSize> = { 1: '2xl', 2: 'base', 3: 'sm' }

/** A heading, semibold in ink. Screen readers hear it as a heading. */
export function Heading({ level, size, tone = 'ink', weight = 'semibold', ...rest }: HeadingProps) {
  return <Text accessibilityRole="header" size={size ?? HEADING_SIZE[level]} tone={tone} weight={weight} {...rest} />
}
