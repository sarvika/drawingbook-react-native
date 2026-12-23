import { useEffect, useRef, useState, type ComponentType } from 'react'
import { Animated, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { ChevronRight, FileText, Hand, House, Inbox, ListFilter, MessageSquare, MousePointerClick, Plus, Search, SearchX, Settings, SlidersHorizontal, Tag,
  TextCursorInput, Users, X, type LucideProps } from 'lucide-react-native'
import { Badge, Button, Empty, IconButton, Input, Segmented, Stack, Text, Toaster, alpha, radius, toast, useReducedMotion, useTheme } from '@sarvika/drawingbook-react-native'
import { MOTION, USE_NATIVE } from './motion'
import { PHONE_WIDTH, PhoneFrame } from './phone'
import { Eyebrow } from './parts'

type Status = 'paid' | 'open' | 'overdue'
interface Invoice { id: string; client: string; due: string; amount: number; status: Status }

const START: Invoice[] = [
  { id: 'INV-1042', client: 'Northwind Studio', due: '12 Jan', amount: 4800, status: 'paid' },
  { id: 'INV-1043', client: 'Bluebird Health', due: '18 Jan', amount: 12350, status: 'open' },
  { id: 'INV-1044', client: 'Kite and Co.', due: '02 Jan', amount: 2100, status: 'overdue' },
  { id: 'INV-1045', client: 'Orbit Labs', due: '24 Jan', amount: 7640, status: 'open' },
  { id: 'INV-1046', client: 'Maple Freight', due: '28 Dec', amount: 3275, status: 'overdue' },
  { id: 'INV-1047', client: 'Juniper Foods', due: '09 Jan', amount: 9900, status: 'paid' },
]
const STATUS: Record<Status, { label: string; tone: 'green' | 'gray' | 'red' }> = {
  paid: { label: 'Paid', tone: 'green' },
  open: { label: 'Open', tone: 'gray' },
  overdue: { label: 'Overdue', tone: 'red' },
}
/** The library parts on the phone screen, each with what it does there and its docs page. */
const PARTS: { name: string; role: string; page: string; icon: ComponentType<LucideProps> }[] = [
  { name: 'Segmented', role: 'Status filter', page: 'segmented', icon: SlidersHorizontal },
  { name: 'Input', role: 'Search field', page: 'input', icon: TextCursorInput },
  { name: 'Button', role: 'All actions', page: 'button', icon: MousePointerClick },
  { name: 'Badge', role: 'Invoice status', page: 'badge', icon: Tag },
  { name: 'Empty', role: 'No results', page: 'empty', icon: Inbox },
  { name: 'toast', role: 'Confirmations', page: 'toast', icon: MessageSquare },
]
const TRY = [
  { icon: ListFilter, title: 'Filter by status', note: 'Segmented switches between all, paid, open and late invoices.' },
  { icon: Search, title: 'Search a client', note: 'Tap the search icon. Input narrows the list as you type; Empty shows when nothing matches.' },
  { icon: Hand, title: 'Tap an invoice', note: 'A bottom sheet opens. Mark it as paid and the summary updates.' },
]

/** The app's toasts show on the phone's screen, in its own Toaster, not at the top of the site. */
const PHONE_TOAST = { toaster: 'invoices-phone' }
const chunk = <T,>(list: T[], size: number) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size))
const money = (n: number) => `$${n.toLocaleString('en-US')}`
const initials = (name: string) => name.split(' ').filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).slice(0, 2).join('')

/**
 * The invoices demo as a phone app: the words on the left, the phone on the right (the phone alone on narrow pages).
 */
export function InvoicesShowcase({ compact, onGo }: { compact: boolean; onGo: (id: string) => void }) {
  const { colors } = useTheme()
  return (
    <View style={{ flexDirection: compact ? 'column' : 'row', alignItems: compact ? 'center' : 'stretch', gap: compact ? 24 : 32, padding: compact ? 20 : undefined, paddingVertical: compact ? 20 : 32, paddingLeft: compact ? 20 : 48, paddingRight: compact ? 20 : 56,
      borderRadius: 24, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel }}>
      <View style={{ flex: compact ? undefined : 1, minWidth: 0, alignSelf: 'stretch', gap: 28, justifyContent: 'center' }}>
        <Stack gap={3}>
        <Eyebrow tag="Live" live meta="iOS · Android">Interactive demo</Eyebrow>
        <Text size="2xl" weight="semibold">An invoices app, built with Drawing Book</Text>
        <Text tone="muted">
          A phone screen as it would run on iOS or Android: a large title, a summary card, a filter, search, a list, a tab bar and a bottom sheet.
        </Text>
        </Stack>
        {/* What to try, in order. */}
        <View style={{ borderRadius: radius.float, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }}>
          {TRY.map(({ icon: Icon, title, note }, i) => (
            <Stack key={title} direction="row" gap={3} align="center" style={{ paddingHorizontal: 16, paddingVertical: 16, borderTopWidth: i ? 1 : 0, borderTopColor: colors.lineSoft }}>
              <View style={{ width: 32, height: 32, borderRadius: radius.control, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={15} color={colors.accentInk} />
              </View>
              <Stack gap={0.5} style={{ flex: 1 }}>
                <Text size="sm" weight="semibold">{title}</Text>
                <Text size="xs" tone="muted">{note}</Text>
              </Stack>
            </Stack>
          ))}
        </View>
        <Stack gap={2.5}>
          <Stack direction="row" align="baseline" justify="space-between" gap={2}>
            <Text size="sm" weight="semibold">Parts used</Text>
            <Text size="xs" tone="subtle">Open one to see its page</Text>
          </Stack>
          <View style={{ gap: 8 }}>
            {chunk(PARTS, compact ? 2 : 3).map((row) => (
              <View key={row[0].name} style={{ flexDirection: 'row', gap: 8 }}>
                {row.map((part) => <PartLink key={part.name} {...part} onPress={() => onGo(part.page)} />)}
              </View>
            ))}
          </View>
        </Stack>
      </View>
      <View style={{ width: PHONE_WIDTH, alignSelf: 'center' }}>
        <PhoneFrame height={530} label="Invoices app on a phone"><InvoicesApp /></PhoneFrame>
      </View>
    </View>
  )
}

/** One part as a link to its docs page: icon, name in code type, and what it does on the phone. */
function PartLink({ name, role, icon: Icon, onPress }: { name: string; role: string; icon: ComponentType<LucideProps>; onPress: () => void }) {
  const { colors } = useTheme()
  const [hover, setHover] = useState(false)
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${name}: ${role}. Open its page`} onPress={onPress}
      onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)}
      style={({ pressed }) => ({ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 6, paddingRight: 8, height: 44,
        borderRadius: radius.item, borderWidth: 1, borderColor: hover ? colors.accent : colors.line,
        backgroundColor: pressed ? colors.accentSoft : colors.surface, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
      <View style={{ width: 26, height: 26, borderRadius: radius.control, backgroundColor: hover ? colors.accentSoft : colors.panel, alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={13} color={hover ? colors.accentInk : colors.muted} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text size="xs" mono weight="semibold" style={{ color: hover ? colors.accentInk : colors.ink }}>{name}</Text>
        <Text style={{ fontSize: 11, lineHeight: 14 }} tone="subtle" truncate>{role}</Text>
      </View>
      <ChevronRight size={13} color={hover ? colors.accentInk : colors.faint} style={{ marginLeft: 2 }} />
    </Pressable>
  )
}

/** The app on the phone screen. */
function InvoicesApp() {
  const { colors, shadows } = useTheme()
  const [invoices, setInvoices] = useState(START)
  const [filter, setFilter] = useState<'all' | Status>('all')
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [searching, setSearching] = useState(false)

  const sum = (st: Status) => invoices.filter((i) => i.status === st).reduce((t, i) => t + i.amount, 0)
  const paid = sum('paid')
  const open = sum('open')
  const overdue = sum('overdue')
  const all = paid + open + overdue
  const needle = q.trim().toLowerCase()
  const rows = invoices.filter((i) => (filter === 'all' || i.status === filter) && (!needle || `${i.client} ${i.id}`.toLowerCase().includes(needle)))
  const selected = invoices.find((i) => i.id === openId) ?? null

  const markPaid = (id: string) => {
    setInvoices((list) => list.map((i) => (i.id === id ? { ...i, status: 'paid' } : i)))
    setOpenId(null)
    toast.success('Marked as paid', PHONE_TOAST)
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 6, paddingBottom: TAB_BAR_HEIGHT + 16, gap: 12 }}>
        {/* Large title */}
        <Stack direction="row" align="flex-end" justify="space-between">
          <Stack gap={0}>
            <Text size="xs" tone="subtle">This month</Text>
            <Text size="2xl" weight="semibold">Invoices</Text>
          </Stack>
          <Stack direction="row" gap={2}>
            <IconButton label={searching ? 'Close search' : 'Search invoices'} variant="secondary" size="sm"
              icon={searching ? <X size={16} color={colors.ink} /> : <Search size={16} color={colors.ink} />}
              style={{ borderRadius: 16 }} onPress={() => { if (searching) setQ(''); setSearching(!searching) }} />
            <IconButton label="New invoice" variant="primary" size="sm" icon={<Plus size={16} color={colors.onPrimary} />}
              style={{ borderRadius: 16 }} onPress={() => toast.success('Invoice created', PHONE_TOAST)} />
          </Stack>
        </Stack>

        {/* Summary */}
        <View style={{ padding: 14, gap: 10, borderRadius: radius.float, backgroundColor: colors.surface, boxShadow: shadows.card }}>
          <Stack gap={0.5}>
            <Text size="xs" tone="muted">Outstanding</Text>
            <Text size="2xl" weight="semibold" tabular>{money(open + overdue)}</Text>
          </Stack>
          <View style={{ flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden', gap: 2, backgroundColor: colors.lineSoft }}>
            {all > 0 && <View style={{ flex: paid, backgroundColor: colors.ok }} />}
            {open > 0 && <View style={{ flex: open, backgroundColor: colors.accent }} />}
            {overdue > 0 && <View style={{ flex: overdue, backgroundColor: colors.bad }} />}
          </View>
          <Stack direction="row" justify="space-between">
            {[{ l: 'Paid', v: paid, c: colors.ok }, { l: 'Open', v: open, c: colors.accent }, { l: 'Overdue', v: overdue, c: colors.bad }].map((x) => (
              <Stack key={x.l} gap={0.5}>
                <Stack direction="row" align="center" gap={1}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: x.c }} />
                  <Text size="xs" tone="muted" style={{ fontSize: 11 }}>{x.l}</Text>
                </Stack>
                <Text size="xs" weight="semibold" tabular>{money(x.v)}</Text>
              </Stack>
            ))}
          </Stack>
        </View>

        <Segmented size="sm" variant="glass" label="Show invoices" value={filter} onChange={setFilter}
          options={[{ value: 'all', label: 'All' }, { value: 'paid', label: 'Paid' }, { value: 'open', label: 'Open' }, { value: 'overdue', label: 'Late' }]} />
        {searching && (
          <Input value={q} onChangeText={setQ} placeholder="Search a client" accessibilityLabel="Search invoices" autoFocus
            start={<Search size={14} color={colors.subtle} />} />
        )}

        <Stack direction="row" justify="space-between" align="center" style={{ paddingHorizontal: 4, marginBottom: -4 }}>
          <Text size="xs" weight="semibold" tone="muted">{filter === 'all' ? 'All invoices' : `${STATUS[filter].label} invoices`}</Text>
          <Text size="xs" tone="subtle" tabular>{rows.length}</Text>
        </Stack>

        {/* The list, as one inset group */}
        <View style={{ borderRadius: radius.float, backgroundColor: colors.surface, boxShadow: shadows.card, overflow: 'hidden' }}>
          {rows.length === 0 ? (
            <Empty compact tone="gray" icon={<SearchX size={16} color={colors.muted} />} title="No invoices match"
              action={<Button size="sm" onPress={() => { setQ(''); setFilter('all') }}>Clear</Button>} />
          ) : rows.map((inv, i) => (
            <Pressable key={inv.id} accessibilityRole="button" accessibilityLabel={`${inv.client}, ${money(inv.amount)}, ${STATUS[inv.status].label}`}
              onPress={() => setOpenId(inv.id)}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, minHeight: 54,
                backgroundColor: pressed ? colors.hover : 'transparent' })}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Text size="xs" weight="semibold" style={{ color: colors.accentInk, fontSize: 11 }}>{initials(inv.client)}</Text>
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 2, alignSelf: 'stretch', justifyContent: 'center', borderBottomWidth: i < rows.length - 1 ? 1 : 0, borderBottomColor: colors.lineSoft, paddingVertical: 9 }}>
                <Stack direction="row" align="center" gap={2}>
                  <Text size="sm" weight="medium" truncate style={{ flex: 1 }}>{inv.client}</Text>
                  <Text size="sm" weight="semibold" tabular>{money(inv.amount)}</Text>
                </Stack>
                <Stack direction="row" align="center" gap={2}>
                  <Text size="xs" tone="subtle" style={{ flex: 1, fontSize: 11 }} truncate>{`Due ${inv.due}`}</Text>
                  <Text size="xs" weight="medium" style={{ fontSize: 11, color: inv.status === 'paid' ? colors.ok : inv.status === 'overdue' ? colors.bad : colors.muted }}>
                    {STATUS[inv.status].label}
                  </Text>
                </Stack>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <TabBar />
      <Sheet invoice={selected} onClose={() => setOpenId(null)} onPaid={markPaid} />
      <Toaster id="invoices-phone" offset={4} inset={10} />
    </View>
  )
}

/** Room the floating tab bar and home indicator take at the bottom of the screen. */
const TAB_BAR_HEIGHT = 78

/**
 * The app's tab bar as a floating glass capsule over the list, Invoices chosen, with the home indicator under it.
 * The list scrolls under the capsule, seen blurred through it.
 */
function TabBar() {
  const { colors, scheme } = useTheme()
  const dark = scheme === 'dark'
  const tabs = [{ icon: House, label: 'Home' }, { icon: FileText, label: 'Invoices' }, { icon: Users, label: 'Clients' }, { icon: Settings, label: 'Settings' }]
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: TAB_BAR_HEIGHT + 24 }}>
      {/* Solid only below the capsule, so rows pass behind the glass but never under the home indicator. */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 22, backgroundColor: colors.canvas }} />
      <View accessibilityRole="tablist" style={{ position: 'absolute', left: 10, right: 10, bottom: 22, height: 56, flexDirection: 'row', alignItems: 'center', padding: 4,
        // Glass: a thin fill that lets the list show through, a bright rim, a light top edge, a soft inner glow and a lift.
        borderRadius: 28, backgroundColor: dark ? alpha('#FFFFFF', 0.06) : alpha('#FFFFFF', 0.3),
        borderWidth: 1, borderColor: alpha('#FFFFFF', dark ? 0.16 : 0.7),
        boxShadow: [
          `inset 0 1px 1px ${alpha('#FFFFFF', dark ? 0.18 : 0.95)}`,
          `inset 0 -1px 1px ${alpha('#FFFFFF', dark ? 0.04 : 0.35)}`,
          `inset 0 0 14px ${alpha('#FFFFFF', dark ? 0.05 : 0.35)}`,
          `0 10px 28px -10px rgba(16, 16, 24, ${dark ? 0.6 : 0.22})`,
        ].join(', '),
        ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(10px) saturate(1.8)' } as object) : null) }}>
        {tabs.map(({ icon: Icon, label }) => {
          const on = label === 'Invoices'
          return (
            <View key={label} accessibilityRole="tab" accessibilityState={{ selected: on }} style={{ flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', gap: 2,
              borderRadius: 24, backgroundColor: on ? (dark ? alpha('#FFFFFF', 0.12) : alpha('#FFFFFF', 0.6)) : 'transparent',
              boxShadow: on ? `inset 0 1px 0 ${alpha('#FFFFFF', dark ? 0.2 : 1)}, 0 2px 8px -2px rgba(16, 16, 24, ${dark ? 0.4 : 0.12})` : undefined }}>
              <Icon size={17} color={on ? colors.accent : colors.muted} strokeWidth={on ? 2.25 : 1.75} />
              <Text style={{ fontSize: 10, lineHeight: 12, color: on ? colors.accent : colors.muted }} weight={on ? 'semibold' : 'medium'}>{label}</Text>
            </View>
          )
        })}
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 7, alignItems: 'center' }}>
        <View style={{ width: 96, height: 4, borderRadius: 2, backgroundColor: colors.ink }} />
      </View>
    </View>
  )
}

/**
 * A bottom sheet drawn inside the phone screen: the scrim fades, the sheet slides up from the bottom edge.
 * It keeps the last invoice while it closes, so the content does not blank out mid-slide.
 */
function Sheet({ invoice, onClose, onPaid }: { invoice: Invoice | null; onClose: () => void; onPaid: (id: string) => void }) {
  const { colors } = useTheme()
  const reduce = useReducedMotion()
  const v = useRef(new Animated.Value(0)).current
  const [shown, setShown] = useState<Invoice | null>(invoice)
  useEffect(() => {
    if (invoice) setShown(invoice)
    const anim = Animated.timing(v, { toValue: invoice ? 1 : 0, duration: reduce ? 0 : invoice ? 320 : 220, easing: MOTION.easing, useNativeDriver: USE_NATIVE })
    anim.start(({ finished }) => { if (finished && !invoice) setShown(null) })
    return () => anim.stop()
  }, [invoice, reduce])
  if (!shown) return null
  const st = STATUS[shown.status]
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={invoice ? 'auto' : 'none'}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(8, 8, 12, 0.4)', opacity: v }]}>
        <Pressable accessibilityLabel="Close" style={{ flex: 1 }} onPress={onClose} />
      </Animated.View>
      <Animated.View accessibilityViewIsModal style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 30, gap: 14,
        borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: colors.surface,
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [380, 0] }) }] }}>
        <View style={{ alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: colors.line }} />
        <Stack direction="row" align="center" gap={3}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Text size="sm" weight="semibold" style={{ color: colors.accentInk }}>{initials(shown.client)}</Text>
          </View>
          <Stack gap={0.5} style={{ flex: 1 }}>
            <Text weight="semibold">{shown.client}</Text>
            <Text size="xs" mono tone="subtle">{shown.id}</Text>
          </Stack>
          <Badge tone={st.tone} size="sm">{st.label}</Badge>
        </Stack>
        <View style={{ borderRadius: radius.item, backgroundColor: colors.panel, paddingHorizontal: 12 }}>
          {[['Amount', money(shown.amount)], ['Due', shown.due], ['Sent to', `billing@${shown.client.split(' ')[0]!.toLowerCase()}.com`]].map(([k, val], i) => (
            <Stack key={k} direction="row" justify="space-between" align="center" gap={2}
              style={{ height: 38, borderTopWidth: i ? 1 : 0, borderTopColor: colors.lineSoft }}>
              <Text size="xs" tone="muted">{k}</Text>
              <Text size="xs" weight="medium" tabular truncate style={{ flexShrink: 1 }}>{val}</Text>
            </Stack>
          ))}
        </View>
        {shown.status === 'paid' ? (
          <Button block onPress={() => { onClose(); toast('Receipt downloaded', PHONE_TOAST) }}>Download receipt</Button>
        ) : (
          <Stack gap={2}>
            <Button variant="primary" block onPress={() => onPaid(shown.id)}>Mark as paid</Button>
            <Button block onPress={() => { onClose(); toast('Reminder sent', PHONE_TOAST) }}>Send a reminder</Button>
          </Stack>
        )}
      </Animated.View>
    </View>
  )
}
