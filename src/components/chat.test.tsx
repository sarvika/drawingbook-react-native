import { useState } from 'react'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { FlatList, Text as NativeText, View } from 'react-native'
import { renderWithTheme } from '../test/render'
import { ThemeProvider } from '../theme/ThemeProvider'
import { KeyboardAware } from '../keyboard'
import { Composer, MessageBubble, MessageList, chatRows, formatMessageDay, type ChatMessage } from './Chat'

jest.mock('react-native-keyboard-controller', () => {
  const { View: MockView } = jest.requireActual('react-native')
  return { KeyboardAvoidingView: (p: object) => <MockView {...p} testID="kc-avoiding" /> }
}, { virtual: true })

const at = (day: number, h: number, m: number) => new Date(2026, 11, day, h, m).getTime()
const msg = (id: string, author: string, time: number, text = id, extra: Partial<ChatMessage> = {}): ChatMessage => ({ id, author, createdAt: time, text, ...extra })

afterEach(() => jest.restoreAllMocks())

/** A scroll event 600 points up from the newest message, with the sizes FlatList reads. */
const scrolledUp = {
  nativeEvent: { contentOffset: { x: 0, y: 600 }, contentSize: { width: 300, height: 2000 }, layoutMeasurement: { width: 300, height: 500 }, zoomScale: 1 },
  timeStamp: 1,
}

describe('chatRows', () => {
  const messages = [
    msg('a', 'ana', at(20, 9, 0)),
    msg('b', 'ana', at(20, 9, 2)),
    msg('c', 'me', at(20, 9, 3)),
    msg('d', 'me', at(20, 9, 30)), // 27 minutes later: a new run
    msg('e', 'ana', at(21, 8, 0)), // the next day
  ]
  const rows = chatRows(messages, 'me', (d) => `day ${d.getDate()}`)

  it('is newest first, with a day row before each day', () => {
    expect(rows.map((r) => (r.kind === 'day' ? r.label : r.key))).toEqual(['e', 'day 21', 'd', 'c', 'b', 'a', 'day 20'])
  })

  it('marks runs of one author and whose messages are mine', () => {
    const get = (id: string) => rows.find((r) => r.key === id) as Extract<(typeof rows)[number], { kind: 'message' }>
    expect([get('a').runStart, get('a').runEnd]).toEqual([true, false])
    expect([get('b').runStart, get('b').runEnd]).toEqual([false, true])
    expect([get('c').runStart, get('c').runEnd, get('c').mine]).toEqual([true, true, true])
    expect(get('d').runStart).toBe(true)
    expect(get('e').runStart).toBe(true)
  })

  it('names today and yesterday', () => {
    const now = new Date(2026, 11, 22, 12)
    expect(formatMessageDay(new Date(2026, 11, 22, 8), now)).toBe('Today')
    expect(formatMessageDay(new Date(2026, 11, 21, 23), now)).toBe('Yesterday')
    expect(formatMessageDay(new Date(2026, 11, 18, 23), now)).not.toMatch(/Today|Yesterday/)
  })
})

describe('MessageBubble', () => {
  it('reads as who, what, when and the status', async () => {
    await renderWithTheme(<MessageBubble mine text="On my way" time="09:03" status="read" />)
    expect(screen.getByLabelText('You, On my way, 09:03, Read')).toBeTruthy()
  })

  it('a failed message offers Retry', async () => {
    const onRetry = jest.fn()
    await renderWithTheme(<MessageBubble mine text="Hello" status="failed" onRetry={onRetry} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Not sent. Retry' }))
    expect(onRetry).toHaveBeenCalled()
  })

  it("shows others' names on the first bubble of a run and the avatar on the last", async () => {
    const r = await renderWithTheme(<MessageBubble text="Hi" author="Ana" avatar={<NativeText>A</NativeText>} runStart runEnd={false} />)
    expect(screen.getByText('Ana')).toBeTruthy()
    expect(screen.queryByText('A')).toBeNull()
    await r.rerender(<MessageBubble text="Hi" author="Ana" avatar={<NativeText>A</NativeText>} runStart={false} runEnd />)
    expect(screen.queryByText('Ana')).toBeNull()
    expect(screen.getByText('A')).toBeTruthy()
  })
})

describe('MessageList', () => {
  const base = [msg('a', 'ana', at(22, 9, 0), 'Morning'), msg('b', 'me', at(22, 9, 1), 'Hi Ana', { status: 'read' })]

  it('shows the messages, the day and who is typing', async () => {
    await renderWithTheme(<MessageList messages={base} me="me" typing={['Ana']} formatDay={() => 'Today'} />)
    expect(screen.getByText('Morning')).toBeTruthy()
    expect(screen.getByText('Hi Ana')).toBeTruthy()
    expect(screen.getByRole('header', { name: 'Today' })).toBeTruthy()
    expect(screen.getByLabelText('Ana is typing')).toBeTruthy()
  })

  it('counts new messages while scrolled up, and goes down from the button', async () => {
    const scroll = jest.spyOn(FlatList.prototype, 'scrollToOffset').mockImplementation(() => {})
    function Chat({ messages }: { messages: ChatMessage[] }) {
      return <MessageList testID="chat" messages={messages} me="me" />
    }
    const r = await renderWithTheme(<Chat messages={base} />)
    await act(() => screen.getByTestId('chat').props.onScroll(scrolledUp))
    await r.rerender(<ThemeProvider mode="light"><Chat messages={[...base, msg('c', 'ana', at(22, 9, 2), 'Lunch?'), msg('d', 'ana', at(22, 9, 2), 'At 1?')]} /></ThemeProvider>)
    const pill = screen.getByRole('button', { name: '2 new messages. Scroll to the newest' })
    expect(scroll).not.toHaveBeenCalled()
    await fireEvent.press(pill)
    expect(scroll).toHaveBeenCalledWith({ offset: 0, animated: true })
    expect(screen.queryByRole('button', { name: /new message/ })).toBeNull()
  })

  it('goes down when you send, even when scrolled up', async () => {
    const scroll = jest.spyOn(FlatList.prototype, 'scrollToOffset').mockImplementation(() => {})
    const r = await renderWithTheme(<MessageList testID="chat" messages={base} me="me" />)
    await act(() => screen.getByTestId('chat').props.onScroll(scrolledUp))
    await r.rerender(<ThemeProvider mode="light"><MessageList testID="chat" messages={[...base, msg('c', 'me', at(22, 9, 5), 'Sent now', { status: 'sending' })]} me="me" /></ThemeProvider>)
    expect(scroll).toHaveBeenCalledWith({ offset: 0, animated: true })
    expect(screen.queryByRole('button', { name: /new message/ })).toBeNull()
  })

  it('asks for earlier messages once per page', async () => {
    const onLoadOlder = jest.fn()
    await renderWithTheme(<MessageList testID="chat" messages={base} me="me" onLoadOlder={onLoadOlder} />)
    await act(() => screen.getByTestId('chat').props.onEndReached({ distanceFromEnd: 0 }))
    await act(() => screen.getByTestId('chat').props.onEndReached({ distanceFromEnd: 0 }))
    expect(onLoadOlder).toHaveBeenCalledTimes(1)
  })

  it('shows the empty state with no messages', async () => {
    await renderWithTheme(<MessageList messages={[]} me="me" empty={<NativeText>Say hello</NativeText>} />)
    expect(screen.getByText('Say hello')).toBeTruthy()
  })
})

describe('Composer', () => {
  function Harness({ onSend, sending }: { onSend: (t: string) => void; sending?: boolean }) {
    const [value, setValue] = useState('')
    return <Composer value={value} onChangeText={setValue} sending={sending} onSend={(t) => { onSend(t); setValue('') }} />
  }

  it('sends the trimmed text and only when there is some', async () => {
    const onSend = jest.fn()
    await renderWithTheme(<Harness onSend={onSend} />)
    const button = screen.getByRole('button', { name: 'Send' })
    expect(button.props.accessibilityState.disabled).toBe(true)
    await fireEvent.changeText(screen.getByLabelText('Message'), '  See you at 1  ')
    await fireEvent.press(screen.getByRole('button', { name: 'Send' }))
    expect(onSend).toHaveBeenCalledWith('See you at 1')
    expect(screen.getByLabelText('Message').props.value).toBe('')
  })

  it('does not send while a send is in progress', async () => {
    const onSend = jest.fn()
    await renderWithTheme(<Harness onSend={onSend} sending />)
    await fireEvent.changeText(screen.getByLabelText('Message'), 'Hello')
    const button = screen.getByRole('button', { name: 'Send' })
    expect(button.props.accessibilityState).toEqual({ disabled: true, busy: true })
  })
})

describe('/keyboard', () => {
  it("wraps Keyboard Controller's KeyboardAvoidingView with padding", async () => {
    await renderWithTheme(<KeyboardAware verticalOffset={56}><View /></KeyboardAware>)
    const view = screen.getByTestId('kc-avoiding')
    expect(view.props.behavior).toBe('padding')
    expect(view.props.keyboardVerticalOffset).toBe(56)
  })
})
