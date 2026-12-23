import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Animated, Platform, Pressable, View } from 'react-native'
import { alpha } from '../theme/color'
import { nativeDriver, useReducedMotion } from '../theme/motion'
import { useTheme } from '../theme/ThemeProvider'
import { radius } from '../theme/tokens.generated'
import { Text } from './Text'

export interface SegmentedOption<V extends string> {
  value: V
  label: ReactNode
  disabled?: boolean
}

export interface SegmentedProps<V extends string> {
  options: readonly SegmentedOption<V>[]
  value: V
  onChange: (value: V) => void
  /** What the choice is about, read out by screen readers. */
  label?: string
  size?: 'sm' | 'md'
  /**
   * 'solid' (default): a tonal track and a near-black thumb. 'glass': a see-through pill with a light edge and a raised
   * thumb, for a bar that floats over content. Web blurs what is behind it; native shows the see-through fill alone.
   */
  variant?: 'solid' | 'glass'
}

/**
 * Switch between a few options. One near-black thumb slides under the chosen option (120ms); the options share the
 * width evenly and the chosen one is semibold on the thumb.
 */
export function Segmented<V extends string>({ options, value, onChange, label, size = 'md', variant = 'solid' }: SegmentedProps<V>) {
  const { colors, scheme, shadows } = useTheme()
  const glass = variant === 'glass'
  const pad = glass ? 3 : 2
  const reduced = useReducedMotion()
  const [width, setWidth] = useState(0)
  const index = Math.max(0, options.findIndex((o) => o.value === value))
  const at = useRef(new Animated.Value(index)).current
  useEffect(() => {
    if (reduced) at.setValue(index)
    else Animated.timing(at, { toValue: index, duration: 120, useNativeDriver: nativeDriver }).start()
  }, [index, reduced, at])
  const each = width > 0 ? (width - pad * 2 - (glass ? 2 : 0)) / options.length : 0
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={glass ? {
        flexDirection: 'row', padding: pad, borderRadius: 999,
        backgroundColor: alpha(colors.surface, scheme === 'dark' ? 0.45 : 0.55),
        borderWidth: 1, borderColor: alpha('#FFFFFF', scheme === 'dark' ? 0.14 : 0.8),
        boxShadow: `inset 0 1px 0 ${alpha('#FFFFFF', scheme === 'dark' ? 0.1 : 0.9)}, 0 8px 24px -10px rgba(16, 16, 24, 0.25)`,
        ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(16px) saturate(1.6)' } as object) : null),
      } : { flexDirection: 'row', padding: pad, borderRadius: radius.item, backgroundColor: colors.tonal }}
    >
      {each > 0 && (
        <Animated.View
          style={{
            position: 'absolute',
            top: pad,
            bottom: pad,
            left: pad,
            width: each,
            borderRadius: glass ? 999 : radius.control,
            backgroundColor: glass ? (scheme === 'dark' ? alpha('#FFFFFF', 0.16) : colors.surface) : colors.selected,
            ...(glass ? { boxShadow: shadows.card } : null),
            transform: [{ translateX: Animated.multiply(at, each) }],
          }}
        />
      )}
      {options.map((o) => {
        const on = o.value === value
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: on, disabled: !!o.disabled }}
            disabled={o.disabled}
            onPress={() => onChange(o.value)}
            style={{ flex: 1, height: size === 'sm' ? 32 : 36, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, opacity: o.disabled ? 0.45 : 1 }}
          >
            <Text size={size === 'sm' ? 'xs' : 'sm'} weight={on ? 'semibold' : 'medium'} truncate style={{ color: on ? (glass ? colors.ink : colors.onSelected) : colors.muted }}>
              {o.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}
