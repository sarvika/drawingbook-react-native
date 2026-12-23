import { useEffect, useRef, type ReactNode } from 'react'
import { Animated, View, type DimensionValue } from 'react-native'
import { nativeDriver, useReducedMotion } from '../theme/motion'
import { useTheme } from '../theme/ThemeProvider'
import { radius } from '../theme/tokens.generated'
import { Stack } from './Stack'
import { Heading, Text } from './Text'

export interface SkeletonProps {
  /** A number is pixels; a string a percent. Default the full width; a circle is as wide as it is tall. */
  width?: DimensionValue
  /** Default 12px for a line, 64px for a block and 32px for a circle. */
  height?: number
  /** Default `line`. */
  shape?: 'line' | 'block' | 'circle'
}

/** A gray pulsing block shown while data loads, sized to the content it stands in for. Hidden from screen readers. */
export function Skeleton({ width, height, shape = 'line' }: SkeletonProps) {
  const { colors } = useTheme()
  const reduced = useReducedMotion()
  const pulse = useRef(new Animated.Value(1)).current
  useEffect(() => {
    if (reduced) return
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.5, duration: 700, useNativeDriver: nativeDriver }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: nativeDriver }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [reduced, pulse])
  const h = height ?? (shape === 'block' ? 64 : shape === 'circle' ? 32 : 12)
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: width ?? (shape === 'circle' ? h : '100%'),
        height: h,
        borderRadius: shape === 'circle' ? h / 2 : shape === 'block' ? radius.control : radius.chip,
        backgroundColor: colors.skeleton,
        opacity: pulse,
      }}
    />
  )
}

export type StateTone = 'accent' | 'ok' | 'gray' | 'warn' | 'bad'

const TINT = {
  accent: ['accentSoft', 'accent'],
  ok: ['okSoft', 'ok'],
  gray: ['tonal', 'subtle'],
  warn: ['warnSoft', 'warn'],
  bad: ['badSoft', 'bad'],
} as const

export interface EmptyProps {
  /** What is missing: "No invoices yet". Sentence case, no full stop. */
  title: ReactNode
  /** Why, or what to do next, in a short line. */
  children?: ReactNode
  /** An icon in the circle, in the tone's color. */
  icon?: ReactNode
  /** The one main action. */
  action?: ReactNode
  /** The tint: accent for first use, ok for all done, gray for a filter that matches nothing. */
  tone?: StateTone
  /** Smaller, for a list inside a card or a sheet. */
  compact?: boolean
}

/** The empty state: a tinted circle, what is missing, why or what next, and one action. */
export function Empty({ title, children, icon, action, tone = 'accent', compact }: EmptyProps) {
  const { colors } = useTheme()
  const [fill, ink] = TINT[tone]
  const size = compact ? 40 : 56
  return (
    <Stack align="center" gap={compact ? 2 : 3} paddingY={compact ? 4 : 8} paddingX={4}>
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors[fill], alignItems: 'center', justifyContent: 'center' }}>
        {icon ?? <View style={{ width: size / 3, height: size / 3, borderRadius: size / 6, borderWidth: 2, borderColor: colors[ink] }} />}
      </View>
      <Stack align="center" gap={1}>
        <Heading level={2} size={compact ? 'base' : 'lg'} align="center">{title}</Heading>
        {children !== undefined && <Text tone="muted" align="center">{children}</Text>}
      </Stack>
      {action !== undefined && <View style={{ alignSelf: 'center' }}>{action}</View>}
    </Stack>
  )
}
