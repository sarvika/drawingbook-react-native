// The part of react-native-keyboard-controller that src/keyboard uses, so the library builds without installing it
// (it is an optional peer dependency). Checked against react-native-keyboard-controller 1.22.
declare module 'react-native-keyboard-controller' {
  import type { ComponentType } from 'react'
  import type { ViewProps } from 'react-native'

  export const KeyboardAvoidingView: ComponentType<
    ViewProps & {
      behavior?: 'height' | 'padding' | 'position' | 'translate-with-padding'
      enabled?: boolean
      keyboardVerticalOffset?: number
    }
  >
}
