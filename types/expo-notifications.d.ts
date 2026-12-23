// The part of expo-notifications that src/notifications uses, so the library builds without installing it (it is an
// optional peer dependency). Checked against expo-notifications 0.31 (SDK 53) to 58.1.
declare module 'expo-notifications' {
  export enum AndroidImportance { UNKNOWN = 0, UNSPECIFIED = 1, NONE = 2, MIN = 3, LOW = 4, DEFAULT = 5, HIGH = 6, MAX = 7 }
  export enum IosAuthorizationStatus { NOT_DETERMINED = 0, DENIED = 1, AUTHORIZED = 2, PROVISIONAL = 3, EPHEMERAL = 4 }
  export interface NotificationPermissionsStatus {
    status: 'granted' | 'denied' | 'undetermined'
    granted: boolean
    canAskAgain: boolean
    ios?: { status: IosAuthorizationStatus }
  }
  export interface NotificationPermissionsRequest {
    ios?: { allowAlert?: boolean; allowBadge?: boolean; allowSound?: boolean; allowProvisional?: boolean }
  }
  export function getPermissionsAsync(): Promise<NotificationPermissionsStatus>
  export function requestPermissionsAsync(request?: NotificationPermissionsRequest): Promise<NotificationPermissionsStatus>
  export function setNotificationChannelAsync(id: string, channel: { name: string; importance: AndroidImportance; description?: string | null; lightColor?: string; vibrationPattern?: number[] | null }): Promise<unknown>
  export interface NotificationContent { title: string | null; subtitle?: string | null; body: string | null; data: Record<string, unknown> }
  export interface Notification { date: number; request: { identifier: string; content: NotificationContent } }
  export interface NotificationResponse { notification: Notification; actionIdentifier: string }
  export interface NotificationBehavior { shouldShowBanner: boolean; shouldShowList: boolean; shouldPlaySound: boolean; shouldSetBadge: boolean }
  export function setNotificationHandler(handler: { handleNotification: (n: Notification) => Promise<NotificationBehavior> } | null): void
  export function addNotificationReceivedListener(listener: (n: Notification) => void): { remove: () => void }
  export function addNotificationResponseReceivedListener(listener: (r: NotificationResponse) => void): { remove: () => void }
  export function getLastNotificationResponseAsync(): Promise<NotificationResponse | null>
  export const DEFAULT_ACTION_IDENTIFIER: string
}
