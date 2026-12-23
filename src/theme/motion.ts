import { useEffect, useState } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'

/** Whether the phone asks for less motion. Animations then jump to their end. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    let alive = true
    AccessibilityInfo.isReduceMotionEnabled().then((on) => alive && setReduced(on))
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced)
    return () => {
      alive = false
      sub.remove()
    }
  }, [])
  return reduced
}

/** The native animation driver does not exist on web; there Animated runs in JS. */
export const nativeDriver = Platform.OS !== 'web'
