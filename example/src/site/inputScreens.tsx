import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { MapPin, Search, Volume2 } from 'lucide-react-native'
import {
  Autocomplete, Button, Chip, Field, Highlighted, Input, MultiSelect, RangeSlider, Slider, Stack, Text, filterByText, useTheme,
} from '@sarvika/drawingbook-react-native'
import { useDevice } from './device'

/*
 * The app screens of the input pages added in phase 3: MultiSelect, Autocomplete, Slider and Chip.
 */

const PEOPLE = [
  ['ana', 'Ana Lopez', 'Design'], ['dev', 'Dev Marsh', 'Engineering'], ['kim', 'Kim Park', 'Engineering'], ['ravi', 'Ravi Shah', 'Finance'],
  ['lea', 'Léa Moreau', 'Design'], ['omar', 'Omar Haddad', 'Support'], ['sun', 'Sun Li', 'Engineering'], ['nina', 'Nina Berg', 'Sales'],
  ['jose', 'José Ruiz', 'Support'], ['priya', 'Priya Nair', 'Finance'],
].map(([value, label, description]) => ({ value: value!, label: label!, description }))

const LABELS = ['Bug', 'Feature', 'Docs', 'Urgent', 'Design', 'Backend'].map((l) => ({ value: l.toLowerCase(), label: l }))

/* MultiSelect ------------------------------------------------------------------------------------------------------ */

export function MultiSelectScreen() {
  const { presentation } = useDevice()
  const [members, setMembers] = useState<string[]>(['ana', 'kim'])
  const [labels, setLabels] = useState<string[]>([])
  return (
    <Stack gap={5} style={{ paddingTop: 8 }}>
      <Field label="Members" hint="Everyone here can edit the project.">
        <MultiSelect label="Members" placeholder="Add people" options={PEOPLE} value={members} onChange={setMembers} presentation={presentation} />
      </Field>
      <Field label="Labels" hint="Up to three." optional>
        <MultiSelect label="Labels" placeholder="Choose labels" options={LABELS} value={labels} onChange={setLabels} max={3} presentation={presentation} />
      </Field>
    </Stack>
  )
}

/* Autocomplete ----------------------------------------------------------------------------------------------------- */

const PLACES = [
  'Jaipur, Rajasthan', 'Jaisalmer, Rajasthan', 'Jodhpur, Rajasthan', 'Udaipur, Rajasthan', 'Pune, Maharashtra', 'Mumbai, Maharashtra',
  'Nagpur, Maharashtra', 'New Delhi, Delhi', 'Bengaluru, Karnataka', 'Mysuru, Karnataka', 'Chennai, Tamil Nadu', 'Kolkata, West Bengal',
  'Hyderabad, Telangana', 'Ahmedabad, Gujarat', 'Surat, Gujarat', 'Indore, Madhya Pradesh', 'Bhopal, Madhya Pradesh', 'Kochi, Kerala',
]

export function AutocompleteScreen() {
  const { colors } = useTheme()
  const [city, setCity] = useState('')
  const [chosen, setChosen] = useState<string | null>(null)
  return (
    <Stack gap={5} style={{ paddingTop: 8 }}>
      <Field label="Delivery city" hint={chosen ? `Delivering to ${chosen}.` : 'Type a few letters: try “ja” or “maha”.'}>
        <Autocomplete
          label="Delivery city" placeholder="Search cities" value={city} onChangeText={(t) => { setCity(t); setChosen(null) }}
          suggestions={PLACES} onSelect={(p) => { setCity(p); setChosen(p) }}
          start={<MapPin size={16} color={colors.subtle} />}
        />
      </Field>
      <Text size="sm" tone="subtle">The list opens under the field and pushes the rest down.</Text>
      <Button variant="primary" disabled={!chosen}>Continue</Button>
    </Stack>
  )
}

/** A pretend server: answers after a short wait, with matches for the latest text only. */
function useServerSearch(text: string) {
  const [results, setResults] = useState<{ name: string; team: string }[]>([])
  const [loading, setLoading] = useState(false)
  const latest = useRef('')
  useEffect(() => {
    const q = text.trim()
    latest.current = q
    if (!q) return setResults([])
    setLoading(true)
    // Debounce: wait until typing pauses before asking.
    const t = setTimeout(() => {
      const found = filterByText(PEOPLE, q, (p) => p.label).map((p) => ({ name: p.label, team: String(p.description) }))
      if (latest.current === q) {
        setResults(found)
        setLoading(false)
      }
    }, 600)
    return () => clearTimeout(t)
  }, [text])
  return { results, loading }
}

export function ServerAutocompleteScreen() {
  const { colors } = useTheme()
  const [text, setText] = useState('')
  const [assigned, setAssigned] = useState<string[]>([])
  const { results, loading } = useServerSearch(text)
  return (
    <Stack gap={4} style={{ paddingTop: 8 }}>
      <Field label="Assign to">
        <Autocomplete
          label="Assign to" placeholder="Search people" value={text} onChangeText={setText}
          suggestions={results} filter={false} loading={loading} getLabel={(p) => p.name} getKey={(p) => p.name}
          onSelect={(p) => { setAssigned((a) => (a.includes(p.name) ? a : [...a, p.name])); setText('') }}
          start={<Search size={16} color={colors.subtle} />}
          renderSuggestion={(p, { label, match }) => (
            <Stack direction="row" align="center" gap={2}>
              <View style={{ flex: 1 }}><Highlighted text={label} match={match} /></View>
              <Text size="sm" tone="subtle">{p.team}</Text>
            </Stack>
          )}
        />
      </Field>
      <Stack direction="row" wrap gap={1.5}>
        {assigned.map((n) => <Chip key={n} size="sm" onRemove={() => setAssigned((a) => a.filter((x) => x !== n))}>{n}</Chip>)}
        {assigned.length === 0 && <Text size="sm" tone="subtle">No one yet.</Text>}
      </Stack>
    </Stack>
  )
}

/* Slider ----------------------------------------------------------------------------------------------------------- */

const money = (v: number) => `₹${v.toLocaleString('en-IN')}`

export function SliderScreen() {
  const { colors } = useTheme()
  const [volume, setVolume] = useState(60)
  const [radiusKm, setRadiusKm] = useState(10)
  const [price, setPrice] = useState<[number, number]>([2000, 8000])
  const [saved, setSaved] = useState(10)
  return (
    <Stack gap={6} style={{ paddingTop: 8 }}>
      <Stack gap={1}>
        <Stack direction="row" justify="space-between" align="center">
          <Text size="sm" weight="medium" tone="ink-2">Volume</Text>
          <Text size="sm" tabular tone="subtle">{volume}%</Text>
        </Stack>
        <Stack direction="row" align="center" gap={3}>
          <Volume2 size={18} color={colors.subtle} />
          <View style={{ flex: 1 }}><Slider label="Volume" value={volume} onChange={setVolume} formatValue={(v) => `${v}%`} /></View>
        </Stack>
      </Stack>
      <Stack gap={1}>
        <Stack direction="row" justify="space-between" align="center">
          <Text size="sm" weight="medium" tone="ink-2">Search radius</Text>
          <Text size="sm" tabular tone="subtle">{radiusKm} km</Text>
        </Stack>
        <Slider label="Search radius" value={radiusKm} min={5} max={50} step={5} onChange={setRadiusKm} onChangeEnd={() => setSaved(radiusKm)} formatValue={(v) => `${v} kilometres`} />
        <Text size="xs" tone="subtle">Steps of 5. Saved when you let go: {saved} km.</Text>
      </Stack>
      <Stack gap={1}>
        <Stack direction="row" justify="space-between" align="center">
          <Text size="sm" weight="medium" tone="ink-2">Price</Text>
          <Text size="sm" tabular tone="subtle">{money(price[0])} – {money(price[1])}</Text>
        </Stack>
        <RangeSlider label="price" value={price} min={0} max={10000} step={500} minGap={1000} onChange={setPrice} formatValue={money} />
      </Stack>
      <Stack gap={1}>
        <Text size="sm" weight="medium" tone="ink-2">Disabled</Text>
        <Slider label="Brightness" value={30} onChange={() => {}} disabled />
      </Stack>
    </Stack>
  )
}

/* Chip ------------------------------------------------------------------------------------------------------------- */

const STATUSES = ['Paid', 'Due', 'Overdue', 'Draft']

export function ChipScreen() {
  const [filters, setFilters] = useState<string[]>(['Due'])
  const [tags, setTags] = useState(['Q3', 'Northwind', 'Retainer'])
  const [text, setText] = useState('')
  const add = () => {
    const t = text.trim()
    if (t && !tags.includes(t)) setTags([...tags, t])
    setText('')
  }
  return (
    <Stack gap={5} style={{ paddingTop: 8 }}>
      <Stack gap={2}>
        <Text size="sm" weight="medium" tone="ink-2">Show invoices</Text>
        <Stack direction="row" wrap gap={2}>
          {STATUSES.map((s) => (
            <Chip key={s} selected={filters.includes(s)} onPress={() => setFilters((f) => (f.includes(s) ? f.filter((x) => x !== s) : [...f, s]))}>{s}</Chip>
          ))}
        </Stack>
        <Text size="xs" tone="subtle">{filters.length ? `Showing ${filters.join(', ')}` : 'Showing all'}</Text>
      </Stack>
      <Stack gap={2}>
        <Text size="sm" weight="medium" tone="ink-2">Tags</Text>
        <Stack direction="row" wrap gap={1.5}>
          {tags.map((t) => <Chip key={t} size="sm" onRemove={() => setTags(tags.filter((x) => x !== t))}>{t}</Chip>)}
        </Stack>
        <Input value={text} onChangeText={setText} placeholder="Add a tag" onSubmitEditing={add} returnKeyType="done" accessibilityLabel="Add a tag" />
      </Stack>
    </Stack>
  )
}
