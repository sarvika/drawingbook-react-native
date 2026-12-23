import { useState, type ReactNode } from 'react'
import { Image as NativeImage, View, type DimensionValue, type ImageSourcePropType, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native'
import { useTheme } from '../theme/ThemeProvider'
import { radius as radii } from '../theme/tokens.generated'
import { Skeleton } from './States'
import { Text } from './Text'

export type ImageRadius = 'none' | keyof typeof radii

export interface ImageProps {
  /** A URL or an image source (`require('./photo.jpg')`). */
  source: string | ImageSourcePropType
  /** What the image shows, for screen readers. An empty string marks it as decoration, hidden from them. */
  alt: string
  /** Width divided by height, such as 16 / 9. The box keeps this shape before the image loads, so nothing jumps. */
  aspectRatio?: number
  width?: DimensionValue
  height?: DimensionValue
  /** Corners from the radius tokens. Default `control` (8). */
  radius?: ImageRadius
  /** `cover` (default) fills the box and crops; `contain` shows all of it. */
  fit?: 'cover' | 'contain'
  /** Shown when the image fails to load. Default a tinted box that says so, or nothing in a box under 64 points. */
  fallback?: ReactNode
  /** A pulsing skeleton while it loads. Default true. */
  placeholder?: boolean
  onLoad?: () => void
  onError?: () => void
  style?: StyleProp<ViewStyle>
  testID?: string
}

type State = 'loading' | 'loaded' | 'failed'

/**
 * A picture in a box of a known shape: a skeleton while it loads, then the image; a quiet fallback if it fails.
 * Built on React Native's Image, so it needs nothing installed. For caching, blurhash placeholders or animated
 * formats, use expo-image or another image component instead; the docs show how.
 */
export function Image({ source, alt, aspectRatio, width, height, radius = 'control', fit = 'cover', fallback, placeholder = true, onLoad, onError, style, testID }: ImageProps) {
  const { colors } = useTheme()
  const src = typeof source === 'string' ? { uri: source } : source
  const key = typeof source === 'string' ? source : JSON.stringify(source)
  const [state, setState] = useState<{ key: string; value: State }>({ key, value: 'loading' })
  const now: State = state.key === key ? state.value : 'loading'
  const [box, setBox] = useState({ w: 0, h: 0 })
  const r = radius === 'none' ? 0 : radii[radius]
  const decorative = alt === ''
  return (
    <View
      testID={testID}
      accessible={!decorative}
      accessibilityRole={decorative ? undefined : 'image'}
      accessibilityLabel={decorative ? undefined : alt}
      accessibilityElementsHidden={decorative}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'yes'}
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={[{ width, height, aspectRatio, borderRadius: r, overflow: 'hidden', backgroundColor: colors.panel }, style]}
    >
      {now !== 'failed' && (
        <NativeImage
          testID="image-source"
          source={src}
          resizeMode={fit}
          onLoad={() => { setState({ key, value: 'loaded' }); onLoad?.() }}
          onError={() => { setState({ key, value: 'failed' }); onError?.() }}
          style={{ width: '100%', height: '100%', opacity: now === 'loaded' ? 1 : 0 } as StyleProp<ImageStyle>}
        />
      )}
      {now === 'loading' && placeholder && box.h > 0 && (
        <View testID="image-loading" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
          <Skeleton shape="block" width="100%" height={box.h} />
        </View>
      )}
      {now === 'failed' && (
        <View testID="image-failed" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: 8, backgroundColor: colors.tonal }}>
          {fallback ?? (box.w >= 64 && box.h >= 64 ? <BrokenImage color={colors.subtle} /> : null)}
        </View>
      )}
    </View>
  )
}

/** A framed picture with a slash, and a short line, drawn with Views. */
function BrokenImage({ color }: { color: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <View style={{ width: 22, height: 18, borderRadius: 3, borderWidth: 1.75, borderColor: color, overflow: 'hidden', justifyContent: 'flex-end' }}>
        <View style={{ position: 'absolute', top: 3, right: 3, width: 4, height: 4, borderRadius: 2, backgroundColor: color }} />
        <View style={{ width: 14, height: 14, marginLeft: 1, marginBottom: -9, borderWidth: 1.75, borderColor: color, transform: [{ rotate: '45deg' }] }} />
      </View>
      <Text size="xs" tone="subtle" align="center">Image unavailable</Text>
    </View>
  )
}
