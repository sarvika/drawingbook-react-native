import { act, fireEvent, screen } from '@testing-library/react-native'
import { Text as NativeText, View } from 'react-native'
import { renderWithTheme } from '../test/render'
import { ThemeProvider } from '../theme/ThemeProvider'
import { opacity } from '../theme/opacity'
import { lightColors } from '../theme/tokens.generated'
import { Avatar, AvatarStack, avatarTint, initialsOf } from './Avatar'
import { ConfirmHost, confirmDialog, confirmThen } from './Confirm'
import { Icon, IconMark } from './Icon'
import { Image } from './Image'
import { Notice } from './Notice'
import { Progress, ProgressNote } from './Progress'

const flat = (el: { props: { style?: unknown } }) => Object.assign({}, ...[el.props.style].flat(Infinity).filter(Boolean))

/** A stand-in icon component that shows the props it was given. */
const Glyph = ({ size, color }: { size?: number; color?: string }) => <NativeText testID="glyph">{`${size} ${color}`}</NativeText>

describe('opacity steps', () => {
  it('keep the values components used before', () => {
    expect(opacity).toMatchObject({ disabled: 0.5, scrim: 0.3, scrimDark: 0.6 })
  })
})

describe('Icon', () => {
  it('sizes and colors the icon from the scale, and hides it unless labelled', async () => {
    await renderWithTheme(<Icon icon={Glyph} size="lg" tone="accent" />)
    expect(screen.getByTestId('glyph', { includeHiddenElements: true })).toHaveTextContent(`20 ${lightColors.accent}`)
    expect(screen.queryByRole('image')).toBeNull()
  })

  it('takes points and a label', async () => {
    await renderWithTheme(<Icon icon={Glyph} size={22} label="Synced" />)
    expect(screen.getByRole('image', { name: 'Synced' })).toBeTruthy()
    expect(screen.getByTestId('glyph')).toHaveTextContent(`22 ${lightColors.icon}`)
  })

  it('IconMark puts a half-size icon on a tinted tile', async () => {
    await renderWithTheme(<IconMark icon={Glyph} size={40} tone="ok" variant="soft" label="Paid" />)
    const mark = screen.getByRole('image', { name: 'Paid' })
    expect(flat(mark)).toMatchObject({ width: 40, backgroundColor: lightColors.okSoft, borderRadius: 20 })
    expect(screen.getByTestId('glyph')).toHaveTextContent(`20 ${lightColors.ok}`)
  })
})

describe('Avatar', () => {
  it('makes initials and tints the same way as the web', () => {
    expect(initialsOf('Ana López')).toBe('AL')
    expect(initialsOf('  cher ')).toBe('C')
    expect(initialsOf('Mary Jane Watson')).toBe('MJ')
    expect(initialsOf('')).toBe('')
    // The sum of char codes mod 7, plus one: "A" is 65 → 65 % 7 = 2 → tint 3.
    expect(avatarTint('A')).toBe(3)
    expect(avatarTint('user-42')).toBe(avatarTint('user-42'))
  })

  it('is hidden beside a name, read as the name alone, and with its status', async () => {
    const { rerender } = await renderWithTheme(<Avatar name="Ana López" />)
    expect(screen.queryByRole('image')).toBeNull()
    expect(screen.getByText('AL', { includeHiddenElements: true })).toBeTruthy()
    await rerender(<ThemeProvider mode="light"><Avatar name="Ana López" alone /></ThemeProvider>)
    expect(screen.getByRole('image', { name: 'Ana López' })).toBeTruthy()
    await rerender(<ThemeProvider mode="light"><Avatar name="Ana López" status="away" /></ThemeProvider>)
    expect(screen.getByRole('image', { name: 'Ana López, Away' })).toBeTruthy()
  })

  it('shows the photo once it loads and keeps the initials when it fails', async () => {
    await renderWithTheme(<Avatar name="Ana López" src="https://example.com/ana.jpg" size={40} alone />)
    const photo = () => screen.queryByTestId('avatar-photo')
    expect(flat(photo()!).opacity).toBe(0)
    await fireEvent(photo()!, 'load')
    expect(flat(photo()!).opacity).toBe(1)
    await fireEvent(photo()!, 'error')
    expect(photo()).toBeNull()
    expect(screen.getByText('AL')).toBeTruthy()
  })

  it('snaps to the size scale', async () => {
    // As on the web: the nearest size, and the smaller one on a tie.
    const { rerender } = await renderWithTheme(<Avatar name="Ana" size={38} alone />)
    expect(flat(screen.getByRole('image', { name: 'Ana' }))).toMatchObject({ width: 40, height: 40 })
    await rerender(<ThemeProvider mode="light"><Avatar name="Ana" size={36} alone /></ThemeProvider>)
    expect(flat(screen.getByRole('image', { name: 'Ana' }))).toMatchObject({ width: 32, height: 32 })
  })

  it('AvatarStack shows the first few and names the rest', async () => {
    const people = ['Ana López', 'Dev Marsh', 'Kim Park', 'Ravi Shah', 'Sun Li', 'Nina Berg'].map((name) => ({ key: name, name }))
    await renderWithTheme(<AvatarStack people={people} max={3} />)
    expect(screen.getByLabelText('6 people')).toBeTruthy()
    expect(screen.getAllByRole('image')).toHaveLength(4)
    expect(screen.getByRole('image', { name: 'and 3 more: Ravi Shah, Sun Li, Nina Berg' })).toHaveTextContent('+3')
  })
})

describe('Image', () => {
  it('shows a skeleton while loading, then the image', async () => {
    const onLoad = jest.fn()
    await renderWithTheme(<Image testID="img" source="https://example.com/a.jpg" alt="A lake" aspectRatio={16 / 9} onLoad={onLoad} />)
    await fireEvent(screen.getByTestId('img'), 'layout', { nativeEvent: { layout: { width: 320, height: 180, x: 0, y: 0 } } })
    expect(screen.getByTestId('image-loading', { includeHiddenElements: true })).toBeTruthy()
    expect(screen.getByRole('image', { name: 'A lake' })).toBeTruthy()
    expect(flat(screen.getByTestId('img'))).toMatchObject({ aspectRatio: 16 / 9, borderRadius: 8 })
    await fireEvent(screen.getByTestId('image-source', { includeHiddenElements: true }), 'load')
    expect(screen.queryByTestId('image-loading', { includeHiddenElements: true })).toBeNull()
    expect(onLoad).toHaveBeenCalled()
  })

  it('falls back when it fails, and is hidden when decorative', async () => {
    const onError = jest.fn()
    await renderWithTheme(<Image testID="img" source={{ uri: 'bad' }} alt="" width={200} height={120} onError={onError} />)
    await fireEvent(screen.getByTestId('img', { includeHiddenElements: true }), 'layout', { nativeEvent: { layout: { width: 200, height: 120, x: 0, y: 0 } } })
    expect(screen.queryByRole('image')).toBeNull()
    await fireEvent(screen.getByTestId('image-source', { includeHiddenElements: true }), 'error')
    expect(onError).toHaveBeenCalled()
    expect(screen.getByText('Image unavailable', { includeHiddenElements: true })).toBeTruthy()
  })

  it('starts loading again when the source changes', async () => {
    const { rerender } = await renderWithTheme(<Image testID="img" source="a.jpg" alt="Photo" width={100} height={100} />)
    const native = () => screen.queryByTestId('image-source', { includeHiddenElements: true })
    await fireEvent(native()!, 'error')
    expect(native()).toBeNull()
    await rerender(<ThemeProvider mode="light"><Image testID="img" source="b.jpg" alt="Photo" width={100} height={100} /></ThemeProvider>)
    expect(native()).not.toBeNull()
  })
})

describe('Progress', () => {
  it('reports its value to screen readers, clamped to 0–100', async () => {
    const { rerender } = await renderWithTheme(<Progress label="Upload" value={0.426} />)
    expect(screen.getByRole('progressbar', { name: 'Upload' }).props.accessibilityValue).toEqual({ min: 0, max: 100, now: 43, text: '43%' })
    await rerender(<ThemeProvider mode="light"><Progress label="Upload" value={3} valueText="All 40 tasks" /></ThemeProvider>)
    expect(screen.getByRole('progressbar').props.accessibilityValue).toEqual({ min: 0, max: 100, now: 100, text: 'All 40 tasks' })
  })

  it('colors the fill by state, and runs without a value when indeterminate', async () => {
    const { rerender } = await renderWithTheme(<Progress label="Budget" value={0.9} state="bad" />)
    expect(flat(screen.getByTestId('progress-fill'))).toMatchObject({ backgroundColor: lightColors.bad })
    await rerender(<ThemeProvider mode="light"><Progress label="Syncing" indeterminate /></ThemeProvider>)
    expect(screen.getByTestId('progress-run')).toBeTruthy()
    expect(screen.getByRole('progressbar', { name: 'Syncing' }).props.accessibilityState).toEqual({ busy: true })
  })

  it('ProgressNote says the state in words', async () => {
    await renderWithTheme(<ProgressNote state="warn" detail="34 of 40">Behind plan</ProgressNote>)
    expect(screen.getByText('Behind plan')).toBeTruthy()
    expect(screen.getByText('34 of 40')).toBeTruthy()
  })
})

describe('Notice', () => {
  it('shows the title, the line and the action, and is an alert only when asked', async () => {
    const { rerender } = await renderWithTheme(<Notice testID="n" tone="warn" title="Bank feed paused" action={<NativeText>Reconnect</NativeText>}>Reconnect to keep entries in sync.</Notice>)
    expect(screen.getByText('Bank feed paused')).toBeTruthy()
    expect(screen.getByText('Reconnect to keep entries in sync.')).toBeTruthy()
    // Not an accessibility element itself, so the action inside stays reachable: check the role it passes on.
    expect(screen.getByTestId('n').props.role).toBe('note')
    await rerender(<ThemeProvider mode="light"><Notice testID="n" tone="bad" alert title="Couldn't save" /></ThemeProvider>)
    expect(screen.getByTestId('n').props).toMatchObject({ role: 'alert', accessibilityRole: 'alert', accessibilityLiveRegion: 'assertive' })
  })

  it('fades out on dismiss, then calls onDismiss', async () => {
    jest.useFakeTimers()
    try {
      const onDismiss = jest.fn()
      await renderWithTheme(<Notice title="Saved" onDismiss={onDismiss} dismissLabel="Close notice" />)
      await fireEvent.press(screen.getByRole('button', { name: 'Close notice' }))
      expect(onDismiss).not.toHaveBeenCalled()
      await act(() => jest.advanceTimersByTime(300))
      expect(onDismiss).toHaveBeenCalledTimes(1)
    } finally {
      jest.useRealTimers()
    }
  })

  it('uses the given icon in place of the tone mark', async () => {
    await renderWithTheme(<Notice tone="info" icon={Glyph} title="Tip" />)
    expect(screen.getByTestId('glyph')).toHaveTextContent(`16 ${lightColors.accentInk}`)
  })
})

describe('confirmDialog', () => {
  const ask = { title: 'Delete invoice?', message: 'INV-104 will be removed.', confirmLabel: 'Delete' }

  it('resolves true on confirm and false on cancel, one question at a time', async () => {
    await renderWithTheme(<View><ConfirmHost /></View>)
    let first: Promise<boolean> | undefined
    let second: Promise<boolean> | undefined
    await act(async () => {
      first = confirmDialog(ask)
      second = confirmDialog({ ...ask, title: 'Stop sync?', confirmLabel: 'Stop', tone: 'default' })
    })
    expect(screen.getByText('Delete invoice?')).toBeTruthy()
    expect(screen.queryByText('Stop sync?')).toBeNull()
    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }))
    await expect(first).resolves.toBe(true)
    expect(screen.getByText('Stop sync?')).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }))
    await expect(second).resolves.toBe(false)
  })

  it('cancels from the close button, and confirmThen runs only on yes', async () => {
    const action = jest.fn()
    await renderWithTheme(<ConfirmHost />)
    await act(async () => confirmThen(ask, action))
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }))
    expect(action).not.toHaveBeenCalled()
    await act(async () => confirmThen({ ...ask, cancelLabel: 'Keep' }, action))
    expect(screen.getByRole('button', { name: 'Keep' })).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }))
    expect(action).toHaveBeenCalledTimes(1)
  })

  it('answers no when no host is mounted, or when the host goes away', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
    await expect(confirmDialog(ask)).resolves.toBe(false)
    warn.mockRestore()
    const { unmount } = await renderWithTheme(<ConfirmHost />)
    let pending: Promise<boolean> | undefined
    await act(async () => { pending = confirmDialog(ask) })
    await unmount()
    await expect(pending).resolves.toBe(false)
  })
})
