import { useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Pressable, View } from 'react-native'
import { nativeDriver, useReducedMotion } from '../theme/motion'
import { useTheme } from '../theme/ThemeProvider'
import { radius } from '../theme/tokens.generated'
import { Button } from './Button'
import { Stack } from './Stack'
import { Text } from './Text'

export type ToastTone = 'default' | 'success' | 'error'

export interface ToastOptions {
  description?: string
  /** One action, such as Undo. Pressing it also closes the toast. */
  action?: { label: string; onPress: () => void }
  /** Milliseconds on screen. Default 4 seconds, 8 for errors. */
  duration?: number
  /** The Toaster to show it in, by its id. Default 'default'. Use it for a toaster scoped to one area, such as a preview. */
  toaster?: string
}

export type ToasterPlacement = 'top' | 'top-end' | 'bottom-end'

interface Item extends ToastOptions {
  id: number
  toaster: string
  message: string
  tone: ToastTone
}

let items: Item[] = []
let nextId = 1
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

function show(message: string, tone: ToastTone, options: ToastOptions = {}): number {
  const id = nextId++
  const toaster = options.toaster ?? 'default'
  items = [{ id, message, tone, ...options, toaster }, ...items.filter((t) => t.toaster !== toaster), ...items.filter((t) => t.toaster === toaster).slice(0, 2)]
  emit()
  AccessibilityInfo.announceForAccessibility(options.description ? `${message}. ${options.description}` : message)
  return id
}

/**
 * Shows a short message at the top of the screen. Call it from anywhere once a Toaster is mounted:
 * `toast('Saved')`, `toast.success('Invoice sent')`, `toast.error("Couldn't save", { description })`.
 */
export const toast = Object.assign((message: string, options?: ToastOptions) => show(message, 'default', options), {
  success: (message: string, options?: ToastOptions) => show(message, 'success', options),
  error: (message: string, options?: ToastOptions) => show(message, 'error', options),
  dismiss: (id?: number) => {
    items = id === undefined ? [] : items.filter((t) => t.id !== id)
    emit()
  },
})

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

function ToastCard({ item, from, maxWidth }: { item: Item; from: 'top' | 'bottom'; maxWidth?: number }) {
  const { colors, shadows } = useTheme()
  const reduced = useReducedMotion()
  const enter = useRef(new Animated.Value(reduced ? 1 : 0)).current
  useEffect(() => {
    Animated.timing(enter, { toValue: 1, duration: reduced ? 0 : 180, useNativeDriver: nativeDriver }).start()
    const t = setTimeout(() => toast.dismiss(item.id), item.duration ?? (item.tone === 'error' ? 8000 : 4000))
    return () => clearTimeout(t)
  }, [enter, item, reduced])
  const dot = item.tone === 'success' ? colors.ok : item.tone === 'error' ? colors.bad : null
  return (
    <Animated.View style={{ width: '100%', maxWidth, opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [from === 'top' ? -12 : 12, 0] }) }] }}>
      <Pressable
        accessibilityRole="alert"
        accessibilityHint="Closes the message"
        onPress={() => toast.dismiss(item.id)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: radius.control, backgroundColor: colors.toast, borderWidth: 1, borderColor: colors.toastLine, boxShadow: shadows.raised }}
      >
        {dot && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot }} />}
        <Stack grow gap={0.5}>
          <Text weight="medium">{item.message}</Text>
          {item.description !== undefined && <Text size="sm" tone="muted">{item.description}</Text>}
        </Stack>
        {item.action && (
          <Button size="sm" variant="ghost" onPress={() => { item.action!.onPress(); toast.dismiss(item.id) }}>
            {item.action.label}
          </Button>
        )}
      </Pressable>
    </Animated.View>
  )
}

export interface ToasterProps {
  /** Which toasts it shows: those sent with the same `toaster` option. Default 'default'. */
  id?: string
  /** Space from the edge the toasts come from: the top, or the bottom for 'bottom-end'. Default 56, to clear the status bar. */
  offset?: number
  /** Space from the sides. Default 16. */
  inset?: number
  /**
   * Where the toasts stand. 'top' (default) spans the width, as on a phone. 'top-end' and 'bottom-end' keep them
   * to `maxWidth` against the trailing edge, as on a tablet or a wide web page.
   */
  placement?: ToasterPlacement
  /** Widest a toast grows with 'top-end' and 'bottom-end'. Default 380. */
  maxWidth?: number
  children?: ReactNode
}

/**
 * The host of the toasts. Mount one at the end of the app's root inside ThemeProvider. Mount more with their own `id`
 * to show toasts inside one area, such as a phone preview: its parent sets the bounds, as the toaster is absolutely placed.
 */
export function Toaster({ id = 'default', offset = 56, inset = 16, placement = 'top', maxWidth = 380 }: ToasterProps) {
  const all = useSyncExternalStore(subscribe, () => items, () => items)
  const list = all.filter((t) => t.toaster === id)
  if (list.length === 0) return null
  const bottom = placement === 'bottom-end'
  const end = placement !== 'top'
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute', zIndex: 1000, gap: 8, left: inset, right: inset,
        ...(bottom ? { bottom: offset } : { top: offset }),
        alignItems: end ? 'flex-end' : 'stretch',
        flexDirection: bottom ? 'column-reverse' : 'column',
      }}
    >
      {list.map((t) => <ToastCard key={t.id} item={t} from={bottom ? 'bottom' : 'top'} maxWidth={end ? maxWidth : undefined} />)}
    </View>
  )
}
