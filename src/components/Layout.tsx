import { createContext, useCallback, useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react'
import {
  Keyboard, LayoutAnimation, Platform, RefreshControl, ScrollView, View,
  type KeyboardEvent, type RefreshControlProps, type StyleProp, type ViewStyle,
} from 'react-native'
import { space } from '../theme/color'
import { useReducedMotion } from '../theme/motion'
import { useTheme } from '../theme/ThemeProvider'
import { Stack } from './Stack'
import { Heading, Text } from './Text'

/* ------------------------------------------------------------------------------------------------------------------ */
/* Safe-area insets                                                                                                    */
/* ------------------------------------------------------------------------------------------------------------------ */

export interface Insets {
  top: number
  right: number
  bottom: number
  left: number
}

const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 }
const InsetsContext = createContext<Insets | null>(null)

/**
 * Gives Screen the safe-area insets: the notch, the status bar, the home indicator. The library has no native code, so
 * it does not measure them itself; pass them from react-native-safe-area-context once at the root:
 *
 * ```tsx
 * const insets = useSafeAreaInsets()
 * <InsetsProvider insets={insets}>…</InsetsProvider>
 * ```
 */
export function InsetsProvider({ insets, children }: { insets: Insets; children: ReactNode }) {
  return <InsetsContext.Provider value={insets}>{children}</InsetsContext.Provider>
}

/** The insets of the nearest InsetsProvider; all 0 outside one. */
export function useInsets(): Insets {
  return useContext(InsetsContext) ?? NO_INSETS
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Keyboard                                                                                                            */
/* ------------------------------------------------------------------------------------------------------------------ */

export interface KeyboardState {
  /** Whether the software keyboard is on screen. */
  shown: boolean
  /** Its height in points; 0 when hidden. */
  height: number
  /** Where its top edge is, from the top of the screen; null when hidden. */
  top: number | null
  /** How long its animation runs (iOS); 0 on Android. */
  duration: number
}

const HIDDEN: KeyboardState = { shown: false, height: 0, top: null, duration: 0 }

/**
 * The software keyboard: shown or not, its height and top edge. iOS reports it as it starts to move, Android once it
 * has moved. On the web it stays hidden.
 */
export function useKeyboard(): KeyboardState {
  const [state, setState] = useState<KeyboardState>(HIDDEN)
  useEffect(() => {
    const ios = Platform.OS === 'ios'
    const show = (e: KeyboardEvent) => {
      const { height, screenY } = e.endCoordinates
      // iOS sends a frame change with the keyboard off screen when it hides.
      if (height <= 0) return setState({ ...HIDDEN, duration: e.duration ?? 0 })
      setState({ shown: true, height, top: screenY, duration: e.duration ?? 0 })
    }
    const hide = (e?: KeyboardEvent) => setState({ ...HIDDEN, duration: e?.duration ?? 0 })
    const subs = ios
      ? [Keyboard.addListener('keyboardWillChangeFrame', show), Keyboard.addListener('keyboardWillHide', hide)]
      : [Keyboard.addListener('keyboardDidShow', show), Keyboard.addListener('keyboardDidHide', hide)]
    return () => subs.forEach((s) => s.remove())
  }, [])
  return state
}

/**
 * How much of a box the keyboard covers: the box's bottom edge below the keyboard's top edge, both from the top of the
 * window. 0 when the keyboard is hidden or the window already shrank above it (Android `adjustResize`).
 */
export function keyboardOverlap(boxBottom: number, keyboardTop: number | null): number {
  if (keyboardTop === null) return 0
  return Math.max(0, Math.round(boxBottom - keyboardTop))
}

export interface KeyboardAwareProps {
  children?: ReactNode
  /** Default true. Off, it is a plain view. */
  enabled?: boolean
  /** Extra space between the content and the keyboard, in points. */
  offset?: number
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * Lifts its content above the software keyboard by the part of it the keyboard covers, measured on screen. It works the
 * same on iOS and Android, edge to edge or not: where Android already shrank the window, nothing is covered and nothing
 * moves. Put the inputs and the actions that go with them inside it.
 */
export function KeyboardAware({ children, enabled = true, offset = 0, style, testID }: KeyboardAwareProps) {
  const keyboard = useKeyboard()
  const reduced = useReducedMotion()
  const box = useRef<ComponentRef<typeof View>>(null)
  const [lift, setLift] = useState(0)

  const measure = useCallback(() => {
    if (!enabled || !keyboard.shown) return setLift(0)
    box.current?.measureInWindow((_x, y, _w, h) => {
      // The lift is padding inside the box, so the box's own frame does not move with it.
      const next = keyboardOverlap(y + h, keyboard.top)
      setLift(next > 0 ? next + offset : 0)
    })
  }, [enabled, keyboard.shown, keyboard.top, offset])

  useEffect(() => {
    if (Platform.OS === 'ios' && !reduced && keyboard.duration > 0) {
      LayoutAnimation.configureNext({ duration: keyboard.duration, update: { type: LayoutAnimation.Types.keyboard } })
    }
    measure()
  }, [keyboard, measure, reduced])

  return (
    <View ref={box} testID={testID} style={[{ flex: 1 }, style, lift > 0 && { paddingBottom: lift }]}>
      {children}
    </View>
  )
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Screen                                                                                                              */
/* ------------------------------------------------------------------------------------------------------------------ */

export type ScreenEdge = 'top' | 'right' | 'bottom' | 'left'
export type ScreenBackground = 'canvas' | 'surface' | 'panel'

export interface ScreenProps {
  children?: ReactNode
  /** Scrolls the content. Default false: the content fills the screen, for a list or a layout of its own. */
  scroll?: boolean
  /** Keeps the content and the footer above the software keyboard. Default true. */
  keyboard?: boolean
  /** The sides that keep clear of the notch and the home indicator. Default all. Leave out `top` under a navigation header. */
  edges?: readonly ScreenEdge[]
  /** Space around the content, in steps of 4px. Default 4 (16px). */
  padding?: number
  /** Space between the children, in steps of 4px. Default 4. */
  gap?: number
  /** Default `canvas`. */
  background?: ScreenBackground
  /** Pinned above the content: a title bar or a search field. */
  header?: ReactNode
  /** Pinned under the content and above the keyboard: the screen's main action. */
  footer?: ReactNode
  /** With `scroll`: pull to refresh. */
  refreshing?: boolean
  onRefresh?: () => void
  /** With `scroll`: show the scroll indicator. Default true. */
  scrollIndicator?: boolean
  /** With `scroll`: the scroll view, to scroll it from code. */
  scrollRef?: Ref<ComponentRef<typeof ScrollView>>
  /** Added to the style of the content. */
  contentStyle?: StyleProp<ViewStyle>
  style?: StyleProp<ViewStyle>
  testID?: string
}

const ALL_EDGES: readonly ScreenEdge[] = ['top', 'right', 'bottom', 'left']

/**
 * A whole screen: the background, the safe areas (from InsetsProvider), the keyboard, and optionally scrolling, pull to
 * refresh, a pinned header and a pinned footer for the main action.
 */
export function Screen({
  children, scroll = false, keyboard = true, edges = ALL_EDGES, padding = 4, gap = 4, background = 'canvas',
  header, footer, refreshing, onRefresh, scrollIndicator = true, scrollRef, contentStyle, style, testID,
}: ScreenProps) {
  const { colors } = useTheme()
  const insets = useInsets()
  const { shown: keyboardShown } = useKeyboard()
  const edge = (e: ScreenEdge) => (edges.includes(e) ? insets[e] : 0)
  // Under the keyboard the home indicator is covered, so its inset is not needed.
  const bottom = keyboard && keyboardShown ? 0 : edge('bottom')
  const pad = space(padding)

  const content = scroll ? (
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1 }}
      showsVerticalScrollIndicator={scrollIndicator}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      contentContainerStyle={[{ padding: pad, gap: space(gap), paddingBottom: pad + (footer ? 0 : bottom) }, contentStyle]}
      refreshControl={onRefresh ? <ThemedRefresh refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1, padding: pad, gap: space(gap), paddingBottom: pad + (footer ? 0 : bottom) }, contentStyle]}>{children}</View>
  )

  return (
    <View
      testID={testID}
      style={[
        { flex: 1, backgroundColor: colors[background], paddingTop: edge('top'), paddingLeft: edge('left'), paddingRight: edge('right') },
        style,
      ]}
    >
      {header}
      <KeyboardAware enabled={keyboard}>
        {content}
        {footer !== undefined && (
          <View style={{ paddingHorizontal: pad, paddingTop: space(3), paddingBottom: space(3) + bottom, borderTopWidth: 1, borderTopColor: colors.lineSoft, backgroundColor: colors[background] }}>
            {footer}
          </View>
        )}
      </KeyboardAware>
    </View>
  )
}

/**
 * Pull to refresh in the theme's colors: the spinner in accent on Android, subtle on iOS. It passes every other prop on,
 * children included: on Android React Native puts the scroll view inside the refresh control.
 */
export function ThemedRefresh(props: RefreshControlProps) {
  const { colors } = useTheme()
  return <RefreshControl tintColor={colors.subtle} colors={[colors.accent]} progressBackgroundColor={colors.surface} {...props} />
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Form section                                                                                                        */
/* ------------------------------------------------------------------------------------------------------------------ */

export interface FormSectionProps {
  /** Read as a heading by screen readers. */
  title?: ReactNode
  /** A line under the title. */
  description?: ReactNode
  /** The fields: Field, Select, Checkbox, Switch… */
  children?: ReactNode
  /** A small note under the fields. */
  footer?: ReactNode
  /** Space between the fields, in steps of 4px. Default 4. */
  gap?: number
}

/** A group of fields under a title, with the spacing forms use everywhere. Put several in a scrolling Screen. */
export function FormSection({ title, description, children, footer, gap = 4 }: FormSectionProps) {
  return (
    <Stack gap={3}>
      {(title !== undefined || description !== undefined) && (
        <Stack gap={1}>
          {title !== undefined && (typeof title === 'string' ? <Heading level={2}>{title}</Heading> : title)}
          {description !== undefined && (typeof description === 'string' ? <Text size="sm" tone="muted">{description}</Text> : description)}
        </Stack>
      )}
      <Stack gap={gap}>{children}</Stack>
      {footer !== undefined && (typeof footer === 'string' ? <Text size="xs" tone="subtle">{footer}</Text> : footer)}
    </Stack>
  )
}
