import { useState, type ComponentRef, type ReactNode, type Ref } from 'react'
import { Platform, TextInput, View, type TextInputProps } from 'react-native'
import { alpha } from '../theme/color'
import { fontStyle } from '../theme/fonts'
import { useTheme } from '../theme/ThemeProvider'
import { radius, textScale } from '../theme/tokens.generated'
import { Stack } from './Stack'
import { Text } from './Text'

export interface FieldProps {
  label: ReactNode
  /** A short help line under the control. The error takes its place. */
  hint?: ReactNode
  /** What is wrong and how to fix it, in red under the control. */
  error?: ReactNode
  /** Adds "Optional" after the label. */
  optional?: boolean
  children: ReactNode
}

/** A form field: the label, the control, then the error or the hint. */
export function Field({ label, hint, error, optional, children }: FieldProps) {
  return (
    <Stack gap={1.5}>
      <Text size="sm" weight="medium" tone="ink-2">
        {label}
        {optional && <Text tone="subtle" weight="regular">{'  Optional'}</Text>}
      </Text>
      {children}
      {error ? (
        <Text size="sm" tone="bad" accessibilityLiveRegion="polite">{error}</Text>
      ) : hint ? (
        <Text size="sm" tone="subtle">{hint}</Text>
      ) : null}
    </Stack>
  )
}

/** The look of a field at rest, focused and invalid, shared by Input and Select's button. */
export function useFieldStyle(focused: boolean, invalid?: boolean, disabled?: boolean) {
  const { colors } = useTheme()
  return {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: radius.control,
    borderColor: invalid ? colors.bad : focused ? colors.accent : colors.field,
    backgroundColor: disabled ? colors.panel : colors.fieldBg,
    boxShadow: focused ? `0 0 0 3px ${alpha(colors.accent, 0.15)}` : undefined,
    paddingHorizontal: 12,
  } as const
}

export interface InputProps extends TextInputProps {
  /** Marks the field as wrong: a red edge. Say why in Field's `error`. */
  invalid?: boolean
  /** Something before the text, such as a search icon. */
  start?: ReactNode
  end?: ReactNode
  ref?: Ref<ComponentRef<typeof TextInput>>
}

/** A text field on the field tokens: a clear edge, an accent ring when focused, a red edge when invalid. */
export function Input({ invalid, start, end, editable = true, multiline, style, onFocus, onBlur, ref, ...rest }: InputProps) {
  const { colors, fonts } = useTheme()
  const [focused, setFocused] = useState(false)
  const box = useFieldStyle(focused, invalid, !editable)
  return (
    <View style={[box, { flexDirection: 'row', alignItems: multiline ? 'flex-start' : 'center', gap: 8 }]}>
      {start != null && <View style={{ flexShrink: 0 }}>{start}</View>}
      <TextInput
        ref={ref}
        editable={editable}
        multiline={multiline}
        placeholderTextColor={colors.subtle}
        selectionColor={colors.accent}
        accessibilityState={{ disabled: !editable }}
        aria-invalid={invalid}
        {...rest}
        onFocus={(e) => { setFocused(true); onFocus?.(e) }}
        onBlur={(e) => { setFocused(false); onBlur?.(e) }}
        style={[
          { flex: 1, minWidth: 0, color: editable ? colors.ink : colors.subtle, ...textScale.base, ...fontStyle(fonts, 'regular'), paddingVertical: multiline ? 10 : 0, minHeight: multiline ? 88 : 42, textAlignVertical: multiline ? 'top' : 'center' },
          // The box draws the focus ring; the browser's own outline on the inner element would sit on top of it.
          Platform.OS === 'web' && { outlineStyle: 'solid', outlineWidth: 0 },
          style,
        ]}
      />
      {end != null && <View style={{ flexShrink: 0 }}>{end}</View>}
    </View>
  )
}
