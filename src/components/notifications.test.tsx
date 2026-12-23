import { Platform } from 'react-native'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { renderWithTheme } from '../test/render'
import { Toaster, toast } from './Toast'

// expo-notifications is an optional peer and not installed here: a stand-in with the parts the module uses.
const mockN = {
  received: [] as ((n: unknown) => void)[],
  responses: [] as ((r: unknown) => void)[],
  last: null as unknown,
  handler: undefined as unknown,
  status: { status: 'undetermined', granted: false, canAskAgain: true } as Record<string, unknown>,
  channels: [] as unknown[],
  asked: [] as unknown[],
}
jest.mock('expo-notifications', () => ({
  AndroidImportance: { LOW: 4, DEFAULT: 5, HIGH: 6 },
  IosAuthorizationStatus: { NOT_DETERMINED: 0, DENIED: 1, AUTHORIZED: 2, PROVISIONAL: 3, EPHEMERAL: 4 },
  getPermissionsAsync: jest.fn(async () => mockN.status),
  requestPermissionsAsync: jest.fn(async (req: unknown) => { mockN.asked.push(req); return { status: 'granted', granted: true, canAskAgain: true } }),
  setNotificationChannelAsync: jest.fn(async (id: string, c: object) => { mockN.channels.push({ id, ...c }); return null }),
  setNotificationHandler: jest.fn((h: unknown) => { mockN.handler = h }),
  addNotificationReceivedListener: jest.fn((l: (n: unknown) => void) => { mockN.received.push(l); return { remove: () => { mockN.received = mockN.received.filter((x) => x !== l) } } }),
  addNotificationResponseReceivedListener: jest.fn((l: (r: unknown) => void) => { mockN.responses.push(l); return { remove: () => { mockN.responses = mockN.responses.filter((x) => x !== l) } } }),
  getLastNotificationResponseAsync: jest.fn(async () => mockN.last),
}), { virtual: true })

/* eslint-disable @typescript-eslint/no-require-imports */
const N = require('../notifications') as typeof import('../notifications')

const note = (id: string, title: string | null, body: string | null, data = {}) => ({ date: 1, request: { identifier: id, content: { title, body, data } } })

beforeEach(() => {
  mockN.channels = []
  mockN.asked = []
  mockN.last = null
  mockN.status = { status: 'undetermined', granted: false, canAskAgain: true }
  toast.dismiss()
})

describe('permission', () => {
  it('reads four answers from the status', () => {
    expect(N.permissionFrom({ status: 'granted', granted: true, canAskAgain: true })).toEqual({ status: 'granted', canAskAgain: true })
    expect(N.permissionFrom({ status: 'denied', granted: false, canAskAgain: false })).toEqual({ status: 'denied', canAskAgain: false })
    expect(N.permissionFrom({ status: 'undetermined', granted: false, canAskAgain: true })).toEqual({ status: 'undetermined', canAskAgain: true })
    expect(N.permissionFrom({ status: 'granted', granted: true, canAskAgain: true, ios: { status: 3 } })).toEqual({ status: 'provisional', canAskAgain: true })
  })

  it('does not ask again once granted or denied for good', async () => {
    mockN.status = { status: 'denied', granted: false, canAskAgain: false }
    expect(await N.askNotificationPermission()).toEqual({ status: 'denied', canAskAgain: false })
    mockN.status = { status: 'granted', granted: true, canAskAgain: true }
    expect((await N.askNotificationPermission()).status).toBe('granted')
    expect(mockN.asked).toHaveLength(0)
  })

  it('asks provisionally on request', async () => {
    await N.askNotificationPermission({ provisional: true })
    expect(mockN.asked).toEqual([{ ios: { allowAlert: true, allowBadge: true, allowSound: true, allowProvisional: true } }])
  })

  it('on Android, makes a channel before asking, as Android 13 needs one for the prompt', async () => {
    const os = Platform.OS
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true })
    try {
      await N.askNotificationPermission()
      expect(mockN.channels).toEqual([{ id: 'default', name: 'General', description: null, importance: 5, lightColor: undefined }])
      expect(mockN.asked).toHaveLength(1)
      await N.setUpNotificationChannels([{ id: 'reminders', name: 'Reminders', importance: 'high' }], '#6040E0')
      expect(mockN.channels[1]).toEqual({ id: 'reminders', name: 'Reminders', description: null, importance: 6, lightColor: '#6040E0' })
    } finally {
      Object.defineProperty(Platform, 'OS', { value: os, configurable: true })
    }
  })

  it('makes no channels on iOS', async () => {
    await N.setUpNotificationChannels()
    expect(mockN.channels).toHaveLength(0)
  })
})

describe('NotificationToasts', () => {
  it('shows a notification that arrives while open as a toast, with an action', async () => {
    const onOpen = jest.fn()
    const { unmount } = await renderWithTheme(<><Toaster /><N.NotificationToasts openLabel="View" onOpen={onOpen} /></>)
    const behaviour = await (mockN.handler as { handleNotification: () => Promise<object> }).handleNotification()
    expect(behaviour).toEqual({ shouldShowBanner: false, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false })
    const n = note('a', 'Visit at 4 PM', 'Dr Mehta, room 12')
    await act(() => mockN.received.forEach((l) => l(n)))
    expect(screen.getByText('Visit at 4 PM')).toBeOnTheScreen()
    expect(screen.getByText('Dr Mehta, room 12')).toBeOnTheScreen()
    await fireEvent.press(screen.getByText('View'))
    expect(onOpen).toHaveBeenCalledWith(n)
    await unmount()
    expect(mockN.received).toHaveLength(0)
    expect(mockN.handler).toBeNull()
  })

  it("'banner' leaves it to the system", async () => {
    await renderWithTheme(<N.NotificationToasts foreground="banner" />)
    expect(mockN.received).toHaveLength(0)
    expect(await (mockN.handler as { handleNotification: () => Promise<{ shouldShowBanner: boolean }> }).handleNotification()).toMatchObject({ shouldShowBanner: true })
  })
})

describe('useNotificationOpen', () => {
  it('handles the tap that opened the app, and later taps, each once', async () => {
    const onOpen = jest.fn()
    const cold = { notification: note('cold', 'Hi', null, { route: 'Visit/12' }), actionIdentifier: 'default' }
    mockN.last = cold
    function Probe() {
      N.useNotificationOpen(onOpen)
      return null
    }
    await renderWithTheme(<Probe />)
    await act(async () => { await Promise.resolve() })
    expect(onOpen).toHaveBeenCalledWith({ route: 'Visit/12' }, cold)
    // The same response through the listener is not handled twice.
    await act(() => mockN.responses.forEach((l) => l(cold)))
    const warm = { notification: note('warm', 'Hi', null, { route: 'Visit/13' }), actionIdentifier: 'default' }
    await act(() => mockN.responses.forEach((l) => l(warm)))
    expect(onOpen.mock.calls.map((c) => c[0])).toEqual([{ route: 'Visit/12' }, { route: 'Visit/13' }])
  })
})
