import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { ArrowUp, Bell, KeyRound, LogOut, Mail, Moon } from 'lucide-react-native'
import {
  Badge, Button, Field, FormSection, IconButton, Input, KeyboardAware, List, ListGroup, ListItem, Screen, Segmented, SectionedList,
  Select, Stack, Switch, Text, toast, useTheme, type Tone,
} from '@sarvika/drawingbook-react-native'
import { CITIES } from './screens'
import { useDevice } from './device'

/*
 * The app screens of the Layout and Lists pages. Each one fills the phone under its bar (ScreenDef.fill), the way the
 * components fill a real screen.
 */

/** A round tile with initials, standing in for a photo. */
export function Initials({ name, hue, size = 36 }: { name: string; hue: number; size?: number }) {
  const initials = name.split(' ').map((p) => p[0]).join('').slice(0, 2)
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: `hsl(${hue}, 70%, 92%)` }}>
      <Text size="xs" weight="semibold" style={{ color: `hsl(${hue}, 45%, 32%)`, fontSize: size < 32 ? 10 : 12 }}>{initials}</Text>
    </View>
  )
}

/* Screen and FormSection ----------------------------------------------------------------------------------------- */

export function ProfileFormScreen() {
  const { presentation, toast: where } = useDevice()
  const [name, setName] = useState('Ana Lopez')
  const [email, setEmail] = useState('ana@example.com')
  const [city, setCity] = useState<string | null>('pune')
  const [digest, setDigest] = useState(true)
  const [mentions, setMentions] = useState(true)
  const invalid = !/^\S+@\S+\.\S+$/.test(email)
  return (
    <Screen
      scroll
      scrollIndicator={false}
      edges={[]}
      background="surface"
      gap={6}
      footer={<Button variant="primary" block disabled={invalid} onPress={() => toast.success('Profile saved', where)}>Save</Button>}
    >
      <FormSection title="Profile" description="Shown to your team.">
        <Field label="Name"><Input value={name} onChangeText={setName} /></Field>
        <Field label="Email" error={invalid ? 'Enter an email such as ana@example.com' : undefined}>
          <Input value={email} onChangeText={setEmail} invalid={invalid} keyboardType="email-address" autoCapitalize="none" />
        </Field>
        <Field label="City"><Select label="City" options={CITIES} value={city} onChange={setCity} presentation={presentation} /></Field>
      </FormSection>
      <FormSection title="Notifications" footer="You can change these at any time.">
        <Switch label="Weekly digest" checked={digest} onChange={setDigest} />
        <Switch label="Mentions" checked={mentions} onChange={setMentions} />
      </FormSection>
    </Screen>
  )
}

/* KeyboardAware ---------------------------------------------------------------------------------------------------- */

export function CommentScreen() {
  const { colors } = useTheme()
  const { toast: where } = useDevice()
  const [text, setText] = useState('')
  const [comments, setComments] = useState(['Can we move the review to Thursday?', 'Thursday works for me.'])
  const send = () => {
    if (!text.trim()) return
    setComments((c) => [...c, text.trim()])
    setText('')
    toast('Comment posted', where)
  }
  return (
    <KeyboardAware>
      <View style={{ flex: 1, padding: 16, gap: 10 }}>
        {comments.map((c, i) => (
          <View key={i} style={{ alignSelf: i % 2 ? 'flex-end' : 'flex-start', maxWidth: '80%', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: i % 2 ? colors.accentSoft : colors.surface, borderWidth: 1, borderColor: colors.lineSoft }}>
            <Text size="sm">{c}</Text>
          </View>
        ))}
      </View>
      <Stack direction="row" gap={2} align="center" style={{ padding: 10, borderTopWidth: 1, borderTopColor: colors.lineSoft, backgroundColor: colors.surface }}>
        <View style={{ flex: 1 }}><Input value={text} onChangeText={setText} placeholder="Add a comment" onSubmitEditing={send} returnKeyType="send" /></View>
        <IconButton label="Send" variant="primary" icon={<ArrowUp size={16} color={colors.onPrimary} />} disabled={!text.trim()} onPress={send} />
      </Stack>
    </KeyboardAware>
  )
}

/* List ------------------------------------------------------------------------------------------------------------- */

const FIRST = ['Ana', 'Ben', 'Chloé', 'Dev', 'Eli', 'Farah', 'Gus', 'Hana', 'Ivo', 'Jun', 'Kai', 'Lena']
const LAST = ['Lopez', 'Marsh', 'Okafor', 'Patel', 'Quinn', 'Rossi', 'Sato', 'Turner']
const ROLES = ['Design', 'Engineering', 'Finance', 'Support'] as const
const ROLE_TONE: Record<(typeof ROLES)[number], Tone> = { Design: 'indigo', Engineering: 'gray', Finance: 'green', Support: 'amber' }
type Person = { id: string; name: string; role: (typeof ROLES)[number]; hue: number }
const person = (i: number): Person => ({
  id: `p${i}`, name: `${FIRST[i % FIRST.length]} ${LAST[(i * 3) % LAST.length]}`, role: ROLES[i % ROLES.length]!, hue: (i * 47) % 360,
})
const page = (from: number) => Array.from({ length: 10 }, (_, i) => person(from + i))
const TOTAL = 30

type ListState = 'loaded' | 'loading' | 'empty' | 'error'

export function PeopleListScreen() {
  const { colors } = useTheme()
  const [state, setState] = useState<ListState>('loaded')
  const [people, setPeople] = useState<Person[]>(() => page(0))
  const [loadingMore, setLoadingMore] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const loadMore = () => {
    setLoadingMore(true)
    timer.current = setTimeout(() => {
      setPeople((all) => [...all, ...page(all.length)])
      setLoadingMore(false)
    }, 900)
  }
  const refresh = () => {
    setRefreshing(true)
    timer.current = setTimeout(() => {
      setPeople(page(0))
      setRefreshing(false)
    }, 900)
  }
  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16, paddingBottom: 10 }}>
        <Segmented<ListState>
          label="List state"
          size="sm"
          value={state}
          onChange={setState}
          options={[{ value: 'loaded', label: 'Data' }, { value: 'loading', label: 'Load' }, { value: 'empty', label: 'Empty' }, { value: 'error', label: 'Error' }]}
        />
      </View>
      <List
        style={{ flex: 1, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.lineSoft }}
        data={state === 'loaded' ? people : []}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => (
          <ListItem
            leading={<Initials name={item.name} hue={item.hue} />}
            title={item.name}
            subtitle={`${item.name.split(' ')[0]!.toLowerCase()}@example.com`}
            trailing={<Badge tone={ROLE_TONE[item.role]} variant="soft">{item.role}</Badge>}
            onPress={() => {}}
          />
        )}
        loading={state === 'loading'}
        error={state === 'error' ? 'Could not load the team' : undefined}
        onRetry={() => setState('loaded')}
        empty={<View style={{ padding: 32, alignItems: 'center', gap: 6 }}><Text weight="medium">No one here yet</Text><Text size="sm" tone="muted" align="center">Invite people to see them in this list.</Text></View>}
        refreshing={refreshing}
        onRefresh={refresh}
        hasMore={people.length < TOTAL}
        loadingMore={loadingMore}
        onLoadMore={loadMore}
        endText={`All ${TOTAL} people`}
        showsVerticalScrollIndicator={false}
      />
    </View>
  )
}

/* SectionedList ---------------------------------------------------------------------------------------------------- */

type Meeting = { id: string; title: string; time: string; room: string; tone?: Tone; tag?: string }
const SCHEDULE: { title: string; data: Meeting[] }[] = [
  { title: 'Today', data: [
    { id: 'm1', title: 'Standup', time: '09:30 – 09:45', room: 'Online' },
    { id: 'm2', title: 'Design review', time: '11:00 – 12:00', room: 'Room 2', tone: 'indigo', tag: 'Review' },
  ] },
  { title: 'Tomorrow', data: [
    { id: 'm3', title: 'Sprint planning', time: '10:00 – 11:30', room: 'Room 1' },
    { id: 'm4', title: 'Budget sign-off', time: '15:00 – 15:30', room: 'Online', tone: 'amber', tag: 'Needs you' },
    { id: 'm5', title: '1:1 with Ben', time: '16:00 – 16:30', room: 'Café' },
  ] },
  { title: 'Friday', data: [{ id: 'm6', title: 'Retro', time: '14:00 – 15:00', room: 'Room 2' }] },
]

export function ScheduleScreen() {
  return (
    <SectionedList
      variant="inset"
      sections={SCHEDULE}
      keyExtractor={(m) => m.id}
      renderItem={({ item }) => (
        <ListItem
          title={item.title}
          subtitle={`${item.time} · ${item.room}`}
          trailing={item.tag ? <Badge tone={item.tone} variant="soft">{item.tag}</Badge> : undefined}
          chevron
          onPress={() => {}}
        />
      )}
      contentContainerStyle={{ paddingTop: 0 }}
      showsVerticalScrollIndicator={false}
    />
  )
}

/* ListGroup -------------------------------------------------------------------------------------------------------- */

export function SettingsScreen() {
  const { colors } = useTheme()
  const { toast: where } = useDevice()
  const [push, setPush] = useState(true)
  const icon = (I: typeof Bell) => (
    <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: colors.panel, alignItems: 'center', justifyContent: 'center' }}>
      <I size={15} color={colors.muted} />
    </View>
  )
  return (
    <Stack gap={5}>
      <ListGroup header="Account">
        <ListItem leading={icon(Mail)} title="Email" value="ana@example.com" />
        <ListItem leading={icon(KeyRound)} title="Password" chevron onPress={() => {}} />
      </ListGroup>
      <ListGroup header="Preferences" footer="Push notifications need permission on the phone.">
        <ListItem leading={icon(Bell)}><Switch label="Push notifications" checked={push} onChange={setPush} /></ListItem>
        <ListItem leading={icon(Moon)} title="Theme" value="System" chevron onPress={() => {}} />
      </ListGroup>
      <ListGroup>
        <ListItem leading={icon(LogOut)} title="Sign out" tone="danger" onPress={() => toast('Signed out', where)} />
      </ListGroup>
    </Stack>
  )
}
