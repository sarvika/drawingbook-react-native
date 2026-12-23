import { useMemo, useRef, type ReactNode } from 'react'
import { I18nManager, Pressable, View, type StyleProp, type ViewStyle } from 'react-native'
import Swipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable'
import type { IconComponent } from '../components/Icon'
import { RowActionsContext, type RowAction } from '../components/rowActions'
import { Text } from '../components/Text'
import { useTheme } from '../theme/ThemeProvider'

/*
 * @sarvika/drawingbook-react-native/gestures: swipe actions built on React Native Gesture Handler's ReanimatedSwipeable,
 * an optional peer dependency (Gesture Handler 2.24 or later, or 3, with Reanimated). Import from here only when the
 * app has both installed and GestureHandlerRootView at its root; `npx @sarvika/drawingbook-react-native add gestures` sets that up.
 */

export type SwipeActionTone = 'neutral' | 'accent' | 'danger'

export interface SwipeAction {
  /** The button text, also read by screen readers. Keep it to one word. */
  label: string
  onPress: () => void
  icon?: IconComponent
  /** Default 'neutral'. 'danger' for deleting. */
  tone?: SwipeActionTone
}

export interface SwipeRowProps {
  children: ReactNode
  /** Buttons revealed by swiping toward the end (from the start side): left in left-to-right languages. */
  start?: readonly SwipeAction[]
  /** Buttons revealed by swiping toward the start: right in left-to-right languages. The common place for Delete. */
  end?: readonly SwipeAction[]
  /** Close the row after an action runs. Default true. */
  closeOnAction?: boolean
  /** Default true. */
  enabled?: boolean
  onOpen?: (side: 'start' | 'end') => void
  onClose?: () => void
  /** The row's background, shown while it slides. Default the surface colour. */
  style?: StyleProp<ViewStyle>
  testID?: string
}

/** The width of one action button. */
export const SWIPE_ACTION_WIDTH = 76

/**
 * A list row that slides sideways to show actions, as in Mail. The same actions are offered to screen readers in the
 * row's actions menu: ListItem lists them on its own; a custom row reads them with useRowActions.
 */
export function SwipeRow({ children, start = [], end = [], closeOnAction = true, enabled = true, onOpen, onClose, style, testID }: SwipeRowProps) {
  const { colors } = useTheme()
  const ref = useRef<SwipeableMethods>(null)
  const rtl = I18nManager.isRTL
  const left = rtl ? end : start
  const right = rtl ? start : end

  const run = (a: SwipeAction) => {
    a.onPress()
    if (closeOnAction) ref.current?.close()
  }
  const forReaders = useMemo<RowAction[]>(
    () => [...start, ...end].map((a, i) => ({ name: `swipe-${i}`, label: a.label, run: () => a.onPress() })),
    [start, end],
  )

  const actions = (list: readonly SwipeAction[]) => (
    <View style={{ flexDirection: 'row' }}>
      {list.map((a, i) => (
        <ActionButton key={i} action={a} onPress={() => run(a)} />
      ))}
    </View>
  )

  return (
    <Swipeable
      ref={ref}
      testID={testID}
      enabled={enabled}
      friction={1.6}
      overshootLeft={false}
      overshootRight={false}
      leftThreshold={SWIPE_ACTION_WIDTH * 0.5}
      rightThreshold={SWIPE_ACTION_WIDTH * 0.5}
      renderLeftActions={left.length ? () => actions(left) : undefined}
      renderRightActions={right.length ? () => actions(right) : undefined}
      onSwipeableOpen={(d) => onOpen?.((d === 'left') !== rtl ? 'start' : 'end')}
      onSwipeableClose={() => onClose?.()}
      childrenContainerStyle={[{ backgroundColor: colors.surface }, style]}
    >
      <RowActionsContext.Provider value={forReaders}>{children}</RowActionsContext.Provider>
    </Swipeable>
  )
}

function ActionButton({ action, onPress }: { action: SwipeAction; onPress: () => void }) {
  const { colors } = useTheme()
  const tone = action.tone ?? 'neutral'
  const bg = tone === 'danger' ? colors.badSolid : tone === 'accent' ? colors.accent : colors.tonalActive
  const fg = tone === 'danger' ? colors.onBadSolid : tone === 'accent' ? colors.onAccent : colors.ink
  const Glyph = action.icon
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={action.label}
      onPress={onPress}
      style={({ pressed }) => ({ width: SWIPE_ACTION_WIDTH, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: bg, opacity: pressed ? 0.85 : 1 })}
    >
      {Glyph && <Glyph size={18} color={fg} strokeWidth={2} />}
      <Text size="xs" weight="semibold" style={{ color: fg }} numberOfLines={1}>{action.label}</Text>
    </Pressable>
  )
}
