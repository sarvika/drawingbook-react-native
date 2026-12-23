import { useEffect, useMemo, useState } from 'react'
import { Pressable, View } from 'react-native'
import { opacity } from '../theme/opacity'
import { useTheme } from '../theme/ThemeProvider'
import { radius } from '../theme/tokens.generated'
import { dayParts, formatDay, isDate, monthGrid, monthLabel, monthName, today, weekday, weekdayNames } from './dates'
import { Text } from './Text'

/** Shared by Calendar and RangeCalendar, and by the pickers that open them. */
export interface CalendarBaseProps {
  /** Earliest day that can be picked, yyyy-MM-dd. */
  min?: string
  /** Latest day that can be picked, yyyy-MM-dd. */
  max?: string
  /** Turns off single days, such as holidays: return true for a day that cannot be picked. */
  isDisabled?: (day: string) => boolean
  /** 1 for Monday (default, as on the web) or 0 for Sunday. */
  weekStart?: 0 | 1
  /** A BCP 47 locale for month and weekday names, such as 'en-IN'. Default the device's. */
  locale?: string
  testID?: string
}

type DayLook = { selected?: boolean; inRange?: boolean; rangeStart?: boolean; rangeEnd?: boolean }

const CELL_MAX = 40
/** The smallest a day cell gets in a narrow space: still a 32pt target. */
const MIN_CELL = 32

/** A chevron for the month arrows, drawn with two borders. */
function Chevron({ color, dir }: { color: string; dir: 'left' | 'right' }) {
  return <View style={{ width: 8, height: 8, borderLeftWidth: 1.75, borderBottomWidth: 1.75, borderColor: color, transform: [{ rotate: dir === 'left' ? '45deg' : '-135deg' }], marginLeft: dir === 'left' ? 3 : -3 }} />
}

function ArrowButton({ dir, label, disabled, onPress }: { dir: 'left' | 'right'; label: string; disabled: boolean; onPress: () => void }) {
  const { colors } = useTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
        width: 36, height: 36, borderRadius: radius.item, alignItems: 'center', justifyContent: 'center',
        backgroundColor: pressed ? colors.tonal : hovered ? colors.hover : 'transparent', opacity: disabled ? opacity.disabled : 1,
      })}
    >
      <Chevron color={colors.ink2} dir={dir} />
    </Pressable>
  )
}

/**
 * A month of days, or a year of months to jump to, with arrows. Both calendars draw their days through this; `look`
 * says how each day is marked.
 */
function MonthView({ start, min, max, isDisabled, weekStart = 1, locale, look, onPick, testID }: CalendarBaseProps & { start: string; look: (day: string) => DayLook; onPick: (day: string) => void }) {
  const { colors } = useTheme()
  const initial = dayParts(isDate(start) ? start : today())
  const [shown, setShown] = useState({ y: initial.y, m: initial.m })
  const [view, setView] = useState<'days' | 'months'>('days')
  // Follow a value set from outside, such as Today or Clear.
  useEffect(() => {
    if (isDate(start)) {
      const p = dayParts(start)
      setShown({ y: p.y, m: p.m })
    }
  }, [start])

  // Cells are 40pt, and shrink to fit a narrower space, such as a sheet on a small phone.
  const [cell, setCell] = useState(CELL_MAX)
  const now = today()
  const cells = useMemo(() => monthGrid(shown.y, shown.m, weekStart), [shown, weekStart])
  const names = useMemo(() => weekdayNames(locale, weekStart), [locale, weekStart])
  const monthKey = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}`
  const minMonth = min?.slice(0, 7)
  const maxMonth = max?.slice(0, 7)
  const move = (n: number) => setShown(({ y, m }) => { const t = y * 12 + m - 1 + n; return { y: Math.floor(t / 12), m: (t % 12) + 1 } })
  const canPrev = view === 'days' ? !minMonth || monthKey(shown.y, shown.m) > minMonth : !min || shown.y > Number(min.slice(0, 4))
  const canNext = view === 'days' ? !maxMonth || monthKey(shown.y, shown.m) < maxMonth : !max || shown.y < Number(max.slice(0, 4))
  const title = view === 'days' ? monthLabel(shown.y, shown.m, locale) : String(shown.y)

  return (
    <View
      testID={testID}
      style={{ alignSelf: 'center', width: '100%', maxWidth: CELL_MAX * 7 }}
      onLayout={(e) => setCell(Math.max(MIN_CELL, Math.min(CELL_MAX, Math.floor(e.nativeEvent.layout.width / 7))))}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
        <ArrowButton dir="left" label={view === 'days' ? 'Previous month' : 'Previous year'} disabled={!canPrev} onPress={() => (view === 'days' ? move(-1) : move(-12))} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={view === 'days' ? `${title}. Choose a month` : `${title}. Back to the days`}
          onPress={() => setView((v) => (v === 'days' ? 'months' : 'days'))}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({ flex: 1, height: 36, borderRadius: radius.item, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.tonal : hovered ? colors.hover : 'transparent' })}
        >
          <Text weight="semibold" accessibilityLiveRegion="polite">{title}</Text>
        </Pressable>
        <ArrowButton dir="right" label={view === 'days' ? 'Next month' : 'Next year'} disabled={!canNext} onPress={() => (view === 'days' ? move(1) : move(12))} />
      </View>

      {view === 'months' ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 }}>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
            const key = monthKey(shown.y, m)
            const off = (!!minMonth && key < minMonth) || (!!maxMonth && key > maxMonth)
            const on = m === shown.m
            return (
              <Pressable
                key={m}
                accessibilityRole="button"
                accessibilityLabel={monthLabel(shown.y, m, locale)}
                accessibilityState={{ selected: on, disabled: off }}
                disabled={off}
                onPress={() => { setShown({ y: shown.y, m }); setView('days') }}
                style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
                  width: `${100 / 3}%`, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius.item,
                  backgroundColor: on ? colors.accentSoft : pressed ? colors.tonal : hovered ? colors.hover : 'transparent', opacity: off ? opacity.disabled : 1,
                })}
              >
                <Text weight={on ? 'semibold' : 'regular'} style={on ? { color: colors.accentInk } : undefined}>{monthName(m, locale, 'short')}</Text>
              </Pressable>
            )
          })}
        </View>
      ) : (
        <>
          <View style={{ flexDirection: 'row' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {names.map((n, i) => {
              const day = (i + weekStart) % 7
              return (
                <View key={n.long} style={{ width: cell, height: 24, alignItems: 'center', justifyContent: 'center' }}>
                  <Text size="xs" weight="medium" style={{ color: day === 0 || day === 6 ? colors.faint : colors.subtle, textTransform: 'uppercase' }}>{n.short}</Text>
                </View>
              )
            })}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {cells.map((day, i) => {
              if (!day) return <View key={`b${i}`} style={{ width: cell, height: cell }} />
              const off = (!!min && day < min) || (!!max && day > max) || !!isDisabled?.(day)
              const l = look(day)
              const end = l.selected || l.rangeStart || l.rangeEnd
              const wd = weekday(day)
              const isToday = day === now
              return (
                <View key={day} style={{ width: cell, height: cell, justifyContent: 'center' }}>
                  {/* The band behind a range: from the middle of the start to the middle of the end. */}
                  {(l.inRange || (l.rangeStart && !l.rangeEnd) || (l.rangeEnd && !l.rangeStart)) && (
                    <View style={{
                      position: 'absolute', top: 2, bottom: 2, backgroundColor: colors.accentSoft,
                      left: l.rangeStart ? cell / 2 : 0, right: l.rangeEnd ? cell / 2 : 0,
                    }} />
                  )}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${formatDay(day, locale, 'long')}${isToday ? ', today' : ''}`}
                    accessibilityState={{ selected: !!end, disabled: off }}
                    disabled={off}
                    onPress={() => onPick(day)}
                    style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
                      width: cell - 4, height: cell - 4, margin: 2, borderRadius: (cell - 4) / 2, alignItems: 'center', justifyContent: 'center',
                      backgroundColor: end ? colors.accent : pressed ? colors.tonal : hovered && !off ? (l.inRange ? colors.accentSoftHover : colors.hover) : 'transparent',
                      borderWidth: isToday && !end ? 1.5 : 0, borderColor: colors.accent,
                      opacity: off ? 0.35 : 1,
                    })}
                  >
                    <Text
                      tabular
                      weight={end || isToday ? 'semibold' : 'regular'}
                      style={{ color: end ? colors.onAccent : l.inRange ? colors.accentInk : isToday ? colors.accent : wd === 0 || wd === 6 ? colors.muted : colors.ink, textDecorationLine: isDisabled?.(day) ? 'line-through' : 'none' }}
                    >
                      {Number(day.slice(8))}
                    </Text>
                  </Pressable>
                </View>
              )
            })}
          </View>
        </>
      )}
    </View>
  )
}

/* Calendar --------------------------------------------------------------------------------------------------------- */

export interface CalendarProps extends CalendarBaseProps {
  /** The picked day, yyyy-MM-dd, or '' for none. */
  value: string
  onChange: (day: string) => void
}

/**
 * A month of days to pick one from, in the page: Monday first (or Sunday), weekends in a softer color, today ringed.
 * The month name switches to a year of months, for jumping far. Days outside min–max, or turned off by isDisabled,
 * cannot be picked. For a date field that opens this in a sheet, use DateInput.
 */
export function Calendar({ value, onChange, ...base }: CalendarProps) {
  return <MonthView {...base} start={value} look={(d) => ({ selected: d === value })} onPick={onChange} />
}

/* RangeCalendar ---------------------------------------------------------------------------------------------------- */

export interface RangeCalendarProps extends CalendarBaseProps {
  /** yyyy-MM-dd or ''. */
  from: string
  /** yyyy-MM-dd or ''. */
  to: string
  onChange: (from: string, to: string) => void
}

/** The next range after a tap: the first tap starts a range, the second ends it; a tap before the start starts again. */
export function nextRange(from: string, to: string, day: string): [string, string] {
  if (!from || to) return [day, '']
  if (day < from) return [day, '']
  return [from, day]
}

/**
 * A month of days to pick a stretch from: tap the first day, then the last; the days between are shaded. A tap after
 * a finished range starts a new one.
 */
export function RangeCalendar({ from, to, onChange, ...base }: RangeCalendarProps) {
  return (
    <MonthView
      {...base}
      start={from || to}
      look={(d) => ({
        rangeStart: d === from,
        rangeEnd: d === to || (d === from && !to),
        inRange: !!from && !!to && d > from && d < to,
      })}
      onPick={(d) => onChange(...nextRange(from, to, d))}
    />
  )
}

