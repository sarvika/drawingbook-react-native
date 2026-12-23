import type { ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import { opacity } from '../theme/opacity'
import { useTheme } from '../theme/ThemeProvider'
import { radius } from '../theme/tokens.generated'
import { CloseGlyph } from './Overlay'
import { Text } from './Text'

export type ChipSize = 'sm' | 'md'

export interface ChipProps {
  children: string
  /**
   * Makes it a toggle, as in a row of filters: true fills it with the accent. Leave it out for a chip that only removes
   * or opens something.
   */
  selected?: boolean
  onPress?: () => void
  /** Adds a remove button after the text, labelled "Remove …". */
  onRemove?: () => void
  /** Before the text, such as an icon or an avatar. */
  icon?: ReactNode
  /** `md` (default) 32 tall; `sm` 26 tall, for chips inside a field. */
  size?: ChipSize
  disabled?: boolean
  testID?: string
}

const HEIGHT: Record<ChipSize, number> = { sm: 26, md: 32 }

/**
 * A choice, a filter or a chosen value, in a pill you can press or remove. For a read-only status use Badge.
 * The remove button is a separate control next to the chip's own, so each has its own label for screen readers.
 */
export function Chip({ children, selected, onPress, onRemove, icon, size = 'md', disabled, testID }: ChipProps) {
  const { colors } = useTheme()
  const on = !!selected
  const h = HEIGHT[size]
  const ink = on ? colors.accentInk : colors.ink2
  const body = (
    <>
      {icon != null && <View style={{ flexShrink: 0 }}>{icon}</View>}
      {on && icon == null && <View style={{ width: 10, height: 5, marginTop: -3, borderLeftWidth: 1.75, borderBottomWidth: 1.75, borderColor: colors.accent, transform: [{ rotate: '-45deg' }] }} />}
      <Text size="sm" weight="medium" truncate style={{ color: ink, flexShrink: 1 }}>{children}</Text>
    </>
  )
  const pad = size === 'sm' ? 10 : 12
  return (
    <View
      testID={testID}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        maxWidth: '100%',
        height: h,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: on ? colors.accentSoftActive : colors.line,
        backgroundColor: on ? colors.accentSoft : colors.surface,
        opacity: disabled ? opacity.disabled : 1,
      }}
    >
      {onPress ? (
        <Pressable
          accessibilityRole={selected === undefined ? 'button' : 'checkbox'}
          accessibilityState={selected === undefined ? { disabled: !!disabled } : { checked: on, disabled: !!disabled }}
          disabled={disabled}
          onPress={onPress}
          hitSlop={{ top: (44 - h) / 2, bottom: (44 - h) / 2 }}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
            flexDirection: 'row', alignItems: 'center', gap: 6, height: '100%', flexShrink: 1,
            paddingLeft: pad, paddingRight: onRemove ? 4 : pad, borderRadius: radius.pill,
            backgroundColor: pressed || hovered ? (on ? colors.accentSoftHover : colors.hover) : 'transparent',
          })}
        >
          {body}
        </Pressable>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1, paddingLeft: pad, paddingRight: onRemove ? 4 : pad }}>{body}</View>
      )}
      {onRemove && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove ${children}`}
          disabled={disabled}
          onPress={onRemove}
          hitSlop={{ top: (44 - h) / 2, bottom: (44 - h) / 2, right: 4 }}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
            width: h - 6, height: h - 6, marginRight: 3, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center',
            backgroundColor: pressed || hovered ? (on ? colors.accentSoftActive : colors.tonal) : 'transparent',
          })}
        >
          <CloseGlyph color={on ? colors.accentInk : colors.muted} size={size === 'sm' ? 8 : 10} />
        </Pressable>
      )}
    </View>
  )
}
