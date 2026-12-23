import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react'
import {
  ActivityIndicator, Animated, FlatList, Platform, Pressable, TextInput, View,
  type NativeScrollEvent, type NativeSyntheticEvent, type StyleProp, type TextInputKeyPressEvent, type ViewStyle,
} from 'react-native'
import { fontStyle } from '../theme/fonts'
import { nativeDriver, useReducedMotion } from '../theme/motion'
import { opacity } from '../theme/opacity'
import { useTheme } from '../theme/ThemeProvider'
import { radius, textScale } from '../theme/tokens.generated'
import { useInsets, useKeyboard } from './Layout'
import { Text } from './Text'

/* ------------------------------------------------------------------------------------------------------------------ */
/* Data                                                                                                                */
/* ------------------------------------------------------------------------------------------------------------------ */

/** `sending` until the server has it; `failed` shows Retry. */
export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed'

export interface ChatMessage {
  id: string
  /** Who wrote it: compared with MessageList's `me`, and looked up in `authors`. */
  author: string
  text?: string
  /** A Date, a timestamp in milliseconds or an ISO string. */
  createdAt: Date | number | string
  /** For your own messages. */
  status?: MessageStatus
}

export interface ChatAuthor {
  name: string
  /** Shown beside the last message of a run, such as an avatar. */
  avatar?: ReactNode
}

const toDate = (d: Date | number | string) => (d instanceof Date ? d : new Date(d))
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

/** 14:05, in the phone's locale. */
export function formatMessageTime(d: Date): string {
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

/** Today, Yesterday, or the date in the phone's locale. */
export function formatMessageDay(d: Date, now: Date = new Date()): string {
  if (sameDay(d, now)) return 'Today'
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (sameDay(d, yesterday)) return 'Yesterday'
  return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) })
}

/** Messages from one author less than this far apart make one run: one name, one avatar, tighter spacing. */
const RUN_GAP = 5 * 60 * 1000

export type ChatRow<T extends ChatMessage> =
  | { kind: 'day'; key: string; label: string }
  | { kind: 'message'; key: string; message: T; mine: boolean; runStart: boolean; runEnd: boolean }

/**
 * The rows of a conversation, newest first (as an inverted list draws them): each message with whether it starts or
 * ends a run of one author, and a day row before the first message of each day.
 */
export function chatRows<T extends ChatMessage>(messages: readonly T[], me: string, formatDay: (d: Date) => string = formatMessageDay): ChatRow<T>[] {
  const rows: ChatRow<T>[] = []
  messages.forEach((m, i) => {
    const at = toDate(m.createdAt)
    const prev = messages[i - 1]
    const next = messages[i + 1]
    const prevAt = prev && toDate(prev.createdAt)
    const nextAt = next && toDate(next.createdAt)
    if (!prevAt || !sameDay(prevAt, at)) rows.push({ kind: 'day', key: `day-${at.toDateString()}`, label: formatDay(at) })
    const joinsPrev = !!prev && !!prevAt && prev.author === m.author && sameDay(prevAt, at) && at.getTime() - prevAt.getTime() < RUN_GAP
    const joinsNext = !!next && !!nextAt && next.author === m.author && sameDay(nextAt, at) && nextAt.getTime() - at.getTime() < RUN_GAP
    rows.push({ kind: 'message', key: m.id, message: m, mine: m.author === me, runStart: !joinsPrev, runEnd: !joinsNext })
  })
  return rows.reverse()
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Bubble                                                                                                              */
/* ------------------------------------------------------------------------------------------------------------------ */

const STATUS_LABEL: Record<MessageStatus, string> = { sending: 'Sending', sent: 'Sent', delivered: 'Delivered', read: 'Read', failed: 'Not sent' }
const STATUS_MARK: Partial<Record<MessageStatus, string>> = { sent: '✓', delivered: '✓✓', read: '✓✓' }

export interface MessageBubbleProps {
  text?: string
  /** In place of the text, or under it: an image, a file, a card. */
  children?: ReactNode
  /** Your own message: on the right, in accent. */
  mine?: boolean
  /** The time under the text, such as 14:05. */
  time?: string
  status?: MessageStatus
  /** With status `failed`: shows Retry under the bubble. */
  onRetry?: () => void
  /** Someone else's name, above the first bubble of their run. */
  author?: string
  /** Someone else's avatar, beside the last bubble of their run. Leave the slot empty with `avatar={null}` on the others. */
  avatar?: ReactNode
  /** The first and last bubble of a run of one author: the corners next to the run's other bubbles are tighter. */
  runStart?: boolean
  runEnd?: boolean
  onLongPress?: () => void
  style?: StyleProp<ViewStyle>
}

const ROUND = 18
const TIGHT = 6
const AVATAR = 28

/** One message: text in a rounded bubble with its time and, for your own, whether it was sent and read. */
export function MessageBubble({
  text, children, mine = false, time, status, onRetry, author, avatar, runStart = true, runEnd = true, onLongPress, style,
}: MessageBubbleProps) {
  const { colors } = useTheme()
  const failed = status === 'failed'
  const ink = mine ? colors.onAccent : colors.ink
  const meta = [time, mine && status && status !== 'failed' ? (STATUS_MARK[status] ?? STATUS_LABEL[status]) : null].filter(Boolean).join('  ')
  const label = [mine ? 'You' : author, text, time, mine && status ? STATUS_LABEL[status] : null].filter(Boolean).join(', ')
  const corners: ViewStyle = mine
    ? { borderTopRightRadius: runStart ? ROUND : TIGHT, borderBottomRightRadius: runEnd ? ROUND : TIGHT }
    : { borderTopLeftRadius: runStart ? ROUND : TIGHT, borderBottomLeftRadius: runEnd ? ROUND : TIGHT }
  const bubble = (
    <Pressable
      accessible
      accessibilityLabel={label}
      onLongPress={onLongPress}
      disabled={!onLongPress}
      style={[
        {
          maxWidth: '100%', borderRadius: ROUND, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 6, gap: 2,
          backgroundColor: mine ? colors.accent : colors.surface,
          borderWidth: mine ? 0 : 1, borderColor: colors.lineSoft,
          opacity: status === 'sending' ? opacity.pending : 1,
        },
        corners,
      ]}
    >
      {text !== undefined && <Text size="sm" style={{ color: ink }} selectable>{text}</Text>}
      {children}
      {meta !== '' && (
        <Text size="xs" tabular align="end" style={{ color: mine ? colors.onAccent : colors.faint, opacity: mine ? opacity.secondary : 1, fontSize: 11, lineHeight: 14 }}>
          {meta}
        </Text>
      )}
    </Pressable>
  )
  return (
    <View style={[{ flexDirection: 'row', justifyContent: mine ? 'flex-end' : 'flex-start', alignItems: 'flex-end', gap: 8 }, style]}>
      {!mine && avatar !== undefined && <View style={{ width: AVATAR }}>{runEnd ? avatar : null}</View>}
      <View style={{ maxWidth: '78%', alignItems: mine ? 'flex-end' : 'flex-start', gap: 4 }}>
        {!mine && author && runStart && <Text size="xs" tone="subtle" weight="medium" style={{ paddingHorizontal: 12 }}>{author}</Text>}
        {bubble}
        {failed && (
          <Pressable accessibilityRole="button" accessibilityLabel="Not sent. Retry" onPress={onRetry} disabled={!onRetry} hitSlop={8}>
            <Text size="xs" tone="bad">Not sent{onRetry ? ' · Retry' : ''}</Text>
          </Pressable>
        )}
      </View>
    </View>
  )
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Message list                                                                                                        */
/* ------------------------------------------------------------------------------------------------------------------ */

/** A small centered label between days. */
function DayLabel({ label }: { label: string }) {
  const { colors } = useTheme()
  return (
    <View style={{ alignItems: 'center', paddingVertical: 8 }}>
      <View style={{ paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: colors.tonal }}>
        <Text size="xs" tone="muted" weight="medium" accessibilityRole="header">{label}</Text>
      </View>
    </View>
  )
}

/** Three dots that pulse in turn, and who is typing. */
export function TypingIndicator({ names }: { names: readonly string[] }) {
  const { colors } = useTheme()
  const reduced = useReducedMotion()
  const t = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (reduced) return
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 1200, useNativeDriver: nativeDriver }))
    loop.start()
    return () => loop.stop()
  }, [reduced, t])
  if (names.length === 0) return null
  const who = names.length === 1 ? `${names[0]} is typing` : names.length === 2 ? `${names[0]} and ${names[1]} are typing` : 'Several people are typing'
  return (
    <View accessibilityLiveRegion="polite" accessibilityLabel={who} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 }}>
      <View style={{ flexDirection: 'row', gap: 4, paddingHorizontal: 12, paddingVertical: 10, borderRadius: ROUND, borderBottomLeftRadius: TIGHT, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.lineSoft }}>
        {[0, 1, 2].map((i) => (
          <Animated.View
            key={i}
            style={{
              width: 6, height: 6, borderRadius: 3, backgroundColor: colors.faint,
              opacity: reduced ? 1 : t.interpolate({ inputRange: [0, (i + 0.5) / 4, (i + 1.5) / 4, 1], outputRange: [0.35, 1, 0.35, 0.35], extrapolate: 'clamp' }),
            }}
          />
        ))}
      </View>
      <Text size="xs" tone="subtle">{who}…</Text>
    </View>
  )
}

export interface MessageListProps<T extends ChatMessage> {
  /** Oldest first, as they happened. */
  messages: readonly T[]
  /** Your author id: those messages are on the right. */
  me: string
  /** Names and avatars by author id. With them, others' names and avatars are shown (for group chats). */
  authors?: Record<string, ChatAuthor>
  /** Draws a message yourself; default MessageBubble. */
  renderMessage?: (message: T, info: { mine: boolean; runStart: boolean; runEnd: boolean }) => ReactNode
  /** Retry for your messages with status `failed`. */
  onRetry?: (message: T) => void
  onLongPress?: (message: T) => void
  /** Names of who is typing now. */
  typing?: readonly string[]
  /** Loads earlier messages when the top is reached. */
  onLoadOlder?: () => void
  /** There are earlier messages. Default true when onLoadOlder is given. */
  hasOlder?: boolean
  loadingOlder?: boolean
  /** Shown when there are no messages. */
  empty?: ReactNode
  formatTime?: (d: Date) => string
  formatDay?: (d: Date) => string
  ref?: Ref<FlatList<ChatRow<T>>>
  style?: StyleProp<ViewStyle>
  contentContainerStyle?: StyleProp<ViewStyle>
  testID?: string
}

/** How far from the newest message still counts as at the bottom, in points. */
const NEAR_BOTTOM = 80

/**
 * A conversation, newest at the bottom. It stays at the newest message as messages arrive, keeps your place when you
 * have scrolled up (and shows how many new messages there are, with a button down), scrolls down when you send, and
 * loads earlier messages at the top.
 */
export function MessageList<T extends ChatMessage>({
  messages, me, authors, renderMessage, onRetry, onLongPress, typing = [], onLoadOlder, hasOlder, loadingOlder, empty,
  formatTime = formatMessageTime, formatDay = formatMessageDay, ref, style, contentContainerStyle, testID,
}: MessageListProps<T>) {
  const { colors } = useTheme()
  const list = useRef<FlatList<ChatRow<T>>>(null)
  const rows = useMemo(() => chatRows(messages, me, formatDay), [messages, me, formatDay])
  const [atBottom, setAtBottom] = useState(true)
  const [unseen, setUnseen] = useState(0)
  const newest = messages[messages.length - 1]
  const lastSeen = useRef(newest?.id)
  const asked = useRef(false)

  const setRef = useCallback(
    (instance: FlatList<ChatRow<T>> | null) => {
      list.current = instance
      if (typeof ref === 'function') ref(instance)
      else if (ref) (ref as { current: FlatList<ChatRow<T>> | null }).current = instance
    },
    [ref],
  )
  const toBottom = useCallback(() => list.current?.scrollToOffset({ offset: 0, animated: true }), [])

  // A new newest message: follow it when it is yours or you are at the bottom; else count it.
  useEffect(() => {
    if (!newest || newest.id === lastSeen.current) return
    const known = lastSeen.current === undefined ? -1 : messages.findIndex((m) => m.id === lastSeen.current)
    lastSeen.current = newest.id
    if (newest.author === me) {
      setUnseen(0)
      toBottom()
    } else if (!atBottom) {
      setUnseen((n) => n + (known >= 0 ? messages.length - 1 - known : 1))
    }
  }, [newest, messages, me, atBottom, toBottom])

  useEffect(() => {
    asked.current = false
  }, [messages.length, loadingOlder])

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const bottom = e.nativeEvent.contentOffset.y <= NEAR_BOTTOM
    if (bottom !== atBottom) setAtBottom(bottom)
    if (bottom && unseen) setUnseen(0)
  }
  const more = hasOlder ?? !!onLoadOlder
  const onEndReached = () => {
    if (!onLoadOlder || !more || loadingOlder || asked.current || messages.length === 0) return
    asked.current = true
    onLoadOlder()
  }

  return (
    <View style={[{ flex: 1 }, style]}>
      <FlatList
        ref={setRef}
        testID={testID}
        inverted={messages.length > 0}
        data={rows}
        keyExtractor={(r) => r.key}
        renderItem={({ item }) => {
          if (item.kind === 'day') return <DayLabel label={item.label} />
          const m = item.message
          const info = { mine: item.mine, runStart: item.runStart, runEnd: item.runEnd }
          const who = authors?.[m.author]
          return (
            <View style={{ paddingTop: item.runStart ? 8 : 2 }}>
              {renderMessage ? renderMessage(m, info) : (
                <MessageBubble
                  {...info}
                  text={m.text}
                  time={formatTime(toDate(m.createdAt))}
                  status={item.mine ? m.status : undefined}
                  author={authors ? who?.name ?? m.author : undefined}
                  avatar={authors ? who?.avatar ?? null : undefined}
                  onRetry={onRetry ? () => onRetry(m) : undefined}
                  onLongPress={onLongPress ? () => onLongPress(m) : undefined}
                />
              )}
            </View>
          )
        }}
        // Inverted: the header is drawn at the bottom, the footer at the top.
        ListHeaderComponent={<TypingIndicator names={typing} />}
        ListFooterComponent={loadingOlder ? <ActivityIndicator accessibilityLabel="Loading earlier messages" color={colors.subtle} style={{ paddingVertical: 12 }} /> : undefined}
        ListEmptyComponent={empty ? <View style={{ flex: 1, justifyContent: 'center' }}>{empty}</View> : undefined}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.3}
        onScroll={onScroll}
        scrollEventThrottle={32}
        maintainVisibleContentPosition={{ minIndexForVisible: 0, autoscrollToTopThreshold: NEAR_BOTTOM }}
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[{ paddingHorizontal: 12, paddingVertical: 8 }, messages.length === 0 && { flexGrow: 1 }, contentContainerStyle]}
      />
      {unseen > 0 && !atBottom && (
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 12, alignItems: 'center' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${unseen} new ${unseen === 1 ? 'message' : 'messages'}. Scroll to the newest`}
            onPress={() => {
              setUnseen(0)
              toBottom()
            }}
            style={({ pressed }) => ({
              flexDirection: 'row', alignItems: 'center', gap: 6, height: 32, paddingHorizontal: 14, borderRadius: radius.pill,
              backgroundColor: pressed ? colors.primaryActive : colors.primary,
            })}
          >
            <Text size="xs" weight="semibold" style={{ color: colors.onPrimary }}>↓ {unseen} new</Text>
          </Pressable>
        </View>
      )}
    </View>
  )
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Composer                                                                                                            */
/* ------------------------------------------------------------------------------------------------------------------ */

/** An arrow pointing up, drawn with views so the library needs no icon set. */
function SendGlyph({ color }: { color: string }) {
  return (
    <View style={{ width: 16, height: 16, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', top: 2, width: 8, height: 8, borderTopWidth: 2, borderLeftWidth: 2, borderColor: color, transform: [{ rotate: '45deg' }] }} />
      <View style={{ position: 'absolute', top: 3, width: 2, height: 12, borderRadius: 1, backgroundColor: color }} />
    </View>
  )
}

export interface ComposerProps {
  value: string
  onChangeText: (text: string) => void
  /** Called with the trimmed text. Clear `value` in it. */
  onSend: (text: string) => void
  /** Default "Message". */
  placeholder?: string
  /** Before the field: an attach or camera button. */
  leading?: ReactNode
  /** A send is in progress: a spinner in the button, sending is off. */
  sending?: boolean
  disabled?: boolean
  maxLength?: number
  /** The field grows with the text up to this many lines, then scrolls. Default 5. */
  maxLines?: number
  /** Keeps clear of the home indicator while the keyboard is down. Default true. */
  bottomInset?: boolean
  /** The send button's label for screen readers. Default "Send". */
  sendLabel?: string
  autoFocus?: boolean
  inputRef?: Ref<ComponentRef<typeof TextInput>>
  testID?: string
}

/**
 * The bar under a conversation: a field that grows with the text and a send button. On the web, Enter sends and
 * Shift+Enter adds a line. Put it under a MessageList inside KeyboardAware (or a Screen).
 */
export function Composer({
  value, onChangeText, onSend, placeholder = 'Message', leading, sending, disabled, maxLength, maxLines = 5, bottomInset = true,
  sendLabel = 'Send', autoFocus, inputRef, testID,
}: ComposerProps) {
  const { colors, fonts } = useTheme()
  const insets = useInsets()
  const keyboard = useKeyboard()
  const [height, setHeight] = useState(0)
  const line = textScale.sm.lineHeight
  const min = line + 16
  const max = line * maxLines + 16
  const can = !disabled && !sending && value.trim().length > 0
  const send = () => {
    if (can) onSend(value.trim())
  }
  const onKeyPress = (e: TextInputKeyPressEvent) => {
    if (Platform.OS !== 'web') return
    const ev = e.nativeEvent as TextInputKeyPressEvent['nativeEvent'] & { shiftKey?: boolean }
    if (ev.key === 'Enter' && !ev.shiftKey) {
      ;(e as unknown as { preventDefault?: () => void }).preventDefault?.()
      send()
    }
  }
  return (
    <View
      testID={testID}
      style={{
        flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 10, paddingTop: 8,
        paddingBottom: 8 + (bottomInset && !keyboard.shown ? insets.bottom : 0),
        borderTopWidth: 1, borderTopColor: colors.lineSoft, backgroundColor: colors.surface,
      }}
    >
      {leading}
      <View style={{ flex: 1, minHeight: min, borderRadius: ROUND + 2, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.canvas, justifyContent: 'center' }}>
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.subtle}
          selectionColor={colors.accent}
          editable={!disabled}
          multiline
          // A web textarea starts two rows tall; start it at one and let it grow.
          {...(Platform.OS === 'web' ? { rows: 1 } : null)}
          maxLength={maxLength}
          autoFocus={autoFocus}
          accessibilityLabel={placeholder}
          onKeyPress={onKeyPress}
          onContentSizeChange={(e) => setHeight(e.nativeEvent.contentSize.height)}
          style={[
            {
              color: colors.ink, ...textScale.sm, ...fontStyle(fonts, 'regular'), paddingHorizontal: 14, paddingTop: 8, paddingBottom: 8,
              minHeight: min - 2, maxHeight: max, height: height ? Math.min(max, Math.max(min - 2, height)) : undefined, textAlignVertical: 'top',
            },
            Platform.OS === 'web' && { outlineStyle: 'solid', outlineWidth: 0 },
          ]}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={sendLabel}
        accessibilityState={{ disabled: !can, busy: !!sending }}
        disabled={!can}
        onPress={send}
        hitSlop={6}
        style={({ pressed }) => ({
          width: min, height: min, borderRadius: min / 2, alignItems: 'center', justifyContent: 'center',
          backgroundColor: can ? (pressed ? colors.accentStrong : colors.accent) : colors.tonal,
        })}
      >
        {sending ? <ActivityIndicator size="small" color={colors.subtle} /> : <SendGlyph color={can ? colors.onAccent : colors.faint} />}
      </Pressable>
    </View>
  )
}
