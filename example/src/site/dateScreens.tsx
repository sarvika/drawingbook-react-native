import { useState } from 'react'
import {
  Calendar, DateInput, DateRangeField, DateTimeInput, Field, HourCycleProvider, RangeCalendar, Segmented, Stack, Text, TimeInput,
  addDays, daysBetween, formatDay, rangeText, today, weekday, type HourCycle,
} from '@sarvika/drawingbook-react-native'
import { useDevice } from './device'

/*
 * The app screens of the date and time pages added in phase 4.
 */

/** Weekends and two holidays are closed in the booking demo. */
const HOLIDAYS = new Set([addDays(today(), 5), addDays(today(), 12)])
const closed = (d: string) => weekday(d) === 0 || weekday(d) === 6 || HOLIDAYS.has(d)

export function CalendarScreen() {
  const [day, setDay] = useState(addDays(today(), 2))
  const [weekStart, setWeekStart] = useState<'1' | '0'>('1')
  return (
    <Stack gap={4} style={{ paddingTop: 8 }}>
      <Segmented label="Week starts on" size="sm" value={weekStart} onChange={setWeekStart} options={[{ value: '1', label: 'Monday' }, { value: '0', label: 'Sunday' }]} />
      <Calendar value={day} onChange={setDay} min={today()} max={addDays(today(), 90)} isDisabled={closed} weekStart={weekStart === '1' ? 1 : 0} />
      <Text size="sm" tone="muted" align="center">{closed(day) ? 'Closed that day' : `Booked for ${formatDay(day, undefined, 'long')}`}</Text>
    </Stack>
  )
}

export function RangeCalendarScreen() {
  const [range, setRange] = useState<[string, string]>([addDays(today(), 3), addDays(today(), 7)])
  const nights = range[0] && range[1] ? daysBetween(range[0], range[1]) : 0
  return (
    <Stack gap={4} style={{ paddingTop: 8 }}>
      <RangeCalendar from={range[0]} to={range[1]} onChange={(a, b) => setRange([a, b])} min={today()} />
      <Text size="sm" tone="muted" align="center">
        {range[1] ? `${rangeText(range[0], range[1])} · ${nights} night${nights === 1 ? '' : 's'}` : range[0] ? 'Now tap the last day' : 'Tap the first day'}
      </Text>
    </Stack>
  )
}

export function DateFieldScreen() {
  const { presentation } = useDevice()
  const [issued, setIssued] = useState(today())
  const [due, setDue] = useState('')
  const [period, setPeriod] = useState<[string, string]>(['', ''])
  const t = today()
  return (
    <Stack gap={5} style={{ paddingTop: 8 }}>
      <Field label="Issued">
        <DateInput label="Issued" value={issued} onChange={setIssued} presentation={presentation} />
      </Field>
      <Field label="Due" hint={due ? undefined : 'On or after the issue date.'} error={due && issued && due < issued ? 'The due date is before the issue date.' : undefined}>
        <DateInput label="Due" value={due} onChange={setDue} min={issued || undefined} presentation={presentation} />
      </Field>
      <Field label="Billing period">
        <DateRangeField
          label="Billing period" from={period[0]} to={period[1]} onChange={(a, b) => setPeriod([a, b])} presentation={presentation}
          presets={[
            { label: 'Last 7 days', range: () => [addDays(t, -6), t] },
            { label: 'Last 30 days', range: () => [addDays(t, -29), t] },
            { label: 'This month', range: () => [`${t.slice(0, 8)}01`, t] },
          ]}
        />
      </Field>
    </Stack>
  )
}

export function TimeFieldScreen() {
  const { presentation } = useDevice()
  const [cycle, setCycle] = useState<'24' | '12'>('24')
  const [start, setStart] = useState('09:30')
  const [end, setEnd] = useState('')
  const [meeting, setMeeting] = useState('')
  return (
    <HourCycleProvider hourCycle={Number(cycle) as HourCycle}>
      <Stack gap={5} style={{ paddingTop: 8 }}>
        <Segmented label="Clock" size="sm" value={cycle} onChange={setCycle} options={[{ value: '24', label: '24-hour' }, { value: '12', label: '12-hour' }]} />
        <Stack direction="row" gap={3}>
          <Stack grow><Field label="Start"><TimeInput label="Start" value={start} onChange={setStart} step={15} presentation={presentation} /></Field></Stack>
          <Stack grow><Field label="End"><TimeInput label="End" value={end} onChange={setEnd} min={start || undefined} step={15} presentation={presentation} /></Field></Stack>
        </Stack>
        <Field label="Meeting" hint="From tomorrow, office hours only on the first day.">
          <DateTimeInput label="Meeting" value={meeting} onChange={setMeeting} min={`${addDays(today(), 1)}T09:00`} step={15} presentation={presentation} />
        </Field>
      </Stack>
    </HourCycleProvider>
  )
}
