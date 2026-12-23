import { useEffect, useState, type ComponentRef, type ReactNode, type RefObject } from 'react'
import { AccessibilityInfo, Platform, View, type StyleProp, type ViewStyle } from 'react-native'
import { BlurTargetView, BlurView } from 'expo-blur'
import { alpha } from '../theme/color'
import { useTheme } from '../theme/ThemeProvider'
import { radius as corners } from '../theme/tokens.generated'

/*
 * @sarvika/drawingbook-react-native/blur: frosted surfaces built on expo-blur (55 or later), an optional peer dependency.
 * Import from here only when the app has it installed: `npx expo install expo-blur` in Expo, or in bare React Native
 * `npx install-expo-modules` once, then `npm install expo-blur` and pod-install.
 */

export type BlurMaterial = 'thin' | 'regular' | 'thick'

/** How much of the theme's surface colour lies over the blur, per material and scheme. */
const FILL: Record<BlurMaterial, { light: number; dark: number }> = {
  thin: { light: 0.35, dark: 0.3 },
  regular: { light: 0.55, dark: 0.5 },
  thick: { light: 0.75, dark: 0.7 },
}

/** Whether iOS asks for less transparency (Settings > Accessibility > Display > Reduce Transparency). */
export function useReducedTransparency(): boolean {
  const [on, setOn] = useState(false)
  useEffect(() => {
    let alive = true
    AccessibilityInfo.isReduceTransparencyEnabled().then((v) => alive && setOn(v))
    const sub = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setOn)
    return () => {
      alive = false
      sub.remove()
    }
  }, [])
  return on
}

export interface BlurSurfaceProps {
  children?: ReactNode
  /** How strongly the surface covers what is behind it. Default 'regular'. */
  material?: BlurMaterial
  /** The blur strength, 1 to 100. Default 40. */
  intensity?: number
  /** Corner radius token, or 'none'. Default 'float'. */
  radius?: keyof typeof corners | 'none'
  /** A light hairline edge, as on the glass Segmented. Default true. */
  outline?: boolean
  /**
   * Android: the BlurTarget that holds the content to blur. Without it, Android shows the see-through fill alone, which
   * is also what it shows below Android 12, where real blur is too slow.
   */
  target?: RefObject<ComponentRef<typeof View> | null>
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * A frosted surface for bars and panels that float over content: the content behind is blurred (iOS, web, and
 * Android 12+ with a target) and tinted with the theme's surface colour. When iOS asks for less transparency it is a
 * solid surface instead.
 */
export function BlurSurface({ children, material = 'regular', intensity = 40, radius = 'float', outline = true, target, style, testID }: BlurSurfaceProps) {
  const { colors, scheme } = useTheme()
  const solid = useReducedTransparency()
  const r = radius === 'none' ? 0 : corners[radius]
  const edge = outline ? { borderWidth: 1, borderColor: alpha('#FFFFFF', scheme === 'dark' ? 0.12 : 0.7) } : null
  if (solid) {
    return (
      <View testID={testID} style={[{ borderRadius: r, overflow: 'hidden', backgroundColor: colors.surface }, edge, style]}>
        {children}
      </View>
    )
  }
  return (
    <View testID={testID} style={[{ borderRadius: r, overflow: 'hidden' }, edge, style]}>
      <BlurView
        testID={testID ? `${testID}-blur` : undefined}
        tint={scheme === 'dark' ? 'dark' : 'light'}
        intensity={intensity}
        blurMethod={Platform.OS === 'android' && target ? 'dimezisBlurViewSdk31Plus' : 'none'}
        blurTarget={target}
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
      />
      <View
        pointerEvents="none"
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: alpha(colors.surface, FILL[material][scheme]) }}
      />
      {children}
    </View>
  )
}

/**
 * Android only: wraps the content a BlurSurface blurs. Give it a ref and pass the same ref as the surface's `target`.
 * The surface must not be inside it. On iOS and the web it is a plain View.
 */
export const BlurTarget = BlurTargetView
