import { useMemo, useState, type ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import { useTheme } from '../theme/ThemeProvider'
import { radius } from '../theme/tokens.generated'
import { Button } from './Button'
import { Chip } from './Chip'
import { Input, useFieldStyle } from './Field'
import { filterByText } from './filter'
import { BottomSheet } from './Overlay'
import type { OverlayPresentation } from './OverlayHost'
import { Stack } from './Stack'
import { Text } from './Text'

export interface SelectOption<V extends string> {
  value: V
  label: string
  /** A line under the label in the list. */
  description?: ReactNode
  disabled?: boolean
}

export interface SelectProps<V extends string> {
  options: readonly SelectOption<V>[]
  value: V | null
  onChange: (value: V) => void
  /** Names the field for screen readers and titles the sheet. */
  label: string
  placeholder?: string
  /** A search box over the list. Default on from 9 options. */
  searchable?: boolean
  invalid?: boolean
  disabled?: boolean
  /** Where the list opens: 'modal' (default) over the whole window, 'inline' inside the nearest OverlayHost. */
  presentation?: OverlayPresentation
}

/** A chevron drawn with two borders, so the library needs no icon set. */
function Chevron({ color }: { color: string }) {
  return <View style={{ width: 8, height: 8, marginTop: -4, borderRightWidth: 1.75, borderBottomWidth: 1.75, borderColor: color, transform: [{ rotate: '45deg' }] }} />
}

/* The parts Select and MultiSelect share ---------------------------------------------------------------------------- */

/** The field that opens the sheet. Also used by the date and time pickers, with their own glyph at the end. */
export function OpenButton({ label, text, placeholder, open, invalid, disabled, onPress, end, testID }: { label: string; text: string | null; placeholder: string; open: boolean; invalid?: boolean; disabled?: boolean; onPress: () => void; end?: ReactNode; testID?: string }) {
  const { colors } = useTheme()
  const box = useFieldStyle(open, invalid, disabled)
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${text ?? placeholder}`}
      accessibilityState={{ disabled: !!disabled, expanded: open }}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={[box, { flexDirection: 'row', alignItems: 'center', gap: 8 }]}
    >
      <Text truncate tone={text ? 'ink' : 'subtle'} style={{ flex: 1 }}>{text ?? placeholder}</Text>
      {end ?? <Chevron color={colors.subtle} />}
    </Pressable>
  )
}

/** The search box over a long list, and the options it lets through. */
function useSearch<V extends string>(options: readonly SelectOption<V>[], searchable: boolean | undefined) {
  const [query, setQuery] = useState('')
  const on = searchable ?? options.length > 8
  const shown = useMemo(() => filterByText(options, query, (o) => o.label), [options, query])
  return { on, query, setQuery, shown }
}

function SearchBox({ label, query, setQuery }: { label: string; query: string; setQuery: (q: string) => void }) {
  return (
    <View style={{ marginBottom: 8 }}>
      <Input value={query} onChangeText={setQuery} placeholder="Search" accessibilityLabel={`Search ${label}`} autoCorrect={false} returnKeyType="search" />
    </View>
  )
}

/** A tick drawn with two borders. */
function Tick({ color }: { color: string }) {
  return <View style={{ width: 12, height: 6, marginTop: -3, borderLeftWidth: 2, borderBottomWidth: 2, borderColor: color, transform: [{ rotate: '-45deg' }] }} />
}

/** A box that fills with a tick, as a Checkbox. */
function TickBox({ on }: { on: boolean }) {
  const { colors } = useTheme()
  return (
    <View style={{ width: 20, height: 20, borderRadius: radius.chip, borderWidth: on ? 0 : 1.5, borderColor: colors.fieldStrong, backgroundColor: on ? colors.accent : colors.fieldBg, alignItems: 'center', justifyContent: 'center' }}>
      {on && <View style={{ width: 11, height: 6, marginTop: -3, borderLeftWidth: 2, borderBottomWidth: 2, borderColor: colors.onAccent, transform: [{ rotate: '-45deg' }] }} />}
    </View>
  )
}

/** One option in the sheet: a radio in Select, a checkbox in MultiSelect. */
function OptionRow<V extends string>({ option, on, multiple, onPress }: { option: SelectOption<V>; on: boolean; multiple?: boolean; onPress: () => void }) {
  const { colors } = useTheme()
  return (
    <Pressable
      accessibilityRole={multiple ? 'checkbox' : 'radio'}
      accessibilityState={{ checked: on, disabled: !!option.disabled }}
      disabled={option.disabled}
      onPress={onPress}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 48,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: radius.item,
        backgroundColor: on && !multiple ? colors.accentSoft : pressed || hovered ? colors.hover : 'transparent',
        opacity: option.disabled ? 0.45 : 1,
      })}
    >
      {multiple && <TickBox on={on} />}
      <Stack grow gap={0.5}>
        <Text weight={on && !multiple ? 'semibold' : 'regular'} style={on && !multiple ? { color: colors.accentInk } : undefined}>{option.label}</Text>
        {typeof option.description === 'string' ? <Text size="sm" tone="subtle">{option.description}</Text> : option.description}
      </Stack>
      {on && !multiple && <Tick color={colors.accent} />}
    </Pressable>
  )
}

function NoMatch({ query }: { query: string }) {
  return <Text tone="subtle" style={{ padding: 12 }}>Nothing matches “{query}”</Text>
}

/* Select ------------------------------------------------------------------------------------------------------------ */

/** Choose one of a list: a field that opens the list in a bottom sheet, with a search box on long lists. */
export function Select<V extends string>({ options, value, onChange, label, placeholder = 'Choose', searchable, invalid, disabled, presentation }: SelectProps<V>) {
  const [open, setOpen] = useState(false)
  const search = useSearch(options, searchable)
  const chosen = options.find((o) => o.value === value)
  const close = () => {
    setOpen(false)
    search.setQuery('')
  }
  return (
    <>
      <OpenButton label={label} text={chosen?.label ?? null} placeholder={placeholder} open={open} invalid={invalid} disabled={disabled} onPress={() => setOpen(true)} />
      <BottomSheet open={open} onClose={close} title={label} presentation={presentation}>
        {search.on && <SearchBox label={label} query={search.query} setQuery={search.setQuery} />}
        <View accessibilityRole="list">
          {search.shown.map((o) => (
            <OptionRow key={o.value} option={o} on={o.value === value} onPress={() => { onChange(o.value); close() }} />
          ))}
          {search.shown.length === 0 && <NoMatch query={search.query} />}
        </View>
      </BottomSheet>
    </>
  )
}

/* MultiSelect ------------------------------------------------------------------------------------------------------- */

export interface MultiSelectProps<V extends string> {
  options: readonly SelectOption<V>[]
  /** The chosen values, in the order they were chosen. */
  value: readonly V[]
  onChange: (value: V[]) => void
  /** Names the field for screen readers and titles the sheet. */
  label: string
  placeholder?: string
  /** A search box over the list. Default on from 9 options. */
  searchable?: boolean
  /** Most values that can be chosen. The other options turn off at the limit. */
  max?: number
  /** The chosen values as removable chips under the field. Default true. */
  chips?: boolean
  invalid?: boolean
  disabled?: boolean
  /** Where the list opens: 'modal' (default) over the whole window, 'inline' inside the nearest OverlayHost. */
  presentation?: OverlayPresentation
}

/** How the field reads with values chosen: the first two names and a count of the rest. */
export function summarizeLabels(labels: readonly string[], show = 2): string | null {
  if (labels.length === 0) return null
  if (labels.length <= show) return labels.join(', ')
  return `${labels.slice(0, show).join(', ')} +${labels.length - show}`
}

/**
 * Choose any number of a list: the same field and sheet as Select, with a checkbox on each option. Each tap applies at
 * once; Done closes the sheet. The chosen values show as chips under the field, each with its own remove button.
 */
export function MultiSelect<V extends string>({ options, value, onChange, label, placeholder = 'Choose', searchable, max, chips = true, invalid, disabled, presentation }: MultiSelectProps<V>) {
  const [open, setOpen] = useState(false)
  const search = useSearch(options, searchable)
  const byValue = useMemo(() => new Map(options.map((o) => [o.value, o])), [options])
  const chosen = value.map((v) => byValue.get(v)).filter((o): o is SelectOption<V> => !!o)
  const full = max !== undefined && value.length >= max
  const toggle = (v: V) => onChange(value.includes(v) ? value.filter((x) => x !== v) : full ? value.slice() : [...value, v])
  const close = () => {
    setOpen(false)
    search.setQuery('')
  }
  return (
    <Stack gap={2}>
      <OpenButton label={label} text={summarizeLabels(chosen.map((o) => o.label))} placeholder={placeholder} open={open} invalid={invalid} disabled={disabled} onPress={() => setOpen(true)} />
      {chips && chosen.length > 0 && (
        <Stack direction="row" wrap gap={1.5}>
          {chosen.map((o) => <Chip key={o.value} size="sm" disabled={disabled} onRemove={() => toggle(o.value)}>{o.label}</Chip>)}
        </Stack>
      )}
      <BottomSheet
        open={open}
        onClose={close}
        title={label}
        presentation={presentation}
        footer={
          <>
            <Text size="sm" tone="subtle" style={{ flex: 1, alignSelf: 'center' }} accessibilityLiveRegion="polite">
              {max !== undefined ? `${value.length} of ${max} chosen` : `${value.length} chosen`}
            </Text>
            {value.length > 0 && <Button variant="ghost" onPress={() => onChange([])}>Clear</Button>}
            <Button variant="primary" onPress={close}>Done</Button>
          </>
        }
      >
        {search.on && <SearchBox label={label} query={search.query} setQuery={search.setQuery} />}
        <View accessibilityRole="list">
          {search.shown.map((o) => {
            const on = value.includes(o.value)
            return <OptionRow key={o.value} multiple option={full && !on ? { ...o, disabled: true } : o} on={on} onPress={() => toggle(o.value)} />
          })}
          {search.shown.length === 0 && <NoMatch query={search.query} />}
        </View>
      </BottomSheet>
    </Stack>
  )
}
