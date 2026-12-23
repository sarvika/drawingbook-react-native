import type { ReactNode } from 'react'
import { ActivityIndicator, Pressable, View, type PressableProps, type ViewStyle } from 'react-native'
import { alpha } from '../theme/color'
import { opacity } from '../theme/opacity'
import { useTheme } from '../theme/ThemeProvider'
import type { Colors } from '../theme/tokens.generated'
import { radius } from '../theme/tokens.generated'
import { Text } from './Text'

/** `danger-solid` is for the last step of a delete (the confirm button); `danger` is the quiet red everywhere else. */
export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger' | 'danger-solid'
export type ButtonSize = 'sm' | 'md' | 'lg'

type Paint = { fill: string; pressed: string; ink: string; shadow?: string; pressedShadow?: string }

const RAISED = '0 1px 2px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.16)'
const RAISED_PRESSED = '0 1px 2px rgba(0, 0, 0, 0.25)'
const ring = (color: string) => `0 0 0 1px ${color}`

/** The fill, pressed fill, text and edge of each variant, as on the web: secondary is white with a thin edge. */
function paint(variant: ButtonVariant, c: Colors, pill: string): Paint {
  switch (variant) {
    case 'primary':
      return { fill: c.primary, pressed: c.primaryActive, ink: c.onPrimary, shadow: RAISED, pressedShadow: RAISED_PRESSED }
    case 'accent':
      return { fill: c.accentSoft, pressed: c.accentSoftActive, ink: c.accentInk, shadow: ring(alpha(c.accent, 0.2)) }
    case 'secondary':
      return { fill: c.fieldBg, pressed: c.hover, ink: c.ink, shadow: `${pill}, ${ring(alpha(c.ink, 0.1))}`, pressedShadow: ring(alpha(c.ink, 0.2)) }
    case 'ghost':
      return { fill: 'transparent', pressed: alpha(c.ink, 0.1), ink: c.ink2 }
    case 'danger':
      return { fill: c.badSoft, pressed: c.badSoftActive, ink: c.bad, shadow: ring(alpha(c.bad, 0.2)) }
    case 'danger-solid':
      return { fill: c.badSolid, pressed: c.badSolidHover, ink: c.onBadSolid, shadow: RAISED, pressedShadow: RAISED_PRESSED }
  }
}

/** Heights in px. Small buttons get a larger touch area (44px) by hitSlop. */
const HEIGHT: Record<ButtonSize, number> = { sm: 32, md: 40, lg: 48 }
const PAD: Record<ButtonSize, number> = { sm: 12, md: 16, lg: 20 }

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  variant?: ButtonVariant
  size?: ButtonSize
  /** An action is running: a spinner in place of the icon, presses are ignored. */
  loading?: boolean
  /** An icon before the label, sized to the button (14px on sm, 16px otherwise). */
  icon?: ReactNode
  iconEnd?: ReactNode
  /** Takes the whole width of its row or column. */
  block?: boolean
  children?: ReactNode
  style?: ViewStyle
}

/** A button. Primary is the one main action of a screen; secondary and ghost the rest. */
export function Button({ variant = 'secondary', size = 'md', loading, disabled, icon, iconEnd, block, children, style, ...rest }: ButtonProps) {
  const { colors, shadows } = useTheme()
  const p = paint(variant, colors, shadows.pill)
  const off = disabled || loading
  const ink = p.ink
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={off}
      hitSlop={size === 'sm' ? 6 : undefined}
      {...rest}
      style={({ pressed }) => [
        {
          height: HEIGHT[size],
          paddingHorizontal: PAD[size],
          borderRadius: radius.item,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          alignSelf: block ? 'stretch' : 'flex-start',
          backgroundColor: pressed && !off ? p.pressed : p.fill,
          boxShadow: disabled ? undefined : pressed && !off ? (p.pressedShadow ?? p.shadow) : p.shadow,
          opacity: disabled ? opacity.disabled : 1,
          transform: [{ scale: pressed && !off ? 0.97 : 1 }],
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={ink} /> : icon ? <View>{icon}</View> : null}
      {children !== undefined && (
        <Text size={size === 'lg' ? 'lg' : size === 'sm' ? 'sm' : 'base'} weight="medium" style={{ color: ink }}>
          {children}
        </Text>
      )}
      {iconEnd && !loading ? <View>{iconEnd}</View> : null}
    </Pressable>
  )
}

export interface IconButtonProps extends Omit<ButtonProps, 'children' | 'iconEnd' | 'block'> {
  /** What the button does, read out by screen readers ("Close", "More actions"). */
  label: string
}

/** A square button with only an icon, named for screen readers. */
export function IconButton({ label, size = 'md', style, ...rest }: IconButtonProps) {
  return <Button accessibilityLabel={label} size={size} {...rest} style={{ width: HEIGHT[size], paddingHorizontal: 0, ...style }} />
}
