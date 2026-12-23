import type { ReactNode } from 'react'
import type { StyleProp, ViewStyle } from 'react-native'
import { KeyboardAvoidingView } from 'react-native-keyboard-controller'

/*
 * @sarvika/drawingbook-react-native/keyboard: the keyboard parts built on react-native-keyboard-controller, an optional
 * peer dependency. Import from here only when the app has it installed (with Reanimated) and KeyboardProvider at its root.
 */

export interface KeyboardAwareProps {
  children?: ReactNode
  /** Default true. Off, it is a plain view. */
  enabled?: boolean
  /**
   * The distance from the top of the screen to this view, such as the height of a navigation header above it.
   * Keyboard Controller's `keyboardVerticalOffset`. Default 0.
   */
  verticalOffset?: number
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * Keeps its content above the keyboard, frame by frame with the keyboard's own animation on iOS and Android, also
 * while the keyboard is dragged down. The same job as the core KeyboardAware, smoother; it needs a native build.
 */
export function KeyboardAware({ children, enabled = true, verticalOffset = 0, style, testID }: KeyboardAwareProps) {
  return (
    <KeyboardAvoidingView behavior="padding" enabled={enabled} keyboardVerticalOffset={verticalOffset} style={[{ flex: 1 }, style]} testID={testID}>
      {children}
    </KeyboardAvoidingView>
  )
}
