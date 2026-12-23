import { radius } from './tokens.generated'
import { useReducedMotion } from './motion'

/*
 * Screen transitions for React Navigation's native stack (@react-navigation/native-stack 7). Plain option objects, so the
 * library imports nothing from React Navigation: spread one into a screen's `options` or the navigator's
 * `screenOptions`. The native stack runs them with the platform's own animations (react-native-screens).
 */

/** The native-stack options these presets set. Assignable to NativeStackNavigationOptions. */
export interface ScreenTransition {
  animation?: 'default' | 'fade' | 'fade_from_bottom' | 'slide_from_right' | 'slide_from_bottom' | 'none'
  /** Milliseconds. iOS only, and only for the fade and bottom animations; Android keeps its own. */
  animationDuration?: number
  presentation?: 'card' | 'modal' | 'formSheet' | 'transparentModal'
  gestureEnabled?: boolean
  fullScreenGestureEnabled?: boolean
  sheetAllowedDetents?: number[]
  sheetCornerRadius?: number
  sheetGrabberVisible?: boolean
}

export type ScreenTransitionName = 'push' | 'modal' | 'sheet' | 'fade' | 'none'

export const screenTransitions: Readonly<Record<ScreenTransitionName, ScreenTransition>> = {
  /** A screen deeper in the same flow: from the right, with swipe back from the edge (iOS) or the whole screen. */
  push: { animation: 'slide_from_right', gestureEnabled: true, fullScreenGestureEnabled: true },
  /** A separate task, such as a composer: up from the bottom, as a card on iOS. */
  modal: { presentation: 'modal', animation: 'slide_from_bottom', gestureEnabled: true },
  /** A short task over the screen: a native sheet at half height that can be dragged to full. */
  sheet: { presentation: 'formSheet', sheetAllowedDetents: [0.5, 1], sheetCornerRadius: radius.float, sheetGrabberVisible: true },
  /** Switching views of the same thing, such as a tab with its own stack: a 200ms cross-fade. */
  fade: { animation: 'fade', animationDuration: 200 },
  none: { animation: 'none' },
}

/**
 * The presets, made calm when the phone asks for less motion: slides become a short fade, and fades become instant.
 * Sheets and modals keep their presentation, which tells people how to leave.
 */
export function useScreenTransitions(): Readonly<Record<ScreenTransitionName, ScreenTransition>> {
  const reduced = useReducedMotion()
  return reduced ? calmTransitions : screenTransitions
}

/** The presets for less motion. Exported for tests and for apps that read the setting themselves. */
export const calmTransitions: Readonly<Record<ScreenTransitionName, ScreenTransition>> = {
  push: { animation: 'fade', animationDuration: 150, gestureEnabled: true },
  modal: { presentation: 'modal', animation: 'fade', animationDuration: 150, gestureEnabled: true },
  sheet: { ...screenTransitions.sheet },
  fade: { animation: 'none' },
  none: { animation: 'none' },
}
