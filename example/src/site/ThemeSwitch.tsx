import { useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Easing, Platform, Pressable, View, type GestureResponderEvent } from 'react-native'
import Svg, { Circle, Defs, Line, LinearGradient, Rect, Stop } from 'react-native-svg'
import { useReducedMotion, useTheme } from '@sarvika/drawingbook-react-native'
import { reveal } from './reveal'

/*
 * The Light and Dark switch of the web Drawing Book (ThemeSwitch.tsx and `.theme-switch` in base.css), on native views.
 * A pill 48 by 26 with a 20 px thumb that travels 22: a sun on a pale sky with clouds turns into a moon on a night sky
 * with twinkling stars. The artwork keeps fixed colors so it reads the same in both themes. On the web, pressing it also
 * opens the new theme as a circle from the thumb, as the web package does (reveal.web.ts).
 */

const W = 48
const H = 26
const THUMB = 20
const TRAVEL = 22
const ART = {
  dayFrom: '#9DBCFF', dayTo: '#D8D0FF', nightFrom: '#0F0D33', nightTo: '#2C2170',
  sun: '#FFB629', moon: '#F1EEFF', crater: '#CDC7F0', star: '#FFFFFF',
}
const CLOUDS = [
  { left: 22, bottom: 4, width: 15, height: 6, opacity: 0.92 },
  { left: 30, bottom: 7, width: 11, height: 7, opacity: 0.78 },
  { left: 35, bottom: 2, width: 11, height: 5, opacity: 0.65 },
]
const STARS = [
  { left: 8, top: 7, period: 2600, phase: 0 },
  { left: 16, top: 16, period: 3100, phase: 0.8 },
  { left: 13, top: 4, period: 2200, phase: 1.4 },
  { left: 6, top: 17, period: 3400, phase: 0.3 },
  { left: 19, top: 9, period: 2800, phase: 2 },
]

const IS_WEB = Platform.OS === 'web'
const native = !IS_WEB
/** cubic-bezier(.34, 1.5, .55, 1): the thumb and the rays overshoot a little. */
const BOUNCE = Easing.bezier(0.34, 1.5, 0.55, 1)
/** cubic-bezier(.34, 1.3, .5, 1): the clouds and the stars settle more softly. */
const SOFT = Easing.bezier(0.34, 1.3, 0.5, 1)

export function ThemeSwitch() {
  const { scheme, setMode } = useTheme()
  const dark = scheme === 'dark'
  const reduce = useReducedMotion()
  const [hovered, setHovered] = useState(false)
  const [pressed, setPressed] = useState(false)

  // 0 is day, 1 is night. Each part has its own value because the timings differ, as in the CSS.
  const v = useMemo(() => {
    const at = dark ? 1 : 0
    return { thumb: new Animated.Value(at), night: new Animated.Value(at), clouds: new Animated.Value(at), stars: new Animated.Value(at), rays: new Animated.Value(at), craters: new Animated.Value(at) }
    // Only the first render sets the start; later changes animate.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const twinkle = useMemo(() => STARS.map(() => new Animated.Value(1)), [])
  const scale = useRef(new Animated.Value(1)).current

  useEffect(() => {
    const to = dark ? 1 : 0
    if (reduce) { Object.values(v).forEach((a) => a.setValue(to)); return }
    const run = (a: Animated.Value, duration: number, easing: (t: number) => number, delay = 0) =>
      Animated.timing(a, { toValue: to, duration, easing, delay, useNativeDriver: native })
    // Going to night the stars and craters follow the thumb; going back they leave at once.
    const lag = (ms: number) => (dark ? ms : 0)
    Animated.parallel([
      run(v.thumb, 640, BOUNCE),
      run(v.night, 600, Easing.ease),
      run(v.clouds, 600, SOFT),
      run(v.stars, 600, SOFT, lag(80)),
      run(v.rays, 640, BOUNCE),
      run(v.craters, 500, BOUNCE, lag(160)),
    ]).start()
  }, [dark, reduce, v])

  // The stars twinkle at night, each at its own pace.
  useEffect(() => {
    if (!dark || reduce) { twinkle.forEach((t) => t.setValue(1)); return }
    const loops = twinkle.map((t, i) => {
      const { period, phase } = STARS[i]!
      t.setValue(1 - (phase % 1) * 0.7)
      return Animated.loop(Animated.sequence([
        Animated.timing(t, { toValue: 0.3, duration: period, easing: Easing.inOut(Easing.ease), useNativeDriver: native }),
        Animated.timing(t, { toValue: 1, duration: period, easing: Easing.inOut(Easing.ease), useNativeDriver: native }),
      ]))
    })
    loops.forEach((l) => l.start())
    return () => loops.forEach((l) => l.stop())
  }, [dark, reduce, twinkle])

  // Hover grows the thumb to 1.06, pressing shrinks it to .92.
  useEffect(() => {
    const to = pressed ? 0.92 : hovered ? 1.06 : 1
    if (reduce) { scale.setValue(to); return }
    Animated.timing(scale, { toValue: to, duration: 640, easing: BOUNCE, useNativeDriver: native }).start()
  }, [hovered, pressed, reduce, scale])

  const toggle = (e: GestureResponderEvent) => {
    const next = dark ? 'light' : 'dark'
    if (reduce || !reveal(e.nativeEvent.pageX, e.nativeEvent.pageY, () => setMode(next))) setMode(next)
  }

  const day = (a: Animated.Value) => a.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: dark }}
      accessibilityLabel="Appearance: dark mode"
      accessibilityHint={dark ? 'Switches to light' : 'Switches to dark'}
      onPress={toggle}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      hitSlop={8}
      style={{
        width: W, height: H, borderRadius: H / 2, overflow: 'hidden', flexShrink: 0,
        boxShadow: `inset 0 1px 3px rgba(20, 20, 70, 0.22), 0 0 0 1px ${hovered ? 'rgba(100, 68, 228, 0.45)' : 'rgba(20, 20, 70, 0.08)'}`,
      }}
    >
      {/* The pale day sky, and the night sky fading in over it. */}
      <Sky id="day" from={ART.dayFrom} to={ART.dayTo} />
      <Animated.View pointerEvents="none" style={{ position: 'absolute', inset: 0, opacity: v.night }}>
        <Sky id="night" from={ART.nightFrom} to={ART.nightTo} />
      </Animated.View>

      {/* Clouds sink away at night. */}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', inset: 0, opacity: day(v.clouds), transform: [{ translateY: v.clouds.interpolate({ inputRange: [0, 1], outputRange: [0, 20] }) }] }}>
        {CLOUDS.map((c, i) => (
          <View key={i} style={{ position: 'absolute', left: c.left, bottom: c.bottom, width: c.width, height: c.height, borderRadius: 999, backgroundColor: `rgba(255, 255, 255, ${c.opacity})` }} />
        ))}
      </Animated.View>

      {/* Stars drop in at night and twinkle. */}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', inset: 0, opacity: v.stars, transform: [{ translateY: v.stars.interpolate({ inputRange: [0, 1], outputRange: [-14, 0] }) }] }}>
        {STARS.map((s, i) => (
          <Animated.View key={i} style={{ position: 'absolute', left: s.left, top: s.top, width: 2, height: 2, borderRadius: 1, backgroundColor: ART.star, opacity: twinkle[i] }} />
        ))}
      </Animated.View>

      {/* The thumb: a sun whose rays fold away into a moon with craters. */}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 3, left: 3, width: THUMB, height: THUMB,
        transform: [{ translateX: v.thumb.interpolate({ inputRange: [0, 1], outputRange: [0, TRAVEL] }) }, { scale }] }}>
        {/* The glow: warm behind the sun, cool behind the moon. */}
        <Animated.View style={{ position: 'absolute', left: 4, top: 4, width: 12, height: 12, borderRadius: 6, opacity: day(v.thumb), boxShadow: '0 0 6px 2px rgba(255, 182, 41, 0.75), 0 1px 2px rgba(20, 20, 70, 0.25)' }} />
        <Animated.View style={{ position: 'absolute', left: 4, top: 4, width: 12, height: 12, borderRadius: 6, opacity: v.thumb, boxShadow: '0 0 7px 2px rgba(220, 214, 255, 0.5), 0 2px 3px rgba(0, 0, 20, 0.35)' }} />

        <Animated.View style={{ position: 'absolute', inset: 0, opacity: day(v.rays), transform: [
          { rotate: v.rays.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] }) },
          { scale: v.rays.interpolate({ inputRange: [0, 1], outputRange: [1, 0.35] }) },
        ] }}>
          <Svg width={THUMB} height={THUMB} viewBox="0 0 28 28">
            {Array.from({ length: 8 }, (_, i) => (
              <Line key={i} x1={14} y1={1.8} x2={14} y2={4.4} stroke={ART.sun} strokeWidth={2} strokeLinecap="round" transform={`rotate(${i * 45} 14 14)`} />
            ))}
          </Svg>
        </Animated.View>

        {/* The disc changes from sun to moon. */}
        <Animated.View style={{ position: 'absolute', inset: 0, opacity: day(v.thumb) }}>
          <Svg width={THUMB} height={THUMB} viewBox="0 0 28 28"><Circle cx={14} cy={14} r={8.2} fill={ART.sun} /></Svg>
        </Animated.View>
        <Animated.View style={{ position: 'absolute', inset: 0, opacity: v.thumb }}>
          <Svg width={THUMB} height={THUMB} viewBox="0 0 28 28"><Circle cx={14} cy={14} r={8.2} fill={ART.moon} /></Svg>
        </Animated.View>

        <Animated.View style={{ position: 'absolute', inset: 0, opacity: v.craters, transform: [{ scale: v.craters.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }}>
          <Svg width={THUMB} height={THUMB} viewBox="0 0 28 28">
            <Circle cx={11.4} cy={11.6} r={1.9} fill={ART.crater} />
            <Circle cx={16.6} cy={15.8} r={1.5} fill={ART.crater} />
            <Circle cx={11.9} cy={17.2} r={1.1} fill={ART.crater} />
          </Svg>
        </Animated.View>
      </Animated.View>
    </Pressable>
  )
}

/** A sky gradient at 160 degrees, filling the pill. */
function Sky({ id, from, to }: { id: string; from: string; to: string }) {
  return (
    <Svg width={W} height={H} style={{ position: 'absolute', top: 0, left: 0 }}>
      <Defs>
        <LinearGradient id={`ts-${id}`} x1="0.33" y1="0" x2="0.67" y2="1">
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </LinearGradient>
      </Defs>
      <Rect width={W} height={H} fill={`url(#ts-${id})`} />
    </Svg>
  )
}
