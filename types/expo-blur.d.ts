// The part of expo-blur that src/blur uses, so the library builds without installing it (it is an optional peer
// dependency). Checked against expo-blur 55 to 58.
declare module 'expo-blur' {
  import type { ComponentRef, ComponentType, RefObject, Ref } from 'react'
  import type { View, ViewProps } from 'react-native'

  export type BlurTint = 'light' | 'dark' | 'default' | 'systemThinMaterialLight' | 'systemThinMaterialDark' | 'systemMaterialLight' | 'systemMaterialDark' | 'systemThickMaterialLight' | 'systemThickMaterialDark'
  export type BlurMethod = 'none' | 'dimezisBlurView' | 'dimezisBlurViewSdk31Plus'
  export const BlurView: ComponentType<ViewProps & {
    tint?: BlurTint
    intensity?: number
    blurReductionFactor?: number
    blurMethod?: BlurMethod
    blurTarget?: RefObject<ComponentRef<typeof View> | null>
  }>
  export const BlurTargetView: ComponentType<ViewProps & { ref?: Ref<ComponentRef<typeof View>> }>
}
