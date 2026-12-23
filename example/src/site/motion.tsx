import { useEffect, useRef, type ReactNode } from 'react'
import { Animated, Easing, Platform, type StyleProp, type ViewStyle } from 'react-native'
import { useReducedMotion } from '@sarvika/drawingbook-react-native'

/**
 * One set of timings for every entrance on the site, so screens, text and the phone move alike.
 * Entrances animate only opacity and transform: the final layout is fixed from the first frame,
 * and both properties run on the native driver on iOS and Android.
 */
export const MOTION = {
  /** How long one element takes to settle. */
  duration: 420,
  /** The gap between elements of a sequence. */
  stagger: 55,
  /** How far an element rises into place, in px. */
  distance: 8,
  /** Fast start, long soft landing: no overshoot, no bounce. */
  easing: Easing.bezier(0.22, 1, 0.36, 1),
} as const

export const USE_NATIVE = Platform.OS !== 'web'

/** 0 → 1 once, after a delay, from mount. Already 1 when the system asks for reduced motion. */
export function useEntrance(delay = 0, duration: number = MOTION.duration) {
  const reduce = useReducedMotion()
  const v = useRef(new Animated.Value(reduce ? 1 : 0)).current
  useEffect(() => {
    if (reduce) {
      v.stopAnimation()
      v.setValue(1)
      return
    }
    const anim = Animated.timing(v, { toValue: 1, duration, delay, easing: MOTION.easing, useNativeDriver: USE_NATIVE })
    anim.start()
    return () => anim.stop()
  }, [reduce])
  return v
}

/**
 * Fades its children in while they rise a few pixels into their final place.
 * `index` places it in a sequence (index × stagger); `delay` adds to that.
 */
export function Reveal({ index = 0, delay = 0, distance = MOTION.distance, style, children }: {
  index?: number
  delay?: number
  distance?: number
  style?: StyleProp<ViewStyle>
  children: ReactNode
}) {
  const v = useEntrance(delay + index * MOTION.stagger)
  return (
    <Animated.View style={[style, {
      opacity: v,
      transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }],
    }]}>
      {children}
    </Animated.View>
  )
}
