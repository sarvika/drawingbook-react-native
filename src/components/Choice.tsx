import { useEffect, useRef, type ReactNode } from 'react'
import { Animated, Pressable, View } from 'react-native'
import { useReducedMotion } from '../theme/motion'
import { opacity } from '../theme/opacity'
import { useTheme } from '../theme/ThemeProvider'
import { radius } from '../theme/tokens.generated'
import { Stack } from './Stack'
import { Text } from './Text'

interface ChoiceProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label?: ReactNode
  /** A line under the label. */
  description?: ReactNode
  disabled?: boolean
}

function Row({ control, label, description }: { control: ReactNode; label?: ReactNode; description?: ReactNode }) {
  return (
    <Stack direction="row" gap={3} align="flex-start">
      <View style={{ paddingTop: 2 }}>{control}</View>
      {(label || description) && (
        <Stack grow gap={0.5}>
          {label !== undefined && <Text>{label}</Text>}
          {description !== undefined && <Text size="sm" tone="subtle">{description}</Text>}
        </Stack>
      )}
    </Stack>
  )
}

/** A tick: a box that the label also toggles. */
export function Checkbox({ checked, onChange, label, description, disabled }: ChoiceProps) {
  const { colors } = useTheme()
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled: !!disabled }}
      disabled={disabled}
      onPress={() => onChange(!checked)}
      hitSlop={8}
      style={{ opacity: disabled ? opacity.disabled : 1 }}
    >
      <Row
        label={label}
        description={description}
        control={
          <View
            style={{
              width: 20,
              height: 20,
              borderRadius: radius.chip,
              borderWidth: checked ? 0 : 1.5,
              borderColor: colors.fieldStrong,
              backgroundColor: checked ? colors.accent : colors.fieldBg,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {checked && (
              <View style={{ width: 11, height: 6, marginTop: -3, borderLeftWidth: 2, borderBottomWidth: 2, borderColor: colors.onAccent, transform: [{ rotate: '-45deg' }] }} />
            )}
          </View>
        }
      />
    </Pressable>
  )
}

const TRACK_W = 40
const THUMB = 20

/** An on-off switch for a setting that takes effect at once. */
export function Switch({ checked, onChange, label, description, disabled }: ChoiceProps) {
  const { colors } = useTheme()
  const reduced = useReducedMotion()
  const at = useRef(new Animated.Value(checked ? 1 : 0)).current
  useEffect(() => {
    if (reduced) at.setValue(checked ? 1 : 0)
    else Animated.timing(at, { toValue: checked ? 1 : 0, duration: 140, useNativeDriver: false }).start()
  }, [checked, reduced, at])
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked, disabled: !!disabled }}
      disabled={disabled}
      onPress={() => onChange(!checked)}
      hitSlop={8}
      style={{ opacity: disabled ? opacity.disabled : 1 }}
    >
      <Row
        label={label}
        description={description}
        control={
          <Animated.View
            style={{
              width: TRACK_W,
              height: 24,
              borderRadius: radius.pill,
              padding: 2,
              backgroundColor: at.interpolate({ inputRange: [0, 1], outputRange: [colors.fieldHover, colors.accent] }),
            }}
          >
            <Animated.View
              style={{
                width: THUMB,
                height: THUMB,
                borderRadius: THUMB / 2,
                backgroundColor: colors.fieldBg,
                boxShadow: '0 1px 2px rgba(0, 0, 0, 0.2)',
                transform: [{ translateX: at.interpolate({ inputRange: [0, 1], outputRange: [0, TRACK_W - THUMB - 4] }) }],
              }}
            />
          </Animated.View>
        }
      />
    </Pressable>
  )
}
