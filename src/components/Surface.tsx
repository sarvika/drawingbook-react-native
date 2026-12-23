import type { ReactNode } from 'react'
import { View, type ViewStyle } from 'react-native'
import { space, type Writable } from '../theme/color'
import { useTheme } from '../theme/ThemeProvider'
import { radius as corners } from '../theme/tokens.generated'
import { Stack, type StackProps } from './Stack'
import { Heading, Text } from './Text'

export type SurfaceTone = 'surface' | 'panel' | 'canvas' | 'tonal' | 'accent' | 'ok' | 'warn' | 'bad'
export type SurfaceElevation = 'none' | 'card' | 'menu' | 'dialog'
export type SurfaceRadius = 'none' | keyof typeof corners

export interface SurfaceProps extends StackProps {
  /** Default `surface`, the white of cards. */
  tone?: SurfaceTone
  /** Default `card`. */
  elevation?: SurfaceElevation
  /** Default `float`, the corner of cards. */
  radius?: SurfaceRadius
  /** Draws a `line` edge, for a flat surface inside a card or a panel. */
  outline?: boolean
}

const FILL: Record<SurfaceTone, 'surface' | 'panel' | 'canvas' | 'tonal' | 'accentSoft' | 'okSoft' | 'warnSoft' | 'badSoft'> = {
  surface: 'surface',
  panel: 'panel',
  canvas: 'canvas',
  tonal: 'tonal',
  accent: 'accentSoft',
  ok: 'okSoft',
  warn: 'warnSoft',
  bad: 'badSoft',
}

/** A box with a fill, a corner and a shadow from the tokens, that lays out its children like a Stack. */
export function Surface({ tone = 'surface', elevation = 'card', radius = 'float', outline, style, ...rest }: SurfaceProps) {
  const { colors, shadows } = useTheme()
  const s: Writable<ViewStyle> = {
    backgroundColor: colors[FILL[tone]],
    borderRadius: radius === 'none' ? 0 : corners[radius],
  }
  if (elevation !== 'none') s.boxShadow = shadows[elevation]
  if (outline) {
    s.borderWidth = 1
    s.borderColor = colors.line
  }
  return <Stack {...rest} style={[s, style]} />
}

export interface CardProps {
  title?: ReactNode
  /** A short line under the title. */
  note?: ReactNode
  /** Buttons on the right of the title. */
  actions?: ReactNode
  /** Buttons for the whole card, on a panel band along the bottom. */
  footer?: ReactNode
  /** `raised` (default) lifts the card with a shadow; `outline` draws an edge, for a card inside a card or a panel. */
  variant?: 'raised' | 'outline'
  /** Space around the body, in steps of 4px. Default 5 (20px). */
  padding?: number
  children?: ReactNode
  style?: ViewStyle
}

/** A white raised panel, with an optional header row and a footer band. */
export function Card({ title, note, actions, footer, variant = 'raised', padding = 5, children, style }: CardProps) {
  const { colors } = useTheme()
  const head = title !== undefined || actions !== undefined
  return (
    <Surface elevation={variant === 'raised' ? 'card' : 'none'} outline={variant === 'outline'} style={[{ overflow: 'hidden' }, style]}>
      {head && (
        <Stack direction="row" align="flex-start" gap={3} paddingX={padding} style={{ paddingTop: space(padding) }}>
          <Stack grow gap={0.5}>
            {typeof title === 'string' ? <Heading level={2}>{title}</Heading> : title}
            {typeof note === 'string' ? <Text size="sm" tone="subtle">{note}</Text> : note}
          </Stack>
          {actions}
        </Stack>
      )}
      <View style={{ padding: space(padding), paddingTop: head ? space(3) : space(padding) }}>{children}</View>
      {footer !== undefined && (
        <Stack direction="row" justify="flex-end" gap={2} paddingX={padding} paddingY={3} style={{ backgroundColor: colors.panel, borderTopWidth: 1, borderTopColor: colors.lineSoft }}>
          {footer}
        </Stack>
      )}
    </Surface>
  )
}
