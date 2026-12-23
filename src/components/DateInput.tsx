import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import { opacity } from '../theme/opacity'
import { useTheme } from '../theme/ThemeProvider'
import { radius } from '../theme/tokens.generated'
import { Button } from './Button'
import { Calendar, RangeCalendar, type CalendarBaseProps } from './Calendar'
import { dayInRange, formatDay, formatTime, fromMinutes, isDate, isTime, rangeText, splitMoment, timeInRange, today, toMinutes, type HourCycle } from './dates'
import { BottomSheet } from './Overlay'
import type { OverlayPresentation } from './OverlayHost'
import { Segmented } from './Segmented'
import { OpenButton } from './Select'
import { Stack } from './Stack'
import { Text } from './Text'

/* Hour cycle ------------------------------------------------------------------------------------------------------- */

const HourCycleContext = createContext<HourCycle | null>(null)

/** Sets the hour cycle of every time control inside it that does not set its own `hourCycle`. Without it, 24. */
export function HourCycleProvider({ hourCycle, children }: { hourCycle: HourCycle; children: ReactNode }) {
  return <HourCycleContext.Provider value={hourCycle}>{children}</HourCycleContext.Provider>
}

/** The hour cycle a control uses: its own, or else the provider's, or else 24. */
export function useHourCycle(own?: HourCycle): HourCycle {
  const provided = useContext(HourCycleContext)
  return own ?? provided ?? 24
}

/* Glyphs ----------------------------------------------------------------------------------------------------------- */

function CalendarGlyph({ color }: { color: string }) {
  return (
    <View style={{ width: 16, height: 16, borderRadius: 3, borderWidth: 1.5, borderColor: color, borderTopWidth: 4 }}>
      <View style={{ position: 'absolute', top: -7, left: 3, width: 1.5, height: 4, backgroundColor: color }} />
      <View style={{ position: 'absolute', top: -7, right: 3, width: 1.5, height: 4, backgroundColor: color }} />
    </View>
  )
}

function ClockGlyph({ color }: { color: string }) {
  return (
    <View style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: color }}>
      <View style={{ position: 'absolute', left: 5.75, top: 2.5, width: 1.5, height: 5, backgroundColor: color }} />
      <View style={{ position: 'absolute', left: 5.75, top: 6, width: 4, height: 1.5, backgroundColor: color }} />
    </View>
  )
}

/* Shared props ----------------------------------------------------------------------------------------------------- */

interface FieldBase {
  /** Names the field for screen readers and titles the sheet. */
  label: string
  placeholder?: string
  invalid?: boolean
  disabled?: boolean
  /** Where the sheet opens: 'modal' (default) over the whole window, 'inline' inside the nearest OverlayHost. */
  presentation?: OverlayPresentation
  testID?: string
}

/* DateInput -------------------------------------------------------------------------------------------------------- */

export interface DateInputProps extends FieldBase, Omit<CalendarBaseProps, 'testID'> {
  /** yyyy-MM-dd, or '' for no date. The same value as <input type="date"> and the web DateInput. */
  value: string
  /** Called with yyyy-MM-dd, or '' after Clear. */
  onChange: (value: string) => void
  /** How the day shows on the field. Default "3 Mar 2026" in the locale. */
  format?: (day: string) => string
  /** A Clear button in the sheet. Default true. */
  clearable?: boolean
}

/**
 * A date field: a press opens a month calendar in a bottom sheet, and picking a day applies it and closes the sheet.
 * Today and Clear sit under the calendar.
 */
export function DateInput({ value, onChange, label, placeholder = 'Choose a date', format, clearable = true, invalid, disabled, presentation, testID, ...calendar }: DateInputProps) {
  const { colors } = useTheme()
  const [open, setOpen] = useState(false)
  const day = isDate(value) ? value : ''
  const now = today()
  const canToday = dayInRange(now, calendar.min, calendar.max) && !calendar.isDisabled?.(now)
  const pick = (d: string) => {
    onChange(d)
    setOpen(false)
  }
  return (
    <>
      <OpenButton testID={testID} label={label} text={day ? (format ? format(day) : formatDay(day, calendar.locale)) : null} placeholder={placeholder} open={open} invalid={invalid} disabled={disabled} onPress={() => setOpen(true)} end={<CalendarGlyph color={colors.subtle} />} />
      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        title={label}
        presentation={presentation}
        footer={
          <>
            {clearable && day !== '' && <Button variant="ghost" onPress={() => pick('')}>Clear</Button>}
            <View style={{ flex: 1 }} />
            <Button variant="secondary" disabled={!canToday} onPress={() => pick(now)}>Today</Button>
          </>
        }
      >
        <Calendar value={day} onChange={pick} {...calendar} />
      </BottomSheet>
    </>
  )
}

/* DateRangeField --------------------------------------------------------------------------------------------------- */

export interface DateRangePreset {
  label: string
  /** The range, worked out when the sheet opens: `() => [from, to]`. */
  range: () => [string, string]
}

export interface DateRangeFieldProps extends FieldBase, Omit<CalendarBaseProps, 'testID'> {
  /** yyyy-MM-dd, or ''. */
  from: string
  /** yyyy-MM-dd, or ''. */
  to: string
  /** Called on Apply with both days. */
  onChange: (from: string, to: string) => void
  /** Quick choices over the calendar, such as "Last 7 days". */
  presets?: readonly DateRangePreset[]
}

/**
 * A start and an end day as one field. The sheet holds a range calendar: tap the first day, then the last. Nothing
 * changes until Apply, as on the web.
 */
export function DateRangeField({ from, to, onChange, label, placeholder = 'Choose dates', presets, invalid, disabled, presentation, testID, ...calendar }: DateRangeFieldProps) {
  const { colors } = useTheme()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<[string, string]>([from, to])
  const show = () => {
    setDraft([isDate(from) ? from : '', isDate(to) ? to : ''])
    setOpen(true)
  }
  const ready = isDate(draft[0]) && isDate(draft[1])
  const text = isDate(from) && isDate(to) ? rangeText(from, to, calendar.locale) : null
  return (
    <>
      <OpenButton testID={testID} label={label} text={text} placeholder={placeholder} open={open} invalid={invalid} disabled={disabled} onPress={show} end={<CalendarGlyph color={colors.subtle} />} />
      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        title={label}
        presentation={presentation}
        footer={
          <>
            <Text size="sm" tone="subtle" tabular style={{ flex: 1, alignSelf: 'center' }} accessibilityLiveRegion="polite">
              {draft[0] ? (draft[1] ? rangeText(draft[0], draft[1], calendar.locale) : `${formatDay(draft[0], calendar.locale)} – pick the last day`) : 'Pick the first day'}
            </Text>
            <Button variant="ghost" onPress={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" disabled={!ready} onPress={() => { onChange(draft[0], draft[1]); setOpen(false) }}>Apply</Button>
          </>
        }
      >
        {presets && presets.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {presets.map((p) => {
              const [a, b] = p.range()
              const on = a === draft[0] && b === draft[1]
              return (
                <Pressable
                  key={p.label}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => setDraft([a, b])}
                  style={({ pressed }) => ({
                    height: 32, paddingHorizontal: 12, borderRadius: radius.pill, justifyContent: 'center', borderWidth: 1,
                    borderColor: on ? colors.accentSoftActive : colors.line, backgroundColor: on ? colors.accentSoft : pressed ? colors.hover : colors.surface,
                  })}
                >
                  <Text size="sm" weight="medium" style={{ color: on ? colors.accentInk : colors.ink2 }}>{p.label}</Text>
                </Pressable>
              )
            })}
          </View>
        )}
        <RangeCalendar from={draft[0]} to={draft[1]} onChange={(a, b) => setDraft([a, b])} {...calendar} />
      </BottomSheet>
    </>
  )
}

/* Time grids ------------------------------------------------------------------------------------------------------- */

export interface TimeGridsProps {
  /** HH:mm, or '' for none. */
  value: string
  /** Called with the new time and the grid it was picked in. */
  onPick: (value: string, part: 'hour' | 'minute') => void
  hourCycle?: HourCycle
  /** Minutes between the minute marks: 1, 5 (default), 10, 15 or 30. */
  step?: 1 | 5 | 10 | 15 | 30
  min?: string
  max?: string
}

/** The first minute of an hour within min–max, or null when the whole hour is out. */
function firstMinute(h: number, step: number, min?: string, max?: string): number | null {
  for (let m = 0; m < 60; m += step) if (timeInRange(fromMinutes(h * 60 + m), min, max)) return m
  return null
}

/**
 * Every hour and the minute marks as grids of buttons, all in view at once. A pick keeps the other part of the time,
 * moved into min–max when needed; times outside min–max cannot be picked.
 */
export function TimeGrids({ value, onPick, hourCycle, step = 5, min, max }: TimeGridsProps) {
  const { colors } = useTheme()
  const cycle = useHourCycle(hourCycle)
  const t = isTime(value) ? toMinutes(value) : null
  const h = t === null ? null : Math.floor(t / 60)
  const m = t === null ? null : t % 60
  // Which half of the day the hour grid shows. It follows the time, and can be switched to look at the other half
  // even when the same time there is out of range, so its allowed hours can still be picked.
  const [half, setHalf] = useState<'am' | 'pm'>(h !== null && h >= 12 ? 'pm' : 'am')
  useEffect(() => { if (h !== null) setHalf(h >= 12 ? 'pm' : 'am') }, [h])
  const hours = cycle === 24 ? Array.from({ length: 24 }, (_, i) => i) : Array.from({ length: 12 }, (_, i) => (i === 0 ? 12 : i))
  const to24 = (hh: number) => (cycle === 24 ? hh : (hh % 12) + (half === 'pm' ? 12 : 0))
  const pickHour = (hh: number) => {
    const first = firstMinute(hh, step, min, max)
    if (first === null) return
    const keep = m !== null && timeInRange(fromMinutes(hh * 60 + m), min, max) ? m : first
    onPick(fromMinutes(hh * 60 + keep), 'hour')
  }
  const cell = (key: string | number, text: string, on: boolean, off: boolean, onPress: () => void, a11y: string, width: `${number}%`) => (
    <Pressable
      key={key}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ selected: on, disabled: off }}
      disabled={off}
      onPress={onPress}
      style={{ width, height: 40, padding: 2, opacity: off ? 0.35 : 1 }}
    >
      {({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => (
        <View style={{ flex: 1, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.accent : pressed ? colors.tonal : hovered ? colors.hover : colors.panel }}>
          <Text tabular weight={on ? 'semibold' : 'regular'} style={{ color: on ? colors.onAccent : colors.ink }}>{text}</Text>
        </View>
      )}
    </Pressable>
  )
  return (
    <Stack gap={4}>
      <Stack gap={2}>
        <Stack direction="row" align="center" justify="space-between">
          <Text size="sm" weight="medium" tone="ink-2">Hour</Text>
          {cycle === 12 && (
            <Segmented size="sm" label="AM or PM" value={half} options={[{ value: 'am', label: 'AM' }, { value: 'pm', label: 'PM' }]}
              onChange={(next) => {
                setHalf(next)
                if (h !== null) {
                  const hh = (h % 12) + (next === 'pm' ? 12 : 0)
                  const keep = m !== null && timeInRange(fromMinutes(hh * 60 + m), min, max) ? m : firstMinute(hh, step, min, max)
                  if (keep !== null) onPick(fromMinutes(hh * 60 + keep), 'hour')
                }
              }} />
          )}
        </Stack>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -2 }}>
          {hours.map((hh) => {
            const h24 = to24(hh)
            return cell(`h${hh}`, cycle === 24 ? String(hh).padStart(2, '0') : String(hh), h === h24, firstMinute(h24, step, min, max) === null, () => pickHour(h24),
              cycle === 24 ? `${hh} hours` : `${hh} ${half.toUpperCase()}`, `${100 / 6}%`)
          })}
        </View>
      </Stack>
      <Stack gap={2}>
        <Text size="sm" weight="medium" tone="ink-2">Minute</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -2 }}>
          {Array.from({ length: 60 / step }, (_, i) => i * step).map((mm) => {
            // With no hour picked yet, a minute goes with the first hour that can be picked.
            const base = h ?? (Array.from({ length: 24 }, (_, i) => i).find((x) => firstMinute(x, step, min, max) !== null) ?? 0)
            const off = !timeInRange(fromMinutes(base * 60 + mm), min, max)
            return cell(`m${mm}`, `:${String(mm).padStart(2, '0')}`, m === mm, off, () => onPick(fromMinutes(base * 60 + mm), 'minute'), `${mm} minutes`, `${100 / 6}%`)
          })}
        </View>
      </Stack>
    </Stack>
  )
}

/* TimeInput -------------------------------------------------------------------------------------------------------- */

export interface TimeInputProps extends FieldBase {
  /** HH:mm in 24-hour time, or '' for no time. The same value as <input type="time"> and the web TimeInput. */
  value: string
  /** Called with HH:mm, or '' after Clear. */
  onChange: (value: string) => void
  /** Earliest time, HH:mm. */
  min?: string
  /** Latest time, HH:mm. */
  max?: string
  /** Minutes between the minute marks. Default 5. */
  step?: 1 | 5 | 10 | 15 | 30
  /** 24-hour or 12-hour; by default the HourCycleProvider's, or 24. */
  hourCycle?: HourCycle
  clearable?: boolean
}

/**
 * A time field: a press opens every hour and the minute marks in a sheet. Each pick applies at once; picking a minute
 * closes the sheet, as on the web.
 */
export function TimeInput({ value, onChange, min, max, step = 5, hourCycle, label, placeholder = 'Choose a time', clearable = true, invalid, disabled, presentation, testID }: TimeInputProps) {
  const { colors } = useTheme()
  const cycle = useHourCycle(hourCycle)
  const [open, setOpen] = useState(false)
  const time = isTime(value) ? value : ''
  return (
    <>
      <OpenButton testID={testID} label={label} text={time ? formatTime(time, cycle) : null} placeholder={placeholder} open={open} invalid={invalid} disabled={disabled} onPress={() => setOpen(true)} end={<ClockGlyph color={colors.subtle} />} />
      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        title={label}
        presentation={presentation}
        footer={
          <>
            {clearable && time !== '' && <Button variant="ghost" onPress={() => { onChange(''); setOpen(false) }}>Clear</Button>}
            <View style={{ flex: 1 }} />
            <Button variant="primary" onPress={() => setOpen(false)}>Done</Button>
          </>
        }
      >
        <Text size="lg" weight="semibold" tabular accessibilityLiveRegion="polite" style={{ marginBottom: 12, opacity: time ? 1 : opacity.disabled }}>
          {time ? formatTime(time, cycle) : '--:--'}
        </Text>
        <TimeGrids value={time} hourCycle={cycle} step={step} min={min} max={max} onPick={(t, part) => { onChange(t); if (part === 'minute') setOpen(false) }} />
      </BottomSheet>
    </>
  )
}

/* DateTimeInput ---------------------------------------------------------------------------------------------------- */

export interface DateTimeInputProps extends FieldBase, Omit<CalendarBaseProps, 'testID' | 'min' | 'max'> {
  /** yyyy-MM-ddTHH:mm, or '' for none. The same value as <input type="datetime-local">. */
  value: string
  /** Called with yyyy-MM-ddTHH:mm, or '' after Clear. */
  onChange: (value: string) => void
  /** Earliest moment, yyyy-MM-ddTHH:mm. */
  min?: string
  /** Latest moment, yyyy-MM-ddTHH:mm. */
  max?: string
  step?: 1 | 5 | 10 | 15 | 30
  hourCycle?: HourCycle
  clearable?: boolean
}

/**
 * A day and a time as one field. The sheet has the month calendar with the hours and minutes under it. Picking a day
 * keeps the time; picking a minute closes the sheet. Without a time, a day starts at 00:00, as on the web.
 */
export function DateTimeInput({ value, onChange, min, max, step = 5, hourCycle, label, placeholder = 'Choose a date and time', clearable = true, invalid, disabled, presentation, testID, ...calendar }: DateTimeInputProps) {
  const { colors } = useTheme()
  const cycle = useHourCycle(hourCycle)
  const [open, setOpen] = useState(false)
  const { day, time } = splitMoment(value)
  const lo = min ? splitMoment(min) : null
  const hi = max ? splitMoment(max) : null
  // The time limits apply only on the first and the last day.
  const tMin = lo && day === lo.day ? lo.time : undefined
  const tMax = hi && day === hi.day ? hi.time : undefined
  const set = (d: string, t: string) => onChange(d ? `${d}T${t || '00:00'}` : '')
  const text = day ? `${formatDay(day, calendar.locale)}, ${formatTime(time || '00:00', cycle)}` : null
  return (
    <>
      <OpenButton testID={testID} label={label} text={text} placeholder={placeholder} open={open} invalid={invalid} disabled={disabled} onPress={() => setOpen(true)} end={<CalendarGlyph color={colors.subtle} />} />
      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        title={label}
        presentation={presentation}
        footer={
          <>
            {clearable && day !== '' && <Button variant="ghost" onPress={() => { onChange(''); setOpen(false) }}>Clear</Button>}
            <View style={{ flex: 1 }} />
            <Button variant="primary" onPress={() => setOpen(false)}>Done</Button>
          </>
        }
      >
        <Stack gap={5}>
          <Calendar
            value={day}
            min={lo?.day || undefined}
            max={hi?.day || undefined}
            onChange={(d) => {
              let t = time || '00:00'
              if (lo && d === lo.day && lo.time && t < lo.time) t = lo.time
              if (hi && d === hi.day && hi.time && t > hi.time) t = hi.time
              set(d, t)
            }}
            {...calendar}
          />
          {day !== '' && (
            <TimeGrids value={time || '00:00'} hourCycle={cycle} step={step} min={tMin} max={tMax} onPick={(t, part) => { set(day, t); if (part === 'minute') setOpen(false) }} />
          )}
          {day === '' && <Text size="sm" tone="subtle" align="center">Pick a day, then the time.</Text>}
        </Stack>
      </BottomSheet>
    </>
  )
}
