import { useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react'
import { ActivityIndicator, Pressable, TextInput, View, type TextInputKeyPressEvent } from 'react-native'
import { useTheme } from '../theme/ThemeProvider'
import { radius } from '../theme/tokens.generated'
import { Input } from './Field'
import { filterByText, matchRange } from './filter'
import { CloseGlyph } from './Overlay'
import { Text } from './Text'

export interface AutocompleteProps<T> {
  value: string
  onChangeText: (text: string) => void
  /** What to suggest. Filtered against the text unless `filter` is false. */
  suggestions: readonly T[]
  /** Called when one is chosen. Set the text yourself, for example to its label. */
  onSelect: (item: T) => void
  /** The text of a suggestion. Default: the item itself when it is a string, otherwise its `label`. */
  getLabel?: (item: T) => string
  /** A stable key for each suggestion. Default: its label. */
  getKey?: (item: T) => string
  /** false when `suggestions` already match the text, as when a server searched for them. Default true. */
  filter?: boolean
  /** Letters to type before suggestions show. Default 1. */
  minChars?: number
  /** Most suggestions shown. Default 6. */
  maxSuggestions?: number
  /** Shows a spinner in the field while suggestions load. */
  loading?: boolean
  /** Shown when nothing matches. Default "No matches"; null shows nothing. */
  emptyText?: ReactNode
  /** Draws a suggestion yourself. `match` is the matched part of its label, for bold text. */
  renderSuggestion?: (item: T, info: { active: boolean; label: string; match: [number, number] | null }) => ReactNode
  /** Names the field for screen readers. */
  label: string
  placeholder?: string
  /** Called on Enter or the keyboard's search key when no suggestion is highlighted. */
  onSubmitEditing?: (text: string) => void
  /** Before the text, such as a search icon. */
  start?: ReactNode
  invalid?: boolean
  disabled?: boolean
  autoFocus?: boolean
  inputRef?: Ref<ComponentRef<typeof TextInput>>
  testID?: string
}

const defaultLabel = (item: unknown): string =>
  typeof item === 'string' ? item : String((item as { label?: unknown } | null)?.label ?? '')

/**
 * A text field that suggests as you type. The list opens under the field and pushes what follows down, so it is never
 * clipped by a scrolling parent. The keyboard stays up while you choose. On the web, the arrow keys move through the
 * list, Enter chooses and Escape closes it.
 */
export function Autocomplete<T>({
  value, onChangeText, suggestions, onSelect, getLabel = defaultLabel, getKey, filter = true, minChars = 1, maxSuggestions = 6,
  loading, emptyText = 'No matches', renderSuggestion, label, placeholder, onSubmitEditing, start, invalid, disabled, autoFocus, inputRef, testID,
}: AutocompleteProps<T>) {
  const { colors } = useTheme()
  const [focused, setFocused] = useState(!!autoFocus)
  const [dismissed, setDismissed] = useState(false)
  const [active, setActive] = useState(-1)
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (blurTimer.current) clearTimeout(blurTimer.current) }, [])

  const query = value.trim()
  const shown = useMemo(
    () => (filter ? filterByText(suggestions, query, getLabel) : suggestions.slice()).slice(0, maxSuggestions),
    // getLabel is usually an inline function; the list depends on the data, not on its identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [suggestions, query, filter, maxSuggestions],
  )
  const open = focused && !dismissed && !disabled && query.length >= minChars
  const nothing = shown.length === 0 && !loading
  useEffect(() => setActive(-1), [query, suggestions])

  const change = (t: string) => {
    setDismissed(false)
    onChangeText(t)
  }
  const choose = (item: T) => {
    setDismissed(true)
    setActive(-1)
    onSelect(item)
  }
  const onKeyPress = (e: TextInputKeyPressEvent) => {
    if (!open) return
    const key = e.nativeEvent.key
    const prevent = () => (e as unknown as { preventDefault?: () => void }).preventDefault?.()
    if (key === 'ArrowDown' && shown.length) { prevent(); setActive((i) => (i + 1) % shown.length) }
    else if (key === 'ArrowUp' && shown.length) { prevent(); setActive((i) => (i <= 0 ? shown.length - 1 : i - 1)) }
    else if (key === 'Escape') { setDismissed(true); setActive(-1) }
  }

  const clear = value.length > 0 && !disabled
  return (
    <View testID={testID}>
      <Input
        ref={inputRef}
        value={value}
        onChangeText={change}
        placeholder={placeholder}
        editable={!disabled}
        invalid={invalid}
        autoFocus={autoFocus}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        accessibilityLabel={label}
        role="combobox"
        accessibilityState={{ expanded: open, disabled: !!disabled }}
        aria-expanded={open}
        aria-autocomplete="list"
        onKeyPress={onKeyPress}
        onSubmitEditing={() => {
          if (open && active >= 0 && shown[active] !== undefined) choose(shown[active])
          else onSubmitEditing?.(value)
        }}
        blurOnSubmit={false}
        onFocus={() => {
          if (blurTimer.current) clearTimeout(blurTimer.current)
          setFocused(true)
        }}
        // A press on a suggestion blurs the field first on the web; wait so the press still lands.
        onBlur={() => { blurTimer.current = setTimeout(() => setFocused(false), 200) }}
        start={start}
        end={
          loading ? <ActivityIndicator size="small" color={colors.subtle} accessibilityLabel="Loading suggestions" />
          : clear ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear" hitSlop={10} onPress={() => change('')}
              style={({ pressed }) => ({ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.tonalActive : colors.tonal })}>
              <CloseGlyph color={colors.muted} size={8} />
            </Pressable>
          ) : undefined
        }
      />
      {open && (shown.length > 0 || (nothing && emptyText !== null)) && (
        <View
          // RN's Role has no listbox; react-native-web passes it through to the page, native ignores it.
          {...({ role: 'listbox' } as object)}
          aria-label={`${label} suggestions`}
          style={{ marginTop: 6, padding: 4, borderRadius: radius.item, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }}
        >
          {shown.map((item, i) => {
            const text = getLabel(item)
            const match = matchRange(text, query)
            const on = i === active
            return (
              <Pressable
                key={getKey ? getKey(item) : `${text}-${i}`}
                role="option"
                aria-selected={on}
                accessibilityState={{ selected: on }}
                accessibilityLabel={text}
                onPress={() => choose(item)}
                onHoverIn={() => setActive(i)}
                style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
                  minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.control,
                  backgroundColor: pressed ? colors.tonal : on || hovered ? colors.hover : 'transparent',
                })}
              >
                {renderSuggestion ? renderSuggestion(item, { active: on, label: text, match }) : <Highlighted text={text} match={match} />}
              </Pressable>
            )
          })}
          {nothing && emptyText !== null && (
            typeof emptyText === 'string' || typeof emptyText === 'number'
              ? <Text size="sm" tone="subtle" style={{ paddingHorizontal: 12, paddingVertical: 10 }}>{emptyText}</Text>
              : emptyText
          )}
        </View>
      )}
      {/* Tells screen readers how many suggestions there are when the list changes. */}
      <Text accessibilityLiveRegion="polite" aria-live="polite" style={{ position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden' }}>
        {open ? (loading ? 'Loading suggestions' : shown.length ? `${shown.length} suggestion${shown.length === 1 ? '' : 's'}` : '') : ''}
      </Text>
    </View>
  )
}

/** A label with the matched part in bold. */
export function Highlighted({ text, match }: { text: string; match: [number, number] | null }) {
  if (!match) return <Text>{text}</Text>
  const [a, b] = match
  return (
    <Text>
      {text.slice(0, a)}
      <Text weight="semibold">{text.slice(a, b)}</Text>
      {text.slice(b)}
    </Text>
  )
}
