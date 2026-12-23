import { useCallback, useEffect, useRef, useState } from 'react'
import { Pressable, View } from 'react-native'
import { MessageCirclePlus, Paperclip } from 'lucide-react-native'
import {
  Composer, IconButton, KeyboardAware, MessageBubble, MessageList, Stack, Text, useTheme, type ChatMessage,
} from '@sarvika/drawingbook-react-native'
import { Initials } from './layoutScreens'

/*
 * The app screens of the Chat pages: a conversation that answers back, the states of a bubble, and the composer.
 */

const MINUTE = 60 * 1000
const ago = (minutes: number) => Date.now() - minutes * MINUTE
let next = 0
const id = () => `m${++next}`

const REPLIES = ['Sounds good 👍', 'Let me check and get back to you.', 'Can we do 3 instead?', 'Perfect, see you then.', 'Sharing the doc now.']

const OLDER: ChatMessage[][] = [
  [
    { id: 'o1', author: 'ana', text: 'Did the invoices go out last week?', createdAt: ago(3 * 24 * 60 + 40) },
    { id: 'o2', author: 'me', text: 'Yes, all twelve on Friday.', createdAt: ago(3 * 24 * 60 + 35), status: 'read' },
  ],
  [
    { id: 'o3', author: 'ana', text: 'Welcome to the team chat!', createdAt: ago(6 * 24 * 60) },
  ],
]

/** The "receive a message" button in the screen's bar reaches the open conversation through this. */
const incoming = new Set<() => void>()
export function ReceiveButton() {
  const { colors } = useTheme()
  return <IconButton label="Receive a message" size="sm" variant="ghost" icon={<MessageCirclePlus size={16} color={colors.accent} />} onPress={() => incoming.forEach((f) => f())} />
}

export function ConversationScreen({ group = false }: { group?: boolean }) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    { id: id(), author: 'ana', text: 'Morning! Are we still on for the budget review?', createdAt: ago(24 * 60 + 30) },
    { id: id(), author: 'me', text: 'Yes, 2 pm in Room 2.', createdAt: ago(24 * 60 + 28), status: 'read' },
    ...(group ? [{ id: id(), author: 'dev', text: 'I will bring the numbers.', createdAt: ago(24 * 60 + 20) }] : []),
    { id: id(), author: 'ana', text: 'Could you send the draft before?', createdAt: ago(12) },
    { id: id(), author: 'ana', text: 'Even a rough one is fine.', createdAt: ago(11) },
  ])
  const [text, setText] = useState('')
  const [typing, setTyping] = useState<string[]>([])
  const [olderPages, setOlderPages] = useState(0)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const later = (ms: number, f: () => void) => timers.current.push(setTimeout(f, ms))
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const setStatus = (mid: string, status: ChatMessage['status']) => setMessages((all) => all.map((m) => (m.id === mid ? { ...m, status } : m)))
  const receive = useCallback(() => {
    const who = group && Math.random() < 0.5 ? 'dev' : 'ana'
    setMessages((all) => [...all, { id: id(), author: who, text: REPLIES[next % REPLIES.length], createdAt: Date.now() }])
  }, [group])
  useEffect(() => {
    incoming.add(receive)
    return () => void incoming.delete(receive)
  }, [receive])

  const deliver = (mid: string, body: string) => {
    if (/fail/i.test(body)) return later(700, () => setStatus(mid, 'failed'))
    later(500, () => setStatus(mid, 'sent'))
    later(900, () => setStatus(mid, 'delivered'))
    later(1300, () => setTyping(['Ana']))
    later(2600, () => {
      setTyping([])
      setMessages((all) => [...all.map((m) => (m.author === 'me' && m.status !== 'failed' ? { ...m, status: 'read' as const } : m)), { id: id(), author: 'ana', text: REPLIES[next % REPLIES.length], createdAt: Date.now() }])
    })
  }
  const send = (body: string) => {
    const mid = id()
    setMessages((all) => [...all, { id: mid, author: 'me', text: body, createdAt: Date.now(), status: 'sending' }])
    setText('')
    deliver(mid, body)
  }
  const retry = (m: ChatMessage) => {
    setStatus(m.id, 'sending')
    deliver(m.id, 'retried')
  }
  const loadOlder = () => {
    setLoadingOlder(true)
    later(900, () => {
      setMessages((all) => [...(OLDER[olderPages] ?? []), ...all])
      setOlderPages((n) => n + 1)
      setLoadingOlder(false)
    })
  }

  return (
    <KeyboardAware>
      <MessageList
        messages={messages}
        me="me"
        authors={group ? { ana: { name: 'Ana Lopez', avatar: <Initials name="Ana Lopez" hue={10} size={28} /> }, dev: { name: 'Dev Marsh', avatar: <Initials name="Dev Marsh" hue={150} size={28} /> } } : undefined}
        typing={typing}
        onRetry={retry}
        onLoadOlder={loadOlder}
        hasOlder={olderPages < OLDER.length}
        loadingOlder={loadingOlder}
      />
      <Composer
        value={text}
        onChangeText={setText}
        onSend={send}
        leading={<AttachButton />}
      />
    </KeyboardAware>
  )
}

export const GroupConversationScreen = () => <ConversationScreen group />

function AttachButton() {
  const { colors } = useTheme()
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Attach a file" hitSlop={6}
      style={({ pressed }) => ({ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.tonal : 'transparent' })}>
      <Paperclip size={18} color={colors.muted} />
    </Pressable>
  )
}

/* Bubble states ---------------------------------------------------------------------------------------------------- */

export function BubbleStatesScreen() {
  return (
    <Stack gap={2} style={{ paddingTop: 4 }}>
      <MessageBubble text="The first message of a run" author="Ana Lopez" avatar={null} runEnd={false} time="09:41" />
      <MessageBubble text="The last one, with the avatar" avatar={<Initials name="Ana Lopez" hue={10} size={28} />} runStart={false} time="09:41" />
      <View style={{ height: 6 }} />
      <MessageBubble mine text="Sending" time="09:42" status="sending" />
      <MessageBubble mine text="Sent" time="09:42" status="sent" />
      <MessageBubble mine text="Delivered" time="09:42" status="delivered" />
      <MessageBubble mine text="Read" time="09:42" status="read" />
      <MessageBubble mine text="This one did not go through" time="09:43" status="failed" onRetry={() => {}} />
    </Stack>
  )
}

/* Composer --------------------------------------------------------------------------------------------------------- */

export function ComposerScreen() {
  const [text, setText] = useState('')
  const [sent, setSent] = useState<string[]>([])
  const [sending, setSending] = useState(false)
  return (
    <KeyboardAware>
      <View style={{ flex: 1, padding: 16, gap: 8, justifyContent: 'flex-end' }}>
        {sent.length === 0
          ? <Text size="sm" tone="subtle" align="center">Type a few lines: the field grows up to five, then scrolls.</Text>
          : sent.map((s, i) => <MessageBubble key={i} mine text={s} status="sent" />)}
      </View>
      <Composer
        value={text}
        onChangeText={setText}
        sending={sending}
        onSend={(t) => {
          setSending(true)
          setTimeout(() => {
            setSent((all) => [...all.slice(-3), t])
            setText('')
            setSending(false)
          }, 700)
        }}
        leading={<AttachButton />}
      />
    </KeyboardAware>
  )
}
