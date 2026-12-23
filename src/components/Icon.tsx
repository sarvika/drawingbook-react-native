import type { ComponentType } from 'react'
import { View } from 'react-native'
import { useTheme } from '../theme/ThemeProvider'
import type { Colors } from '../theme/tokens.generated'
import { radius } from '../theme/tokens.generated'

/**
 * Any icon component that takes a size and a color: every lucide-react-native icon, an icon from
 * @expo/vector-icons wrapped to these props, or your own react-native-svg component.
 */
export type IconComponent = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>

/** Icon sizes: 10, 12, 14, 16 and 20 points, as on the web. `md` (16) is the size of buttons and list rows. */
export type IconSize = '2xs' | 'xs' | 'sm' | 'md' | 'lg'

export const ICON_SIZES: Record<IconSize, number> = { '2xs': 10, xs: 12, sm: 14, md: 16, lg: 20 }

/** Icon colors by job, the same names as Text's tones, plus `icon` for the default gray of icons. */
export type IconTone = 'icon' | 'ink' | 'ink-2' | 'muted' | 'subtle' | 'faint' | 'accent' | 'ok' | 'warn' | 'bad' | 'on-accent'

const TONE: Record<IconTone, keyof Colors> = {
  icon: 'icon', ink: 'ink', 'ink-2': 'ink2', muted: 'muted', subtle: 'subtle', faint: 'faint', accent: 'accent', ok: 'ok', warn: 'warn', bad: 'bad', 'on-accent': 'onAccent',
}

export interface IconProps {
  /** The icon component, such as lucide's `Package`. */
  icon: IconComponent
  /** A step of the icon scale, or points. Default `md` (16). */
  size?: IconSize | number
  /** Default `icon`, the gray of icons. */
  tone?: IconTone
  /** A color from your data, in place of a tone. */
  color?: string
  /** For stroke icons such as lucide. Default 2; navigation uses 1.6. */
  strokeWidth?: number
  /** Its name for screen readers, when no text next to it says the same. Left out, it is hidden from them. */
  label?: string
}

/** The size in points and the color for an icon, for places that take an icon element: `<Bell {...useIconStyle('sm', 'accent')} />`. */
export function useIconStyle(size: IconSize | number = 'md', tone: IconTone = 'icon') {
  const { colors } = useTheme()
  return { size: typeof size === 'number' ? size : ICON_SIZES[size], color: colors[TONE[tone]] }
}

/** An icon on the icon size scale, in a color by job. It does not shrink in a row. */
export function Icon({ icon: Glyph, size = 'md', tone = 'icon', color, strokeWidth = 2, label }: IconProps) {
  const style = useIconStyle(size, tone)
  return (
    <View
      accessible={!!label}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      accessibilityElementsHidden={!label}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
      style={{ width: style.size, height: style.size, flexShrink: 0 }}
    >
      <Glyph size={style.size} color={color ?? style.color} strokeWidth={strokeWidth} />
    </View>
  )
}

export type IconMarkVariant = 'soft' | 'solid'
export type IconMarkTone = 'accent' | 'gray' | 'ok' | 'warn' | 'bad'

const MARK: Record<IconMarkTone, { soft: keyof Colors; ink: keyof Colors; solid: keyof Colors }> = {
  accent: { soft: 'accentSoft', ink: 'accentInk', solid: 'accent' },
  gray: { soft: 'tonal', ink: 'ink2', solid: 'ink2' },
  ok: { soft: 'okSoft', ink: 'ok', solid: 'ok' },
  warn: { soft: 'warnSoft', ink: 'warn', solid: 'warn' },
  bad: { soft: 'badSoft', ink: 'bad', solid: 'badSolid' },
}

export interface IconMarkProps {
  icon: IconComponent
  /** Width and height in points: 20, 24, 28, 32, 40 or 48. Default 28. The icon is about half of it. */
  size?: 20 | 24 | 28 | 32 | 40 | 48
  /** `soft` (default): a pale tint with a dark icon. `solid`: a full color with a light icon. */
  variant?: IconMarkVariant
  /** Default `accent`. */
  tone?: IconMarkTone
  /** `circle` (default) for an agent or an event, `square` for an app, a brand or a file type. */
  shape?: 'circle' | 'square'
  label?: string
}

/** An icon on a filled circle or square: the mark of an event in a feed, an app or a file type. For a person, use Avatar. */
export function IconMark({ icon: Glyph, size = 28, variant = 'soft', tone = 'accent', shape = 'circle', label }: IconMarkProps) {
  const { colors } = useTheme()
  const t = MARK[tone]
  const solid = variant === 'solid'
  const inner = Math.round(size * 0.5)
  return (
    <View
      accessible={!!label}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      accessibilityElementsHidden={!label}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
      style={{
        width: size, height: size, flexShrink: 0, alignItems: 'center', justifyContent: 'center',
        borderRadius: shape === 'circle' ? size / 2 : size >= 32 ? radius.item : radius.control,
        backgroundColor: solid ? colors[t.solid] : colors[t.soft],
      }}
    >
      <Glyph size={inner} color={solid ? (tone === 'gray' ? colors.surface : colors.onAccent) : colors[t.ink]} strokeWidth={2} />
    </View>
  )
}
