import { useState, type ReactNode } from 'react'
import { View } from 'react-native'
import { SlidersHorizontal } from 'lucide-react-native'
import {
  Badge, BottomSheet, Button, Card, Checkbox, Empty, Field, Input, ListGroup, ListItem, Modal, Segmented, Select, Skeleton, Stack, Surface, Switch,
  Text, ThemeProvider, toast, useTheme, type Tone,
} from '@sarvika/drawingbook-react-native'
import { DevicePreview, useDevice } from './device'

/*
 * The app screens of the component pages. Each one shows the component where it would sit in a real app, built only
 * from the library and plain views. Dialogs, sheets and toasts go where useDevice() says: inside the phone when one is
 * drawn, over the window on a phone-sized page.
 */

export const CITIES = ['Jaipur', 'Pune', 'Delhi', 'Mumbai', 'Bengaluru', 'Chennai', 'Hyderabad', 'Kolkata', 'Indore', 'Ahmedabad']
  .map((c) => ({ value: c.toLowerCase(), label: c }))

const TONES: Tone[] = ['gray', 'green', 'amber', 'red', 'indigo']
const TONE_LABEL: Record<Tone, string> = { gray: 'Draft', green: 'Paid', amber: 'Due soon', red: 'Overdue', indigo: 'New' }

/** A label and a value on one row of a ListGroup. */
function Detail({ label, value }: { label: string; value: ReactNode }) {
  return (
    <ListItem>
      <Stack direction="row" justify="space-between" align="center" gap={3}>
        <Text size="sm" tone="muted">{label}</Text>
        {typeof value === 'string' ? <Text size="sm" weight="medium">{value}</Text> : value}
      </Stack>
    </ListItem>
  )
}

/** One time entry on a list row: project, date and hours. */
function EntryRow({ project, date, hours, end }: { project: string; date: string; hours: string; end?: ReactNode }) {
  return (
    <ListItem>
      <Stack direction="row" align="center" gap={3}>
        <Stack grow gap={0.5}>
          <Text size="sm" weight="medium" truncate>{project}</Text>
          <Text size="xs" tone="subtle">{date}</Text>
        </Stack>
        {end ?? <Text size="sm" weight="semibold" tabular>{hours}</Text>}
      </Stack>
    </ListItem>
  )
}

const ENTRIES = [
  { project: 'Product Development', date: 'Tue 15 Dec', hours: '4.0 h' },
  { project: 'Client call, Northwind', date: 'Tue 15 Dec', hours: '1.5 h' },
  { project: 'Code review', date: 'Mon 14 Dec', hours: '2.0 h' },
]

function Entries() {
  return <ListGroup header="This week">{ENTRIES.map((e, i) => <EntryRow key={e.project} {...e} />)}</ListGroup>
}

/* Button */

export function ButtonVariantsScreen() {
  return (
    <Stack gap={4}>
      <ListGroup>
        <Detail label="Product Development" value={<Badge tone="amber" variant="soft">Waiting</Badge>} />
        <Detail label="Tue 15 Dec" value="4.0 h" />
      </ListGroup>
      <Stack gap={2}>
        <Button variant="primary" block>Approve</Button>
        <Button variant="accent" block>Request changes</Button>
        <Button variant="secondary" block>Save draft</Button>
        <Button variant="ghost" block>Skip for now</Button>
      </Stack>
      <ListGroup header="Danger zone">
        <ListItem>
          <Stack direction="row" align="center" gap={3}>
            <Text size="sm" style={{ flex: 1 }}>Remove from the report</Text>
            <Button variant="danger" size="sm">Remove</Button>
          </Stack>
        </ListItem>
        <ListItem><Button variant="danger-solid" block>Delete entry</Button></ListItem>
      </ListGroup>
    </Stack>
  )
}

export function ButtonSizesScreen() {
  return (
    <Stack gap={4}>
      <ListGroup>
        <ListItem>
          <Stack direction="row" align="center" gap={3}>
            <Stack grow gap={0.5}><Text size="sm" weight="medium">Product Development</Text><Text size="xs" tone="subtle">Running for 01:24:10</Text></Stack>
            <Button size="sm">Edit</Button>
          </Stack>
        </ListItem>
      </ListGroup>
      <Stack direction="row" gap={2}>
        <View style={{ flex: 1 }}><Button size="md" block>Pause</Button></View>
        <View style={{ flex: 1 }}><Button size="md" block>Add note</Button></View>
      </Stack>
      <Button size="lg" variant="primary" block>Stop timer</Button>
      <Text size="xs" tone="subtle" align="center">Small 32 · medium 40 · large 48 px</Text>
    </Stack>
  )
}

/** Save shows a spinner for a moment, then a toast. */
export function SaveButton({ block }: { block?: boolean }) {
  const device = useDevice()
  const [busy, setBusy] = useState(false)
  return (
    <Button variant="primary" block={block} loading={busy} onPress={() => { setBusy(true); setTimeout(() => { setBusy(false); toast.success('Saved', device.toast) }, 1200) }}>
      Save
    </Button>
  )
}

export function ButtonStatesScreen() {
  return (
    <Stack gap={4}>
      <Field label="Project"><Input value="Product Development" editable={false} accessibilityLabel="Project" /></Field>
      <Field label="Hours"><Input defaultValue="4.0" keyboardType="decimal-pad" accessibilityLabel="Hours" /></Field>
    </Stack>
  )
}

export const ButtonStatesFooter = (
  <Stack gap={2}>
    <SaveButton block />
    <Button block disabled>Submit for review</Button>
  </Stack>
)

export function FullWidthScreen() {
  return <Entries />
}

/* Text input */

export function FormScreen() {
  const device = useDevice()
  const [name, setName] = useState('')
  const [tried, setTried] = useState(false)
  const bad = tried && !name.trim()
  return (
    <Stack gap={4}>
      <Field label="What did you work on?" hint="A few words, e.g. Fixed login bug" error={bad ? 'Add a few words, e.g. "Fixed login bug"' : undefined}>
        <Input value={name} onChangeText={setName} placeholder="What did you work on?" invalid={bad} accessibilityLabel="What did you work on?" />
      </Field>
      <Field label="Notes" optional>
        <Input multiline placeholder="Anything the reviewer should know" accessibilityLabel="Notes" />
      </Field>
      <Button variant="primary" block onPress={() => { setTried(true); if (name.trim()) toast.success('Entry added', { description: name.trim(), ...device.toast }) }}>Add entry</Button>
    </Stack>
  )
}

/* Select */

export function SelectScreen() {
  const { presentation } = useDevice()
  const [city, setCity] = useState<string | null>(null)
  return (
    <Stack gap={4}>
      <Field label="Name"><Input defaultValue="Asha Verma" accessibilityLabel="Name" /></Field>
      <Field label="City" optional>
        <Select label="City" placeholder="Choose a city" options={CITIES} value={city} onChange={setCity} presentation={presentation} />
      </Field>
    </Stack>
  )
}

/* Checkbox and Switch */

export function CheckboxScreen() {
  const [a, setA] = useState(false)
  const [b, setB] = useState(true)
  return (
    <ListGroup header="Options" footer="Locked entries are part of an approved timesheet.">
      <ListItem><Checkbox label="Urgent" description="Shows first in the review queue" checked={a} onChange={setA} /></ListItem>
      <ListItem><Checkbox label="Billable" checked={b} onChange={setB} /></ListItem>
      <ListItem><Checkbox label="Locked" checked disabled onChange={() => {}} /></ListItem>
    </ListGroup>
  )
}

export function SwitchScreen() {
  const [on, setOn] = useState(true)
  const [weekly, setWeekly] = useState(false)
  const [approved, setApproved] = useState(true)
  return (
    <Stack gap={5}>
      <ListGroup header="Reminders">
        <ListItem><Switch label="Daily reminder" description="At 6 pm on working days" checked={on} onChange={setOn} /></ListItem>
        <ListItem><Switch label="Weekly summary" checked={weekly} onChange={setWeekly} /></ListItem>
      </ListGroup>
      <ListGroup header="Approvals" footer="Changes apply right away.">
        <ListItem><Switch label="When my entry is approved" checked={approved} onChange={setApproved} /></ListItem>
      </ListGroup>
    </Stack>
  )
}

/* Segmented */

const BY = {
  day: [{ project: 'Product Development', date: '9:00 – 13:00', hours: '4.0 h' }, { project: 'Client call, Northwind', date: '14:00 – 15:30', hours: '1.5 h' }],
  week: [{ project: 'Monday', date: '3 entries', hours: '7.5 h' }, { project: 'Tuesday', date: '2 entries', hours: '5.5 h' }, { project: 'Wednesday', date: '4 entries', hours: '8.0 h' }],
  month: [{ project: 'Week 50', date: '7 – 13 Dec', hours: '38.5 h' }, { project: 'Week 51', date: '14 – 20 Dec', hours: '21.0 h' }],
}

export function SegmentedScreen() {
  const [group, setGroup] = useState<keyof typeof BY>('week')
  const [split, setSplit] = useState('top')
  return (
    <Stack gap={4}>
      <Segmented label="Group by" value={group} onChange={setGroup}
        options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} />
      <ListGroup>{BY[group].map((e, i) => <EntryRow key={e.project} {...e} />)}</ListGroup>
      <Stack gap={2}>
        <Text size="xs" weight="medium" tone="subtle" style={{ paddingHorizontal: 4 }}>Split</Text>
        <Segmented size="sm" label="Split" value={split} onChange={setSplit}
          options={[{ value: 'top', label: 'Top level' }, { value: 'heads', label: 'Cost heads' }, { value: 'tickets', label: 'Tickets', disabled: true }]} />
      </Stack>
    </Stack>
  )
}

/* Badge */

const INVOICES: { client: string; amount: string; tone: Tone }[] = [
  { client: 'Northwind Studio', amount: '$4,800', tone: 'green' },
  { client: 'Bluebird Health', amount: '$12,350', tone: 'amber' },
  { client: 'Kite and Co.', amount: '$2,100', tone: 'red' },
  { client: 'Orbit Labs', amount: '$7,640', tone: 'indigo' },
  { client: 'Maple Freight', amount: '$3,275', tone: 'gray' },
]

export function BadgeScreen() {
  return (
    <Stack gap={5}>
      <ListGroup header="December">
        {INVOICES.map((inv, i) => (
          <ListItem key={inv.client}>
            <Stack direction="row" align="center" gap={3}>
              <Stack grow gap={0.5}><Text size="sm" weight="medium" truncate>{inv.client}</Text><Text size="xs" tone="subtle" tabular>{inv.amount}</Text></Stack>
              <Badge tone={inv.tone} variant="soft">{TONE_LABEL[inv.tone]}</Badge>
            </Stack>
          </ListItem>
        ))}
      </ListGroup>
      {(['outline', 'soft', 'solid'] as const).map((v) => (
        <Stack key={v} gap={2}>
          <Text size="xs" weight="medium" tone="subtle" mono style={{ paddingHorizontal: 4 }}>{v}</Text>
          <Stack direction="row" gap={1.5} wrap>{TONES.map((t) => <Badge key={t} tone={t} variant={v}>{TONE_LABEL[t]}</Badge>)}</Stack>
        </Stack>
      ))}
    </Stack>
  )
}

/* Toast */

export function ToastScreen() {
  const { toast: to } = useDevice()
  const rows: { label: string; note: string; button: string; run: () => void }[] = [
    { label: 'Copy link', note: 'Default', button: 'Copy', run: () => toast('Link copied', to) },
    { label: 'Send invoice', note: 'Success, with a line', button: 'Send', run: () => toast.success('Invoice sent', { description: 'To accounts@northwind.com', ...to }) },
    { label: 'Sync now', note: 'Error, stays longer', button: 'Sync', run: () => toast.error("Couldn't sync", { description: 'Check your connection and try again.', ...to }) },
    { label: 'Delete entry', note: 'With an Undo action', button: 'Delete', run: () => toast('Entry deleted', { action: { label: 'Undo', onPress: () => toast('Restored', to) }, ...to }) },
  ]
  return (
    <ListGroup>
      {rows.map((r, i) => (
        <ListItem key={r.label}>
          <Stack direction="row" align="center" gap={3}>
            <Stack grow gap={0.5}><Text size="sm" weight="medium">{r.label}</Text><Text size="xs" tone="subtle">{r.note}</Text></Stack>
            <Button size="sm" onPress={r.run}>{r.button}</Button>
          </Stack>
        </ListItem>
      ))}
    </ListGroup>
  )
}

/* Loading and Empty */

export function LoadingScreen() {
  return (
    <Stack gap={4}>
      <Skeleton shape="block" />
      <ListGroup header="Recent">
        {[0, 1, 2, 3].map((i) => (
          <ListItem key={i}>
            <Stack direction="row" gap={3} align="center">
              <Skeleton shape="circle" height={36} />
              <Stack grow gap={2}><Skeleton width="60%" /><Skeleton width="90%" /></Stack>
            </Stack>
          </ListItem>
        ))}
      </ListGroup>
    </Stack>
  )
}

export function EmptyScreen() {
  const { toast: to } = useDevice()
  return (
    <View style={{ paddingTop: 48 }}>
      <Empty title="No entries yet" action={<Button variant="primary" onPress={() => toast('Add entry opens here', to)}>Add entry</Button>}>
        Your hours show up here as you add them.
      </Empty>
    </View>
  )
}

export function EmptyCompactScreen() {
  return (
    <Stack gap={4}>
      <ListGroup header="Waiting for you">
        <Empty compact tone="ok" title="All caught up">Nothing waits for your review.</Empty>
      </ListGroup>
      <ListGroup header="Sent by you">
        <EntryRow project="Product Development" date="Sent Tue 15 Dec" hours="4.0 h" />
      </ListGroup>
    </Stack>
  )
}

/* Modal and Bottom sheet */

export function ModalScreen() {
  const { presentation, toast: to } = useDevice()
  const [open, setOpen] = useState(false)
  return (
    <Stack gap={5}>
      <ListGroup>
        <Detail label="Project" value="Product Development" />
        <Detail label="Date" value="Tue 15 Dec" />
        <Detail label="Hours" value="4.0 h" />
      </ListGroup>
      <Button variant="danger" block onPress={() => setOpen(true)}>Delete entry</Button>
      <Modal presentation={presentation} open={open} title="Delete this entry?" onClose={() => setOpen(false)}
        footer={<>
          <Button variant="ghost" onPress={() => setOpen(false)}>Cancel</Button>
          <Button variant="danger-solid" onPress={() => { setOpen(false); toast('Entry deleted', to) }}>Delete</Button>
        </>}>
        <Text tone="muted">4 h on Product Development, Tue 15 Dec. This cannot be undone.</Text>
      </Modal>
    </Stack>
  )
}

export function SheetScreen() {
  const { colors } = useTheme()
  const { presentation } = useDevice()
  const [open, setOpen] = useState(false)
  const [urgent, setUrgent] = useState(false)
  const [closed, setClosed] = useState(true)
  const [city, setCity] = useState<string | null>(null)
  return (
    <Stack gap={4}>
      <Stack direction="row" align="center" justify="space-between">
        <Text size="sm" tone="muted">24 entries</Text>
        <Button size="sm" icon={<SlidersHorizontal size={14} color={colors.ink} />} onPress={() => setOpen(true)}>Filters</Button>
      </Stack>
      <Entries />
      <BottomSheet presentation={presentation} open={open} onClose={() => setOpen(false)} title="Filters"
        footer={<Button variant="primary" onPress={() => setOpen(false)}>Show 24 entries</Button>}>
        <Stack gap={4}>
          <Checkbox label="Urgent only" checked={urgent} onChange={setUrgent} />
          <Switch label="Include closed months" checked={closed} onChange={setClosed} />
          <Field label="City"><Select label="City" placeholder="Any city" options={CITIES} value={city} onChange={setCity} presentation={presentation} /></Field>
        </Stack>
      </BottomSheet>
    </Stack>
  )
}

/* Card and Stack */

export function CardScreen() {
  return (
    <Stack gap={4}>
      <Card title="This week" note="Mon 14 – Sun 20 Dec" actions={<Badge tone="green">On track</Badge>}>
        <Text size="display" weight="semibold" tabular>32.5<Text size="lg" tone="subtle"> h</Text></Text>
      </Card>
      <Card title="Waiting for review" note="2 entries" padding={4}>
        <Stack gap={2}>
          <Text size="sm">Product Development · 4.0 h</Text>
          <Text size="sm">Code review · 2.0 h</Text>
        </Stack>
      </Card>
    </Stack>
  )
}

export function StackScreen() {
  return (
    <Stack gap={3}>
      <Text size="xs" weight="medium" tone="subtle">direction="row" gap={2}</Text>
      <Stack direction="row" gap={2}>{[1, 2, 3].map((n) => <Surface key={n} tone="tonal" elevation="none" radius="control" padding={3}><Text size="sm">Item {n}</Text></Surface>)}</Stack>
      <Text size="xs" weight="medium" tone="subtle" style={{ marginTop: 8 }}>gap={2}</Text>
      <Stack gap={2}>{[1, 2].map((n) => <Surface key={n} tone="accent" elevation="none" radius="control" padding={3}><Text size="sm">Row {n}</Text></Surface>)}</Stack>
    </Stack>
  )
}

/* Themes */

function SampleScreen() {
  return (
    <Stack gap={4}>
      <Card title="This week" note="Mon 14 – Sun 20 Dec" actions={<Badge tone="green">On track</Badge>} padding={4}>
        <Text size="2xl" weight="semibold" tabular>32.5 h</Text>
      </Card>
      <Entries />
    </Stack>
  )
}

/** The same screen in the light and the dark theme, side by side: each phone has its own ThemeProvider. */
export function LightAndDark() {
  const { fonts } = useTheme()
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 24 }}>
      {(['light', 'dark'] as const).map((mode) => (
        <View key={mode} style={{ alignItems: 'center', gap: 10 }}>
          <ThemeProvider mode={mode} fonts={fonts}>
            <DevicePreview screen={{ title: 'Home', tab: 'Home', height: 400 }}><SampleScreen /></DevicePreview>
          </ThemeProvider>
          <Text size="xs" tone="muted" mono>{mode}</Text>
        </View>
      ))}
    </View>
  )
}
