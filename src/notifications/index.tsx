import { useEffect, useRef } from 'react'
import { Platform } from 'react-native'
import * as Notifications from 'expo-notifications'
import { toast } from '../components/Toast'

/*
 * @sarvika/drawingbook-react-native/notifications: the small parts every app with notifications writes, on top of
 * expo-notifications (an optional peer dependency): Android channels, asking for permission, showing a notification
 * that arrives while the app is open as a Drawing Book toast, and handling a tap. Scheduling and push tokens stay with
 * expo-notifications itself. In bare React Native, run `npx install-expo-modules@latest` once first.
 */

export type ChannelImportance = 'low' | 'default' | 'high'

export interface NotificationChannelSpec {
  /** Stays the same for the life of the app: Android keeps a channel's settings under its id. */
  id: string
  /** Shown in the app's notification settings, such as "Reminders". */
  name: string
  description?: string
  /** 'high' makes a sound and shows a banner; 'low' is silent. Default 'default'. */
  importance?: ChannelImportance
}

/** One channel for apps that do not need more. */
export const DEFAULT_CHANNELS: readonly NotificationChannelSpec[] = [{ id: 'default', name: 'General', importance: 'default' }]

const IMPORTANCE: Record<ChannelImportance, Notifications.AndroidImportance> = {
  low: Notifications.AndroidImportance.LOW,
  default: Notifications.AndroidImportance.DEFAULT,
  high: Notifications.AndroidImportance.HIGH,
}

let channelsReady: Promise<void> | null = null

/**
 * Creates the Android channels (Android 8+ shows notifications only in a channel). Safe to call again with the same
 * channels; it does nothing on iOS and the web. Call it before asking for permission: Android 13+ shows the permission
 * prompt only once a channel exists.
 */
export function setUpNotificationChannels(channels: readonly NotificationChannelSpec[] = DEFAULT_CHANNELS, lightColor?: string): Promise<void> {
  if (Platform.OS !== 'android') return Promise.resolve()
  channelsReady = Promise.all(
    channels.map((c) => Notifications.setNotificationChannelAsync(c.id, {
      name: c.name,
      description: c.description ?? null,
      importance: IMPORTANCE[c.importance ?? 'default'],
      lightColor,
    })),
  ).then(() => undefined)
  return channelsReady
}

export type NotificationPermission = 'granted' | 'provisional' | 'denied' | 'undetermined'

export interface NotificationPermissionResult {
  status: NotificationPermission
  /** False once the person has said no for good: only the system settings can change it (Linking.openSettings()). */
  canAskAgain: boolean
}

/** Reads expo-notifications' status as one of four answers. */
export function permissionFrom(s: Notifications.NotificationPermissionsStatus): NotificationPermissionResult {
  if (s.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) return { status: 'provisional', canAskAgain: true }
  if (s.granted || s.ios?.status === Notifications.IosAuthorizationStatus.EPHEMERAL) return { status: 'granted', canAskAgain: s.canAskAgain }
  return { status: s.status === 'denied' ? 'denied' : 'undetermined', canAskAgain: s.canAskAgain }
}

export async function getNotificationPermission(): Promise<NotificationPermissionResult> {
  return permissionFrom(await Notifications.getPermissionsAsync())
}

/**
 * Asks for permission, once it makes sense to the person (after they turn on reminders, not at first launch). With
 * `provisional` on iOS, nothing is asked: notifications go quietly to the Notification Center until the person chooses.
 * Already granted, or denied for good, it does not ask again.
 */
export async function askNotificationPermission({ provisional = false }: { provisional?: boolean } = {}): Promise<NotificationPermissionResult> {
  const now = await getNotificationPermission()
  if (now.status === 'granted' || !now.canAskAgain) return now
  if (now.status === 'provisional' && provisional) return now
  if (Platform.OS === 'android' && !channelsReady) await setUpNotificationChannels()
  return permissionFrom(await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: true, allowSound: true, allowProvisional: provisional },
  }))
}

export interface NotificationToastsProps {
  /**
   * What a notification that arrives while the app is open does. 'toast' (default): a Drawing Book toast, and the
   * notification stays in the list. 'banner': the system banner. 'list': only into the list.
   */
  foreground?: 'toast' | 'banner' | 'list'
  /** The Toaster to show toasts in. Default 'default'. */
  toaster?: string
  /** A label for the toast's action, which calls onOpen. Leave out for no action. */
  openLabel?: string
  onOpen?: (n: Notifications.Notification) => void
}

/**
 * Decides how notifications show while the app is open. Mount it once, next to the Toaster. It renders nothing.
 */
export function NotificationToasts({ foreground = 'toast', toaster, openLabel, onOpen }: NotificationToastsProps) {
  const open = useRef(onOpen)
  open.current = onOpen
  useEffect(() => {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: foreground === 'banner',
        shouldShowList: true,
        shouldPlaySound: foreground === 'banner',
        shouldSetBadge: false,
      }),
    })
    const sub = foreground === 'toast'
      ? Notifications.addNotificationReceivedListener((n) => {
          const { title, body } = n.request.content
          toast(title ?? body ?? 'New notification', {
            description: title ? body ?? undefined : undefined,
            toaster,
            action: openLabel && open.current ? { label: openLabel, onPress: () => open.current?.(n) } : undefined,
          })
        })
      : null
    return () => {
      sub?.remove()
      Notifications.setNotificationHandler(null)
    }
  }, [foreground, toaster, openLabel])
  return null
}

/**
 * Calls `onOpen` when the person taps a notification, also one that opened the app from closed. Each tap is handled
 * once. `data` is the notification's data, such as a route to open.
 */
export function useNotificationOpen(onOpen: (data: Record<string, unknown>, response: Notifications.NotificationResponse) => void) {
  const handler = useRef(onOpen)
  handler.current = onOpen
  useEffect(() => {
    const seen = new Set<string>()
    const handle = (r: Notifications.NotificationResponse | null) => {
      if (!r) return
      const key = `${r.notification.request.identifier}:${r.notification.date}:${r.actionIdentifier}`
      if (seen.has(key)) return
      seen.add(key)
      handler.current(r.notification.request.content.data ?? {}, r)
    }
    let alive = true
    Notifications.getLastNotificationResponseAsync().then((r) => alive && handle(r))
    const sub = Notifications.addNotificationResponseReceivedListener(handle)
    return () => {
      alive = false
      sub.remove()
    }
  }, [])
}
