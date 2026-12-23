import type { ReactNode } from 'react'
import { View } from 'react-native'
import { useTheme } from '../theme/ThemeProvider'
import type { Colors } from '../theme/tokens.generated'
import { radius } from '../theme/tokens.generated'
import { Text } from './Text'

export type Tone = 'gray' | 'green' | 'red' | 'amber' | 'indigo'
export type BadgeVariant = 'outline' | 'soft' | 'solid'
export type BadgeSize = 'sm' | 'md' | 'lg'

const TONE: Record<Tone, { ink: keyof Colors; soft: keyof Colors; line: keyof Colors; solid: keyof Colors }> = {
  gray: { ink: 'muted', soft: 'tonal', line: 'line', solid: 'ink2' },
  green: { ink: 'ok', soft: 'okSoft', line: 'okLine', solid: 'ok' },
  red: { ink: 'bad', soft: 'badSoft', line: 'badLine', solid: 'bad' },
  amber: { ink: 'warn', soft: 'warnSoft', line: 'warnLine', solid: 'warn' },
  indigo: { ink: 'accent', soft: 'accentSoft', line: 'infoLine', solid: 'accent' },
}
const HEIGHT: Record<BadgeSize, number> = { sm: 16, md: 20, lg: 24 }

export interface BadgeProps {
  /** The words carry the meaning; the color repeats it. Default gray. */
  tone?: Tone
  /** `outline` (default): a white pill with an edge and a dot. `soft`: a tinted fill. `solid`: a strong fill. */
  variant?: BadgeVariant
  size?: BadgeSize
  /** `pill` (default) or `square`, with 4px corners. */
  shape?: 'pill' | 'square'
  /** The dot before the text. On by default. */
  dot?: boolean
  /** An icon in place of the dot. */
  icon?: ReactNode
  children?: ReactNode
}

/** The state of a thing (Paid, Overdue) or a role, in a small pill. Read-only. */
export function Badge({ tone = 'gray', variant = 'outline', size = 'md', shape = 'pill', dot = true, icon, children }: BadgeProps) {
  const { colors } = useTheme()
  const t = TONE[tone]
  const solid = variant === 'solid'
  const ink = solid ? (tone === 'gray' ? colors.surface : colors.onAccent) : colors[t.ink]
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 5,
        height: HEIGHT[size],
        paddingHorizontal: size === 'sm' ? 6 : 8,
        borderRadius: shape === 'pill' ? radius.pill : radius.chip,
        backgroundColor: solid ? colors[t.solid] : variant === 'soft' ? colors[t.soft] : colors.surface,
        borderWidth: variant === 'outline' ? 1 : 0,
        borderColor: colors[t.line],
      }}
    >
      {icon ?? (dot && !solid ? <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors[t.ink] }} /> : null)}
      <Text size={size === 'lg' ? 'sm' : 'xs'} weight="medium" style={{ color: ink }}>
        {children}
      </Text>
    </View>
  )
}
