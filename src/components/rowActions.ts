import { createContext, useContext } from 'react'
import type { AccessibilityActionEvent, AccessibilityActionInfo } from 'react-native'

/*
 * Extra actions a row offers to screen readers, such as the buttons a swipe reveals (/gestures SwipeRow). A screen
 * reader cannot swipe, so these are listed in its actions menu (VoiceOver rotor "Actions", TalkBack "Actions").
 */

export interface RowAction {
  /** A unique name, used only to tell actions apart. */
  name: string
  /** What the screen reader says, such as "Archive". */
  label: string
  run: () => void
}

/** The actions of the row around. ListItem adds them to its own; read with useRowActions in a custom row. */
export const RowActionsContext = createContext<readonly RowAction[]>([])

export function useRowActions(): readonly RowAction[] {
  return useContext(RowActionsContext)
}

/** Props that list `actions` on an accessible element, merged with its own. Spread them onto the row's Pressable. */
export function rowActionProps(
  actions: readonly RowAction[],
  own?: { accessibilityActions?: readonly AccessibilityActionInfo[]; onAccessibilityAction?: (e: AccessibilityActionEvent) => void },
): { accessibilityActions?: AccessibilityActionInfo[]; onAccessibilityAction?: (e: AccessibilityActionEvent) => void } {
  if (actions.length === 0) return own ? { accessibilityActions: own.accessibilityActions ? [...own.accessibilityActions] : undefined, onAccessibilityAction: own.onAccessibilityAction } : {}
  return {
    accessibilityActions: [...(own?.accessibilityActions ?? []), ...actions.map((a) => ({ name: a.name, label: a.label }))],
    onAccessibilityAction: (e) => {
      const hit = actions.find((a) => a.name === e.nativeEvent.actionName)
      if (hit) hit.run()
      else own?.onAccessibilityAction?.(e)
    },
  }
}
