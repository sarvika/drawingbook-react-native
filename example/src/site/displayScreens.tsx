import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { Bell, CalendarCheck, CloudUpload, FileText, Package, Receipt, ShieldCheck, Sparkles, Trash2 } from 'lucide-react-native'
import {
  Avatar, AvatarStack, Button, Surface, ConfirmHost, Icon, IconMark, Image, ListGroup, ListItem, Notice, Progress, ProgressNote, Stack, Text,
  confirmThen, opacity, toast, useTheme,
} from '@sarvika/drawingbook-react-native'
import { useDevice } from './device'

/*
 * The app screens of the display and dialog pages added in phase 5. The pictures are small abstract images made for
 * these demos and bundled with the site, so nothing is fetched from elsewhere.
 */

const LAKE = require('../../assets/demo/lake.jpg')
const DUNES = require('../../assets/demo/dunes.jpg')
const FOREST = require('../../assets/demo/forest.jpg')
const PHOTOS = [require('../../assets/demo/person-1.jpg'), require('../../assets/demo/person-2.jpg'), require('../../assets/demo/person-3.jpg')]
/** A reserved name that never resolves, for the failed-image demo. */
const MISSING = 'https://images.invalid/missing.jpg'

const TEAM = [
  { name: 'Ana López', role: 'Design lead', src: PHOTOS[0], status: 'online' as const },
  { name: 'Dev Marsh', role: 'Engineer', src: PHOTOS[1], status: 'away' as const },
  { name: 'Kim Park', role: 'Engineer', src: null, status: 'online' as const },
  { name: 'Ravi Shah', role: 'Finance', src: MISSING, status: 'offline' as const },
]

/* Avatar ----------------------------------------------------------------------------------------------------------- */

export function AvatarScreen() {
  const people = [...TEAM, { name: 'Sun Li' }, { name: 'Nina Berg' }, { name: 'José Ruiz' }].map((p) => ({ key: p.name, name: p.name, src: 'src' in p ? p.src : null }))
  return (
    <Stack gap={5} style={{ paddingTop: 8 }}>
      <ListGroup header="Team">
        {TEAM.map((p) => (
          <ListItem key={p.name} title={p.name} subtitle={p.role} leading={<Avatar name={p.name} src={p.src} status={p.status} size={40} />} chevron onPress={() => {}} />
        ))}
      </ListGroup>
      <Stack gap={2}>
        <Text size="sm" weight="medium" tone="ink-2">On this invoice</Text>
        <AvatarStack people={people} max={4} size={32} />
      </Stack>
      <Stack gap={2}>
        <Text size="sm" weight="medium" tone="ink-2">Sizes</Text>
        <Stack direction="row" gap={3} align="flex-end">
          {[20, 24, 28, 32, 40, 64].map((s) => <Avatar key={s} name="Léa Moreau" size={s} alone />)}
        </Stack>
      </Stack>
    </Stack>
  )
}

/* Image ------------------------------------------------------------------------------------------------------------ */

export function ImageScreen() {
  return (
    <Stack gap={4} style={{ paddingTop: 8 }}>
      <Stack gap={2}>
        <Image source={LAKE} alt="Hills over a lake at dusk" aspectRatio={16 / 9} radius="item" />
        <Text weight="semibold">Offsite, March</Text>
        <Text size="sm" tone="muted">Three days by the lake to plan the year.</Text>
      </Stack>
      <Stack direction="row" gap={2}>
        <View style={{ flex: 1 }}><Image source={DUNES} alt="Dunes" aspectRatio={1} /></View>
        <View style={{ flex: 1 }}><Image source={FOREST} alt="Forest" aspectRatio={1} /></View>
        <View style={{ flex: 1 }}><Image source={MISSING} alt="Receipt photo" aspectRatio={1} /></View>
      </Stack>
      <Text size="xs" tone="subtle">The third did not load: the box keeps its shape and says so.</Text>
    </Stack>
  )
}

/* Icon ------------------------------------------------------------------------------------------------------------- */

export function IconScreen() {
  return (
    <Stack gap={5} style={{ paddingTop: 8 }}>
      <Stack gap={2}>
        <Text size="sm" weight="medium" tone="ink-2">Sizes: 2xs, xs, sm, md, lg</Text>
        <Stack direction="row" gap={4} align="center">
          {(['2xs', 'xs', 'sm', 'md', 'lg'] as const).map((s) => <Icon key={s} icon={Package} size={s} tone="ink-2" />)}
        </Stack>
      </Stack>
      <Stack gap={2}>
        <Text size="sm" weight="medium" tone="ink-2">Tones</Text>
        <Stack direction="row" gap={4} align="center">
          {(['icon', 'muted', 'accent', 'ok', 'warn', 'bad'] as const).map((t) => <Icon key={t} icon={Bell} size="lg" tone={t} />)}
        </Stack>
      </Stack>
      <Stack gap={2}>
        <Text size="sm" weight="medium" tone="ink-2">IconMark</Text>
        <Stack direction="row" wrap gap={3} align="center">
          <IconMark icon={Receipt} tone="accent" size={40} />
          <IconMark icon={CalendarCheck} tone="ok" size={40} />
          <IconMark icon={Bell} tone="warn" size={40} />
          <IconMark icon={Trash2} tone="bad" size={40} />
          <IconMark icon={FileText} tone="gray" size={40} shape="square" />
          <IconMark icon={Sparkles} tone="accent" size={40} variant="solid" />
        </Stack>
      </Stack>
      <ListGroup header="In a list">
        <ListItem title="Invoice paid" subtitle="INV-104 · ₹42,000" leading={<IconMark icon={Receipt} tone="ok" size={32} />} />
        <ListItem title="Backup finished" subtitle="2 minutes ago" leading={<IconMark icon={ShieldCheck} tone="accent" size={32} />} />
      </ListGroup>
    </Stack>
  )
}

/* Progress --------------------------------------------------------------------------------------------------------- */

export function ProgressScreen() {
  const [sent, setSent] = useState(0.2)
  const [syncing, setSyncing] = useState(true)
  useEffect(() => {
    if (sent >= 1) return
    const t = setTimeout(() => setSent((v) => Math.min(1, +(v + 0.08).toFixed(2))), 450)
    return () => clearTimeout(t)
  }, [sent])
  return (
    <Stack gap={6} style={{ paddingTop: 8 }}>
      <Stack gap={2}>
        <Stack direction="row" align="center" gap={2}>
          <Icon icon={CloudUpload} tone="muted" />
          <Text size="sm" weight="medium" style={{ flex: 1 }}>receipts-march.zip</Text>
          <Text size="sm" tone="subtle" tabular>{Math.round(sent * 100)}%</Text>
        </Stack>
        <Progress label="Uploading receipts-march.zip" value={sent} state={sent >= 1 ? 'ok' : undefined} />
        <ProgressNote state={sent >= 1 ? 'ok' : undefined} detail={`${(sent * 24).toFixed(1)} of 24 MB`}>{sent >= 1 ? 'Uploaded' : 'Uploading'}</ProgressNote>
        {sent >= 1 && <Button size="sm" onPress={() => setSent(0)}>Upload again</Button>}
      </Stack>
      <Stack gap={2}>
        <Text size="sm" weight="medium">Q1 budget</Text>
        <Progress label="Q1 budget used" value={0.82} marker={0.66} state="warn" valueText="82% used, 66% of the quarter gone" />
        <ProgressNote state="warn" detail="₹8.2L of ₹10L">Ahead of plan</ProgressNote>
      </Stack>
      <Stack gap={2}>
        <Text size="sm" weight="medium">Sizes</Text>
        <Progress label="Small" value={0.4} size="sm" />
        <Progress label="Medium" value={0.6} />
        <Progress label="Large" value={0.8} size="lg" />
      </Stack>
      <Stack gap={2}>
        <Text size="sm" weight="medium">No known end</Text>
        {syncing ? <Progress label="Syncing bank feed" indeterminate /> : <Progress label="Bank feed synced" value={1} state="ok" />}
        <Button size="sm" variant="ghost" onPress={() => setSyncing((s) => !s)}>{syncing ? 'Finish sync' : 'Sync again'}</Button>
      </Stack>
    </Stack>
  )
}

/* Notice ----------------------------------------------------------------------------------------------------------- */

export function NoticeScreen() {
  const [shown, setShown] = useState(true)
  return (
    <Stack gap={3} style={{ paddingTop: 8 }}>
      {shown ? (
        <Notice tone="info" title="New: recurring invoices" onDismiss={() => setShown(false)} appear>
          Send the same invoice every month.
        </Notice>
      ) : (
        <Button size="sm" variant="ghost" onPress={() => setShown(true)}>Show the dismissed notice</Button>
      )}
      <Notice tone="warn" variant="outline" title="Bank feed paused" action={<Button size="sm">Reconnect</Button>}>Entries after 12 March are not in sync.</Notice>
      <Notice tone="ok" variant="soft" title="All caught up">Every invoice this month is paid.</Notice>
      <Notice tone="bad" variant="solid" alert title="Payment failed">The card ending 4242 was declined.</Notice>
      <Notice tone="bad" compact>Enter an amount above zero.</Notice>
    </Stack>
  )
}

/* Confirm dialog --------------------------------------------------------------------------------------------------- */

const INVOICES = [
  { id: 'INV-104', who: 'Northwind', amount: '₹42,000' },
  { id: 'INV-105', who: 'Globex', amount: '₹18,500' },
  { id: 'INV-106', who: 'Initech', amount: '₹9,200' },
]

export function ConfirmScreen() {
  const { presentation, toast: to } = useDevice()
  const [items, setItems] = useState(INVOICES)
  const [syncing, setSyncing] = useState(true)
  return (
    <Stack gap={5} style={{ paddingTop: 8 }}>
      <ListGroup header="Drafts">
        {items.map((inv) => (
          <ListItem
            key={inv.id}
            title={inv.id}
            subtitle={inv.who}
            value={inv.amount}
            trailing={
              <Button size="sm" variant="ghost" accessibilityLabel={`Delete ${inv.id}`} icon={<Trash2 size={16} />}
                onPress={() => confirmThen(
                  { title: `Delete ${inv.id}?`, message: `The draft to ${inv.who} for ${inv.amount} will be removed. This cannot be undone.`, confirmLabel: 'Delete' },
                  () => { setItems((all) => all.filter((x) => x.id !== inv.id)); toast(`${inv.id} deleted`, to) },
                )}
              />
            }
          />
        ))}
      </ListGroup>
      {items.length < INVOICES.length && <Button size="sm" variant="ghost" onPress={() => setItems(INVOICES)}>Bring the drafts back</Button>}
      <Button
        onPress={() => confirmThen(
          syncing
            ? { title: 'Stop syncing?', message: 'New bank entries will not come in until you turn sync on again.', confirmLabel: 'Stop sync', tone: 'default' }
            : { title: 'Turn sync on?', message: 'Entries from the last 30 days will come in.', confirmLabel: 'Turn on', tone: 'default' },
          () => setSyncing((s) => !s),
        )}
      >
        {syncing ? 'Stop bank sync' : 'Turn bank sync on'}
      </Button>
      {/* One host per app, near the root. The phone preview mounts its own so the dialog opens inside it. */}
      <ConfirmHost presentation={presentation} />
    </Stack>
  )
}

/* Opacity steps, on the Shape and elevation page ------------------------------------------------------------------ */

export function OpacitySwatches() {
  const { colors } = useTheme()
  return (
    <Stack direction="row" wrap gap={4}>
      {(Object.entries(opacity) as [string, number][]).map(([name, a]) => (
        <Stack key={name} gap={1.5} align="center">
          <Surface elevation="card" radius="control" style={{ width: 72, height: 48, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 40, height: 24, borderRadius: 6, backgroundColor: colors.accent, opacity: a }} />
          </Surface>
          <Text size="xs" tone="muted" mono>{name} {a}</Text>
        </Stack>
      ))}
    </Stack>
  )
}
