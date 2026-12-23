import { useState } from 'react'
import { Platform, View } from 'react-native'
import { Archive, Trash2 } from 'lucide-react-native'
import {
  Button, Image, ListGroup, ListItem, Notice, Segmented, Stack, Swiper, Switch, Text, alpha, radius, screenTransitions, toast, useTheme,
  type ScreenTransitionName,
} from '@sarvika/drawingbook-react-native'
import { useDevice } from './device'
import { Row } from './parts'

/*
 * The app screens of the phase 6 pages: Swiper (core), and previews for the integrations that need native packages
 * this site does not install (/gestures, /blur).
 */

const LAKE = require('../../assets/demo/lake.jpg')
const DUNES = require('../../assets/demo/dunes.jpg')
const FOREST = require('../../assets/demo/forest.jpg')

const PLACES = [
  { id: 'lake', name: 'Lake Pichola', note: 'Udaipur · 2 nights', source: LAKE },
  { id: 'dunes', name: 'Sam dunes', note: 'Jaisalmer · 1 night', source: DUNES },
  { id: 'forest', name: 'Silent Valley', note: 'Kerala · 3 nights', source: FOREST },
]

export function SwiperScreen() {
  const [index, setIndex] = useState(0)
  const [auto, setAuto] = useState<'off' | 'on'>('off')
  const place = PLACES[index]!
  return (
    <Stack gap={4} style={{ paddingTop: 8 }}>
      <Swiper
        items={PLACES}
        keyExtractor={(p) => p.id}
        label="Places"
        index={index}
        onIndexChange={setIndex}
        aspectRatio={4 / 3}
        autoplay={auto === 'on' ? 3000 : undefined}
        style={{ marginHorizontal: -16 }}
        renderItem={(p) => <Image source={p.source} alt={p.name} width="100%" height="100%" radius="none" />}
      />
      <Stack gap={1}>
        <Text size="lg" weight="semibold">{place.name}</Text>
        <Text size="sm" tone="muted">{place.note}</Text>
      </Stack>
      <Segmented label="Autoplay" size="sm" value={auto} onChange={setAuto} options={[{ value: 'off', label: 'Autoplay off' }, { value: 'on', label: 'Every 3 s' }]} />
    </Stack>
  )
}

const STEPS = [
  { title: 'Log every visit', body: 'Add a visit in two taps from the home screen, even offline.' },
  { title: 'See the week', body: 'The schedule shows who is where, and what is still open.' },
  { title: 'Share the report', body: 'Send a PDF to the clinic at the end of the month.' },
]

export function OnboardingScreen() {
  const { colors } = useTheme()
  const [index, setIndex] = useState(0)
  const last = index === STEPS.length - 1
  return (
    <Stack gap={5} style={{ paddingTop: 8 }}>
      <Swiper
        items={STEPS}
        label="Introduction"
        index={index}
        onIndexChange={setIndex}
        height={220}
        renderItem={(s, i) => (
          <Stack gap={3} justify="center" align="center" style={{ flex: 1, paddingHorizontal: 24 }}>
            <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Text size="xl" weight="semibold" tone="accent">{i + 1}</Text>
            </View>
            <Text size="lg" weight="semibold" align="center">{s.title}</Text>
            <Text size="sm" tone="muted" align="center">{s.body}</Text>
          </Stack>
        )}
      />
      <Button variant="primary" onPress={() => setIndex(last ? 0 : index + 1)}>{last ? 'Get started' : 'Next'}</Button>
    </Stack>
  )
}

/** What a SwipeRow looks like open: drawn with core parts, as this site does not install Gesture Handler. */
export function SwipePreview() {
  const { colors } = useTheme()
  return (
    <Stack gap={3} style={{ paddingTop: 8 }}>
      <Text size="xs" tone="subtle">An open row, drawn for this page. In an app the row follows the finger.</Text>
      <ListGroup>
        <ListItem title="Invoice 1042" subtitle="Sent 12 Dec · ₹18,400" onPress={() => {}} chevron />
        <View style={{ flexDirection: 'row', overflow: 'hidden' }}>
          <View style={{ flex: 1, marginLeft: -152, minWidth: '100%', backgroundColor: colors.surface }}>
            <ListItem title="Invoice 1043 for Mehta Traders" subtitle="Draft · ₹6,250 · due 5 Jan" onPress={() => {}} chevron />
          </View>
          <Action label="Archive" bg={colors.tonalActive} fg={colors.ink} icon={Archive} />
          <Action label="Delete" bg={colors.badSolid} fg={colors.onBadSolid} icon={Trash2} />
        </View>
        <ListItem title="Invoice 1044" subtitle="Paid 2 Dec · ₹9,900" onPress={() => {}} chevron />
      </ListGroup>
    </Stack>
  )
}

function Action({ label, bg, fg, icon: Glyph }: { label: string; bg: string; fg: string; icon: typeof Archive }) {
  return (
    <View style={{ width: 76, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: bg }}>
      <Glyph size={18} color={fg} />
      <Text size="xs" weight="semibold" style={{ color: fg }}>{label}</Text>
    </View>
  )
}

/** A frosted bar over a photo. On the web it uses the browser's backdrop blur, as BlurSurface does through expo-blur. */
export function BlurPreview() {
  const { colors, scheme } = useTheme()
  const [material, setMaterial] = useState<'thin' | 'regular' | 'thick'>('regular')
  const fill = { thin: 0.35, regular: 0.55, thick: 0.75 }[material] - (scheme === 'dark' ? 0.05 : 0)
  return (
    <Stack gap={4} style={{ paddingTop: 8 }}>
      <View style={{ borderRadius: radius.float, overflow: 'hidden' }}>
        <Image source={DUNES} alt="" aspectRatio={4 / 3} radius="none" />
        <View style={{
          position: 'absolute', left: 12, right: 12, bottom: 12, padding: 14, borderRadius: radius.float,
          backgroundColor: alpha(colors.surface, fill), borderWidth: 1, borderColor: alpha('#FFFFFF', scheme === 'dark' ? 0.12 : 0.7),
          ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(20px) saturate(1.6)' } as object) : null),
        }}>
          <Text weight="semibold">Sam dunes</Text>
          <Text size="sm" tone="muted">Jaisalmer · 1 night</Text>
        </View>
      </View>
      <Segmented label="Material" size="sm" value={material} onChange={setMaterial} options={[{ value: 'thin', label: 'Thin' }, { value: 'regular', label: 'Regular' }, { value: 'thick', label: 'Thick' }]} />
    </Stack>
  )
}

const USE: Record<ScreenTransitionName, string> = {
  push: 'A screen deeper in the same flow',
  modal: 'A separate task, such as a composer',
  sheet: 'A short task over the screen',
  fade: 'Another view of the same thing',
  none: 'Replacing a screen, such as after sign-in',
}

export function TransitionsTable() {
  return (
    <Stack gap={3}>
      {(Object.keys(screenTransitions) as ScreenTransitionName[]).map((name) => (
        <Row key={name} label={name}>
          <Stack gap={1} style={{ flex: 1, minWidth: 0 }}>
            <Text size="sm">{USE[name]}</Text>
            <Text size="xs" tone="subtle" mono style={{ flexShrink: 1 }}>{JSON.stringify(screenTransitions[name]).replace(/"(\w+)":/g, '$1: ').replace(/,/g, ', ')}</Text>
          </Stack>
        </Row>
      ))}
    </Stack>
  )
}

type Answer = 'ask' | 'allow' | 'deny'

/**
 * The permission flow askNotificationPermission supports, played out with toasts: this site does not install
 * expo-notifications, so the system prompt is stood in for by the "The person answers" switch.
 */
export function NotificationScreen() {
  const { toast: to } = useDevice()
  const [answer, setAnswer] = useState<Answer>('allow')
  const [status, setStatus] = useState<'undetermined' | 'granted' | 'denied'>('undetermined')
  const [on, setOn] = useState(false)
  const turn = (v: boolean) => {
    if (!v) return setOn(false)
    if (status === 'granted') return setOn(true)
    if (status === 'denied') return
    // askNotificationPermission(): the system prompt shows once.
    const granted = answer === 'allow'
    setStatus(granted ? 'granted' : 'denied')
    setOn(granted)
  }
  return (
    <Stack gap={4} style={{ paddingTop: 8 }}>
      <ListGroup>
        <ListItem>
          <Switch checked={on} onChange={turn} label="Visit reminders" description="15 minutes before each visit." />
        </ListItem>
      </ListGroup>
      {status === 'denied' && (
        <Notice tone="warn" variant="soft" title="Notifications are off for this app" action={<Button size="sm" onPress={() => { setStatus('undetermined'); toast('Settings opened', to) }}>Open Settings</Button>}>
          Turn them on in Settings to get reminders.
        </Notice>
      )}
      <Button disabled={!on} onPress={() => toast('Visit at 4:00 PM', { description: 'Dr Mehta · room 12', action: { label: 'View', onPress: () => {} }, ...to })}>
        Simulate a reminder
      </Button>
      <Stack gap={2}>
        <Text size="xs" tone="subtle">The person answers the system prompt with</Text>
        <Segmented<Answer> label="The person answers" size="sm" value={answer} onChange={(a) => { setAnswer(a); setStatus('undetermined'); setOn(false) }}
          options={[{ value: 'allow', label: 'Allow' }, { value: 'deny', label: "Don't allow" }]} />
      </Stack>
    </Stack>
  )
}
