import { useRef, useState } from 'react'
import { PanResponder, Platform, View, type AccessibilityActionEvent, type GestureResponderEvent } from 'react-native'
import { alpha } from '../theme/color'
import { opacity } from '../theme/opacity'
import { useTheme } from '../theme/ThemeProvider'
import { radius } from '../theme/tokens.generated'

/* Value maths, kept apart from the drawing so it can be tested on its own ------------------------------------------ */

/** Rounds to the nearest step from min, keeps it within [min, max], and drops floating-point noise. */
export function snapValue(v: number, min: number, max: number, step: number): number {
  const clamped = Math.min(max, Math.max(min, v))
  if (step <= 0) return clamped
  const snapped = min + Math.round((clamped - min) / step) * step
  const places = (String(step).split('.')[1] ?? '').length
  return Math.min(max, Number(snapped.toFixed(places)))
}

/** The value at a point x along a track `width` wide. */
export function valueAt(x: number, width: number, min: number, max: number, step: number): number {
  if (width <= 0) return min
  return snapValue(min + (x / width) * (max - min), min, max, step)
}

/** Where a value sits along the track, from 0 to 1. */
export function fraction(v: number, min: number, max: number): number {
  return max === min ? 0 : (Math.min(max, Math.max(min, v)) - min) / (max - min)
}

/* The shared track ------------------------------------------------------------------------------------------------- */

const THUMB = 24
const TRACK = 4
const HIT = 44

interface SliderBase {
  min?: number
  max?: number
  step?: number
  /** Called when a drag or a key press ends, as when saving the value. */
  onChangeEnd?: () => void
  /** Names the slider for screen readers. */
  label: string
  /** How screen readers say a value, such as `(v) => \`${v}%\``. */
  formatValue?: (v: number) => string
  /** Bigger steps for the Page Up and Page Down keys on the web. Default 10 steps. */
  pageStep?: number
  disabled?: boolean
  testID?: string
}

/** `get` reads the latest value, which can be ahead of `value` when key presses come faster than renders. */
type ThumbSpec = { value: number; get: () => number; set: (v: number) => void; label: string; min: number; max: number }

/**
 * The track, the fill and the thumbs. A drag anywhere on the track moves the nearest thumb, so the touch target is the
 * whole 44-point-tall track, not the 24-point thumb. Each thumb is its own adjustable element for screen readers: swipe
 * up or down to change it. On the web it takes focus, and the arrow, Page and Home/End keys move it.
 */
function Track({ thumbs, min, max, step, pageStep, formatValue, onChangeEnd, disabled, testID }: { thumbs: ThumbSpec[]; min: number; max: number; step: number; pageStep: number; formatValue: (v: number) => string; onChangeEnd?: () => void; disabled?: boolean; testID?: string }) {
  const { colors } = useTheme()
  const [width, setWidth] = useState(0)
  const [dragging, setDragging] = useState(-1)
  const [focus, setFocus] = useState(-1)
  // The responder is made once; these refs let it see the latest props.
  const live = useRef({ thumbs, width, min, max, step, disabled, onChangeEnd })
  live.current = { thumbs, width, min, max, step, disabled, onChangeEnd }
  const grab = useRef({ index: 0, x0: 0 })

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !live.current.disabled,
      onMoveShouldSetPanResponder: (_, g) => !live.current.disabled && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e: GestureResponderEvent) => {
        const { thumbs: t, width: w, min: lo, max: hi, step: s } = live.current
        const x = e.nativeEvent.locationX
        const v = valueAt(x, w, lo, hi, s)
        // The nearest thumb takes the touch; with two at the same place, the one the touch is past.
        let index = 0
        let best = Infinity
        t.forEach((th, i) => {
          const d = Math.abs(th.value - v)
          if (d < best || (d === best && v > th.value)) { best = d; index = i }
        })
        grab.current = { index, x0: x }
        setDragging(index)
        t[index]?.set(v)
      },
      onPanResponderMove: (_, g) => {
        const { thumbs: t, width: w, min: lo, max: hi, step: s } = live.current
        t[grab.current.index]?.set(valueAt(grab.current.x0 + g.dx, w, lo, hi, s))
      },
      onPanResponderRelease: () => { setDragging(-1); live.current.onChangeEnd?.() },
      onPanResponderTerminate: () => { setDragging(-1); live.current.onChangeEnd?.() },
    }),
  ).current

  const values = thumbs.map((t) => t.value)
  const from = thumbs.length > 1 ? fraction(values[0] ?? min, min, max) : 0
  const to = fraction(values[values.length - 1] ?? min, min, max)
  const keyStep = (th: ThumbSpec, key: string) => {
    const by: Record<string, number> = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: pageStep, PageDown: -pageStep }
    if (key === 'Home') return th.min
    if (key === 'End') return th.max
    return by[key] === undefined ? null : th.get() + by[key]
  }
  return (
    <View
      testID={testID}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      {...responder.panHandlers}
      style={[
        { height: HIT, justifyContent: 'center', opacity: disabled ? opacity.disabled : 1 },
        Platform.OS === 'web' && ({ userSelect: 'none', touchAction: 'pan-y', cursor: disabled ? 'default' : 'pointer' } as object),
      ]}
    >
      {/* pointerEvents none: every touch lands on the track itself, so locationX is always along the track. */}
      <View pointerEvents="none" style={{ height: TRACK, borderRadius: radius.pill, backgroundColor: colors.tonalActive }}>
        <View style={{ position: 'absolute', top: 0, bottom: 0, left: `${from * 100}%`, width: `${(to - from) * 100}%`, borderRadius: radius.pill, backgroundColor: colors.accent }} />
      </View>
      {thumbs.map((th, i) => {
        const f = fraction(th.value, min, max)
        const text = formatValue(th.value)
        const change = (next: number | null) => {
          if (next === null) return false
          th.set(snapValue(next, th.min, th.max, step))
          return true
        }
        const webKeys = Platform.OS === 'web'
          ? {
              onKeyDown: (e: { key: string; preventDefault: () => void }) => {
                if (disabled) return
                if (change(keyStep(th, e.key))) e.preventDefault()
              },
              onKeyUp: (e: { key: string }) => { if (keyStep(th, e.key) !== null) onChangeEnd?.() },
              onFocus: () => setFocus(i),
              onBlur: () => setFocus(-1),
            }
          : null
        return (
          <View
            key={i}
            pointerEvents="none"
            accessible
            focusable={!disabled}
            role="slider"
            accessibilityRole="adjustable"
            accessibilityLabel={th.label}
            accessibilityState={{ disabled: !!disabled }}
            accessibilityValue={{ min: th.min, max: th.max, now: th.value, text }}
            aria-valuemin={th.min}
            aria-valuemax={th.max}
            aria-valuenow={th.value}
            aria-valuetext={text}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(e: AccessibilityActionEvent) => {
              if (disabled) return
              change(th.get() + (e.nativeEvent.actionName === 'increment' ? step : -step))
              onChangeEnd?.()
            }}
            {...(webKeys as object)}
            style={[
              {
                position: 'absolute', left: `${f * 100}%`, marginLeft: -THUMB / 2, width: THUMB, height: THUMB, borderRadius: THUMB / 2,
                backgroundColor: colors.fieldBg, borderWidth: 2, borderColor: colors.accent,
                boxShadow: dragging === i || focus === i ? `0 0 0 6px ${alpha(colors.accent, 0.18)}` : '0 1px 2px rgba(0, 0, 0, 0.2)',
              },
              Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
            ]}
          />
        )
      })}
    </View>
  )
}

/* Slider ----------------------------------------------------------------------------------------------------------- */

export interface SliderProps extends SliderBase {
  value: number
  onChange: (value: number) => void
}

/** Picks a number in a range by dragging, such as a volume, a budget or a distance. Default range 0 to 100 in steps of 1. */
export function Slider({ value, onChange, min = 0, max = 100, step = 1, pageStep, onChangeEnd, label, formatValue = String, disabled, testID }: SliderProps) {
  const last = useRef(value)
  last.current = value
  const set = (v: number) => {
    if (v !== last.current) {
      last.current = v
      onChange(v)
    }
  }
  return (
    <Track
      thumbs={[{ value, get: () => last.current, set, label, min, max }]}
      min={min} max={max} step={step} pageStep={pageStep ?? step * 10}
      formatValue={formatValue} onChangeEnd={onChangeEnd} disabled={disabled} testID={testID}
    />
  )
}

/* RangeSlider ------------------------------------------------------------------------------------------------------ */

export interface RangeSliderProps extends SliderBase {
  /** The low and the high end. */
  value: readonly [number, number]
  onChange: (value: [number, number]) => void
  /** The least gap between the two ends. Default 0. */
  minGap?: number
  /** Screen-reader names of the two thumbs. Default "Minimum …" and "Maximum …" after the label. */
  thumbLabels?: readonly [string, string]
}

/** Picks a span within a range with two thumbs, such as a price filter. The thumbs cannot pass each other. */
export function RangeSlider({ value, onChange, min = 0, max = 100, step = 1, pageStep, minGap = 0, onChangeEnd, label, thumbLabels, formatValue = String, disabled, testID }: RangeSliderProps) {
  const last = useRef(value)
  last.current = value
  const [lo, hi] = value
  const set = (i: 0 | 1) => (v: number) => {
    const [a, b] = last.current
    const next: [number, number] = i === 0 ? [Math.min(v, b - minGap), b] : [a, Math.max(v, a + minGap)]
    next[i] = snapValue(next[i], min, max, step)
    if (next[0] !== a || next[1] !== b) {
      last.current = next
      onChange(next)
    }
  }
  return (
    <Track
      thumbs={[
        { value: lo, get: () => last.current[0], set: set(0), label: thumbLabels?.[0] ?? `Minimum ${label}`, min, max: hi - minGap },
        { value: hi, get: () => last.current[1], set: set(1), label: thumbLabels?.[1] ?? `Maximum ${label}`, min: lo + minGap, max },
      ]}
      min={min} max={max} step={step} pageStep={pageStep ?? step * 10}
      formatValue={formatValue} onChangeEnd={onChangeEnd} disabled={disabled} testID={testID}
    />
  )
}
