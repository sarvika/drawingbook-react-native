import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Animated, Easing, View } from 'react-native'
import { nativeDriver, useReducedMotion } from '../theme/motion'
import { useTheme } from '../theme/ThemeProvider'
import { radius } from '../theme/tokens.generated'
import { AlertGlyph, TickGlyph } from './glyphs'
import { Text } from './Text'

/** The fill color by status. Color is never the only cue: say the status in words next to the bar (ProgressNote). */
export type ProgressState = 'ok' | 'warn' | 'bad'

const HEIGHT = { sm: 6, md: 8, lg: 12 } as const

export interface ProgressProps {
  /** From 0 to 1. Values outside are clamped. */
  value?: number
  /** No known end: a short bar slides along the track. `value` is ignored. */
  indeterminate?: boolean
  /** Colors the fill: ok, warn or bad. Default the accent. */
  state?: ProgressState
  /** A color from your data, such as a chart series, in place of the accent. */
  color?: string
  /** A tick at a point from 0 to 1, such as where "expected by today" sits. */
  marker?: number
  /** Names the bar for screen readers. */
  label?: string
  /** What screen readers say for the value, such as "17 of 40 tasks". Default the percent. */
  valueText?: string
  /** The thickness: `sm` 6, `md` 8 (default), `lg` 12. */
  size?: 'sm' | 'md' | 'lg'
  testID?: string
}

const STATE_COLOR = { ok: 'ok', warn: 'warn', bad: 'bad' } as const

/**
 * A progress bar on a pale accent track. The fill slides in once when the bar first shows and glides when the value
 * changes (250ms). With reduced motion it simply jumps.
 */
export function Progress({ value = 0, indeterminate, state, color, marker, label, valueText, size = 'md', testID }: ProgressProps) {
  const { colors } = useTheme()
  const reduced = useReducedMotion()
  const [width, setWidth] = useState(0)
  const v = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0))
  const fill = useRef(new Animated.Value(0)).current
  const slide = useRef(new Animated.Value(0)).current
  const h = HEIGHT[size]
  const barColor = state ? colors[STATE_COLOR[state]] : color ?? colors.accent

  useEffect(() => {
    if (indeterminate) return
    if (reduced) fill.setValue(v)
    else Animated.timing(fill, { toValue: v, duration: 250, easing: Easing.bezier(0.4, 0, 0.6, 1), useNativeDriver: false }).start()
  }, [v, indeterminate, reduced, fill])

  useEffect(() => {
    if (!indeterminate || reduced) return
    slide.setValue(0)
    const loop = Animated.loop(Animated.timing(slide, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.ease), useNativeDriver: nativeDriver }))
    loop.start()
    return () => loop.stop()
  }, [indeterminate, reduced, slide])

  const pct = Math.round(v * 100)
  const run = width * 0.35
  return (
    <View
      testID={testID}
      accessible
      role="progressbar"
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={indeterminate ? { busy: true } : undefined}
      accessibilityValue={indeterminate ? { text: valueText ?? 'Loading' } : { min: 0, max: 100, now: pct, text: valueText ?? `${pct}%` }}
      aria-valuemin={indeterminate ? undefined : 0}
      aria-valuemax={indeterminate ? undefined : 100}
      aria-valuenow={indeterminate ? undefined : pct}
      aria-valuetext={indeterminate ? valueText : valueText ?? `${pct}%`}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ justifyContent: 'center', paddingVertical: marker !== undefined ? 3 : 0 }}
    >
      <View style={{ height: h, borderRadius: radius.pill, overflow: 'hidden', backgroundColor: colors.track }}>
        {indeterminate ? (
          <Animated.View
            testID="progress-run"
            style={{
              position: 'absolute', top: 0, bottom: 0, width: reduced ? '100%' : run, borderRadius: radius.pill, backgroundColor: barColor,
              opacity: reduced ? 0.45 : 1,
              transform: reduced ? [] : [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [-run, width] }) }],
            }}
          />
        ) : (
          <Animated.View
            testID="progress-fill"
            style={{ height: '100%', borderRadius: radius.pill, backgroundColor: barColor, width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }}
          />
        )}
      </View>
      {marker !== undefined && (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            position: 'absolute', top: 0, bottom: 0, left: `${Math.max(0, Math.min(1, marker)) * 100}%`, width: 4, marginLeft: -2,
            borderRadius: 2, backgroundColor: colors.inverse, borderWidth: 1, borderColor: colors.surface,
          }}
        />
      )}
    </View>
  )
}

export interface ProgressNoteProps {
  state?: ProgressState
  children?: ReactNode
  /** On the right, such as "17 of 40". */
  detail?: ReactNode
}

/** The words under a bar: the status with its mark on the left, so the meaning is not only a color, and a detail on the right. */
export function ProgressNote({ state, children, detail }: ProgressNoteProps) {
  const { colors } = useTheme()
  const tone = state ? STATE_COLOR[state] : undefined
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 16, rowGap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 }}>
        {state === 'ok' && <TickGlyph color={colors.ok} size={14} />}
        {(state === 'warn' || state === 'bad') && <AlertGlyph color={colors[state]} size={14} />}
        {children !== undefined && <Text size="xs" tone={tone ?? 'subtle'}>{children}</Text>}
      </View>
      {detail !== undefined && <Text size="xs" tone="subtle" tabular>{detail}</Text>}
    </View>
  )
}
