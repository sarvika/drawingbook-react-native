// The part of react-native-gesture-handler that src/gestures uses, so the library builds without installing it (it is an
// optional peer dependency). Checked against react-native-gesture-handler 2.24 to 3.3.
declare module 'react-native-gesture-handler/ReanimatedSwipeable' {
  import type { ReactNode, Ref } from 'react'
  import type { StyleProp, ViewStyle } from 'react-native'

  export interface SwipeableMethods {
    close: () => void
    openLeft: () => void
    openRight: () => void
    reset: () => void
  }
  type Direction = 'left' | 'right'
  export interface SwipeableProps {
    ref?: Ref<SwipeableMethods>
    testID?: string
    children?: ReactNode
    enabled?: boolean
    friction?: number
    leftThreshold?: number
    rightThreshold?: number
    overshootLeft?: boolean
    overshootRight?: boolean
    onSwipeableOpen?: (direction: Direction) => void
    onSwipeableClose?: (direction: Direction) => void
    renderLeftActions?: (progress: unknown, translation: unknown, methods: SwipeableMethods) => ReactNode
    renderRightActions?: (progress: unknown, translation: unknown, methods: SwipeableMethods) => ReactNode
    containerStyle?: StyleProp<ViewStyle>
    childrenContainerStyle?: StyleProp<ViewStyle>
  }
  const Swipeable: (props: SwipeableProps) => ReactNode
  export default Swipeable
}
