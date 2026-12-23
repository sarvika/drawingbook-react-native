import { useState } from 'react'
import { fireEvent, screen, within } from '@testing-library/react-native'
import { renderWithTheme } from '../test/render'
import { Calendar, RangeCalendar, nextRange } from './Calendar'
import { DateInput, DateRangeField, DateTimeInput, HourCycleProvider, TimeInput } from './DateInput'
import {
  addDays, addMonths, daysBetween, daysInMonth, formatDay, formatTime, isDate, isTime, monthGrid, parseTime, rangeText, splitMoment, today, weekday,
} from './dates'

describe('date maths', () => {
  it('knows real dates, month lengths and leap years', () => {
    expect(isDate('2026-02-28')).toBe(true)
    expect(isDate('2026-02-29')).toBe(false)
    expect(isDate('2028-02-29')).toBe(true)
    expect(isDate('2100-02-29')).toBe(false)
    expect(isDate('2000-02-29')).toBe(true)
    expect(isDate('2026-13-01')).toBe(false)
    expect(isDate('2026-1-01')).toBe(false)
    expect(daysInMonth(2026, 4)).toBe(30)
    expect(daysInMonth(2024, 2)).toBe(29)
  })

  it('adds days and months across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    // 29 March 2026 is a daylight-saving change in Europe; UTC counting does not skip or repeat a day.
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30')
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonths('2024-01-31', 1)).toBe('2024-02-29')
    expect(addMonths('2026-11-15', 3)).toBe('2027-02-15')
    expect(addMonths('2026-01-15', -2)).toBe('2025-11-15')
    expect(daysBetween('2026-02-01', '2026-03-01')).toBe(28)
  })

  it('lays a month out in six weeks from Monday or Sunday', () => {
    // 1 March 2026 is a Sunday.
    expect(weekday('2026-03-01')).toBe(0)
    const monday = monthGrid(2026, 3, 1)
    expect(monday).toHaveLength(42)
    expect(monday.slice(0, 7)).toEqual([null, null, null, null, null, null, '2026-03-01'])
    expect(monday.filter(Boolean)).toHaveLength(31)
    const sunday = monthGrid(2026, 3, 0)
    expect(sunday[0]).toBe('2026-03-01')
    expect(sunday[30]).toBe('2026-03-31')
    expect(sunday[31]).toBeNull()
  })

  it('writes days and ranges', () => {
    expect(formatDay('2026-03-03', 'en-GB')).toBe('3 Mar 2026')
    expect(formatDay('2026-03-03', 'en-GB', 'long')).toBe('Tuesday, 3 March 2026')
    expect(formatDay('nope')).toBe('')
    expect(rangeText('2026-03-03', '2026-03-09', 'en-GB')).toBe('3–9 Mar 2026')
    expect(rangeText('2026-02-28', '2026-03-03', 'en-GB')).toBe('28 Feb – 3 Mar 2026')
    expect(rangeText('2025-12-30', '2026-01-02', 'en-GB')).toBe('30 Dec 2025 – 2 Jan 2026')
    expect(rangeText('2026-03-03', '2026-03-03', 'en-GB')).toBe('3 Mar 2026')
  })

  it('reads and writes times as the web package does', () => {
    expect(isTime('23:59')).toBe(true)
    expect(isTime('24:00')).toBe(false)
    expect(formatTime('14:05', 12)).toBe('2:05 PM')
    expect(formatTime('00:30', 12)).toBe('12:30 AM')
    expect(formatTime('12:00', 12)).toBe('12:00 PM')
    expect(formatTime('14:05')).toBe('14:05')
    expect(parseTime('9')).toBe('09:00')
    expect(parseTime('0930')).toBe('09:30')
    expect(parseTime('9.30')).toBe('09:30')
    expect(parseTime('9pm')).toBe('21:00')
    expect(parseTime('9:30 am')).toBe('09:30')
    expect(parseTime('12am')).toBe('00:00')
    expect(parseTime('12 pm')).toBe('12:00')
    expect(parseTime('13pm')).toBeNull()
    expect(parseTime('25')).toBeNull()
    expect(parseTime('9:75')).toBeNull()
    expect(splitMoment('2026-03-03T09:30')).toEqual({ day: '2026-03-03', time: '09:30' })
    expect(splitMoment('')).toEqual({ day: '', time: '' })
  })

  it('starts and finishes a range with taps', () => {
    expect(nextRange('', '', '2026-03-05')).toEqual(['2026-03-05', ''])
    expect(nextRange('2026-03-05', '', '2026-03-09')).toEqual(['2026-03-05', '2026-03-09'])
    expect(nextRange('2026-03-05', '', '2026-03-01')).toEqual(['2026-03-01', ''])
    expect(nextRange('2026-03-05', '2026-03-09', '2026-03-20')).toEqual(['2026-03-20', ''])
    expect(nextRange('2026-03-05', '', '2026-03-05')).toEqual(['2026-03-05', '2026-03-05'])
  })
})

describe('Calendar', () => {
  const day = (name: string) => screen.getByRole('button', { name })

  it('picks a day, moves between months and keeps min and max', async () => {
    const onChange = jest.fn()
    await renderWithTheme(<Calendar value="2026-03-10" onChange={onChange} min="2026-03-05" max="2026-04-20" locale="en-GB" />)
    expect(screen.getByText('March 2026')).toBeTruthy()
    expect(day('Tuesday, 10 March 2026')).toBeSelected()
    expect(day('Wednesday, 4 March 2026')).toBeDisabled()
    await fireEvent.press(day('Thursday, 12 March 2026'))
    expect(onChange).toHaveBeenCalledWith('2026-03-12')
    expect(day('Previous month')).toBeDisabled()
    await fireEvent.press(day('Next month'))
    expect(screen.getByText('April 2026')).toBeTruthy()
    expect(day('Next month')).toBeDisabled()
    expect(day('Tuesday, 21 April 2026')).toBeDisabled()
  })

  it('jumps through the year of months', async () => {
    await renderWithTheme(<Calendar value="2026-03-10" onChange={() => {}} locale="en-GB" />)
    await fireEvent.press(day('March 2026. Choose a month'))
    await fireEvent.press(day('Next year'))
    await fireEvent.press(day('August 2027'))
    expect(screen.getByText('August 2027')).toBeTruthy()
  })

  it('turns off single days and marks today', async () => {
    const t = today()
    await renderWithTheme(<Calendar value="" onChange={() => {}} isDisabled={(d) => d === addDays(t, 1) && d.slice(0, 7) === t.slice(0, 7)} locale="en-GB" />)
    expect(screen.getByRole('button', { name: `${formatDay(t, 'en-GB', 'long')}, today` })).toBeTruthy()
  })

  it('RangeCalendar sets the start, then the end', async () => {
    function Range() {
      const [r, setR] = useState<[string, string]>(['', ''])
      return <RangeCalendar from={r[0] || ''} to={r[1]} onChange={(a, b) => setR([a, b])} locale="en-GB" />
    }
    await renderWithTheme(<Range />)
    // No value: the calendar opens on this month.
    const [y, m] = today().split('-')
    const d = (n: number) => `${y}-${m}-${String(n).padStart(2, '0')}`
    await fireEvent.press(screen.getByRole('button', { name: new RegExp(`^${formatDay(d(3), 'en-GB', 'long')}`) }))
    await fireEvent.press(screen.getByRole('button', { name: new RegExp(`^${formatDay(d(8), 'en-GB', 'long')}`) }))
    expect(screen.getByRole('button', { name: new RegExp(`^${formatDay(d(3), 'en-GB', 'long')}`) })).toBeSelected()
    expect(screen.getByRole('button', { name: new RegExp(`^${formatDay(d(8), 'en-GB', 'long')}`) })).toBeSelected()
    expect(screen.getByRole('button', { name: new RegExp(`^${formatDay(d(5), 'en-GB', 'long')}`) })).not.toBeSelected()
  })
})

describe('DateInput', () => {
  function Due({ onChange }: { onChange?: (v: string) => void }) {
    const [v, setV] = useState('2026-03-10')
    return <DateInput label="Due date" value={v} onChange={(n) => { setV(n); onChange?.(n) }} locale="en-GB" />
  }

  it('shows the day, opens the calendar, picks and clears', async () => {
    const onChange = jest.fn()
    await renderWithTheme(<Due onChange={onChange} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Due date: 10 Mar 2026' }))
    await fireEvent.press(screen.getByRole('button', { name: 'Friday, 20 March 2026' }))
    expect(onChange).toHaveBeenLastCalledWith('2026-03-20')
    expect(screen.getByRole('button', { name: 'Due date: 20 Mar 2026' })).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Due date: 20 Mar 2026' }))
    await fireEvent.press(screen.getByRole('button', { name: 'Clear' }))
    expect(onChange).toHaveBeenLastCalledWith('')
    expect(screen.getByRole('button', { name: 'Due date: Choose a date' })).toBeTruthy()
  })

  it('Today picks today, unless it is out of range', async () => {
    const onChange = jest.fn()
    const { rerender } = await renderWithTheme(<DateInput label="Day" value="" onChange={onChange} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Day: Choose a date' }))
    await fireEvent.press(screen.getByRole('button', { name: 'Today' }))
    expect(onChange).toHaveBeenCalledWith(today())
    await rerender(<DateInput label="Day" value="" onChange={onChange} max="2000-01-01" />)
    await fireEvent.press(screen.getByRole('button', { name: 'Day: Choose a date' }))
    expect(screen.getByRole('button', { name: 'Today' })).toBeDisabled()
  })
})

describe('DateRangeField', () => {
  it('changes only on Apply, and takes presets', async () => {
    const onChange = jest.fn()
    await renderWithTheme(
      <DateRangeField label="Period" from="2026-03-02" to="2026-03-06" onChange={onChange} locale="en-GB"
        presets={[{ label: 'First week of April', range: () => ['2026-04-01', '2026-04-07'] }]} />,
    )
    await fireEvent.press(screen.getByRole('button', { name: 'Period: 2–6 Mar 2026' }))
    await fireEvent.press(screen.getByRole('button', { name: 'Tuesday, 10 March 2026' }))
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled()
    await fireEvent.press(screen.getByRole('button', { name: 'Friday, 13 March 2026' }))
    expect(screen.getByText('10–13 Mar 2026')).toBeTruthy()
    expect(onChange).not.toHaveBeenCalled()
    await fireEvent.press(screen.getByRole('button', { name: 'Apply' }))
    expect(onChange).toHaveBeenCalledWith('2026-03-10', '2026-03-13')

    await fireEvent.press(screen.getByRole('button', { name: 'Period: 2–6 Mar 2026' }))
    await fireEvent.press(screen.getByRole('button', { name: 'First week of April' }))
    await fireEvent.press(screen.getByRole('button', { name: 'Apply' }))
    expect(onChange).toHaveBeenLastCalledWith('2026-04-01', '2026-04-07')
  })
})

describe('TimeInput', () => {
  function Start({ cycle, min, max, onChange }: { cycle?: 12 | 24; min?: string; max?: string; onChange?: (v: string) => void }) {
    const [v, setV] = useState('09:30')
    return <TimeInput label="Start" value={v} onChange={(n) => { setV(n); onChange?.(n) }} hourCycle={cycle} min={min} max={max} step={15} />
  }

  it('keeps the minutes when the hour changes, and closes on a minute', async () => {
    const onChange = jest.fn()
    await renderWithTheme(<Start onChange={onChange} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Start: 09:30' }))
    await fireEvent.press(screen.getByRole('button', { name: '14 hours' }))
    expect(onChange).toHaveBeenLastCalledWith('14:30')
    expect(screen.getByRole('button', { name: '45 minutes' })).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: '45 minutes' }))
    expect(onChange).toHaveBeenLastCalledWith('14:45')
    expect(screen.getByRole('button', { name: 'Start: 14:45' })).toBeTruthy()
  })

  it('shows 12-hour time from the provider, and turns off times out of range', async () => {
    const onChange = jest.fn()
    await renderWithTheme(<HourCycleProvider hourCycle={12}><Start min="09:00" max="17:15" onChange={onChange} /></HourCycleProvider>)
    await fireEvent.press(screen.getByRole('button', { name: 'Start: 9:30 AM' }))
    expect(screen.getByRole('button', { name: '8 AM' })).toBeDisabled()
    // 9:30 PM is past 17:15, so switching to PM changes nothing yet, but shows the afternoon's hours.
    await fireEvent.press(screen.getByRole('radio', { name: 'PM' }))
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: '6 PM' })).toBeDisabled()
    // 5 PM: 17:30 is past 17:15, so the minutes move to the first allowed.
    await fireEvent.press(screen.getByRole('button', { name: '5 PM' }))
    expect(onChange).toHaveBeenLastCalledWith('17:00')
    expect(screen.getByRole('button', { name: '30 minutes' })).toBeDisabled()
  })
})

describe('DateTimeInput', () => {
  it('keeps the time when the day changes, starts a new day at 00:00, and holds min', async () => {
    const onChange = jest.fn()
    function When() {
      const [v, setV] = useState('')
      return <DateTimeInput label="Meeting" value={v} onChange={(n) => { setV(n); onChange(n) }} min="2026-03-10T09:00" locale="en-GB" />
    }
    await renderWithTheme(<When />)
    await fireEvent.press(screen.getByRole('button', { name: 'Meeting: Choose a date and time' }))
    expect(screen.getByText('Pick a day, then the time.')).toBeTruthy()
    // Open on this month: go to March 2026 through the month view.
    await fireEvent.press(screen.getAllByRole('button', { name: /Choose a month$/ })[0]!)
    for (let i = 0; i < 20 && !screen.queryByRole('button', { name: 'March 2026' }); i++) {
      const y = Number(screen.getByRole('button', { name: /Back to the days$/ }).props.accessibilityLabel.slice(0, 4))
      await fireEvent.press(screen.getByRole('button', { name: y > 2026 ? 'Previous year' : 'Next year' }))
    }
    await fireEvent.press(screen.getByRole('button', { name: 'March 2026' }))
    await fireEvent.press(screen.getByRole('button', { name: 'Tuesday, 10 March 2026' }))
    // The first day allowed: 00:00 moves up to the earliest time.
    expect(onChange).toHaveBeenLastCalledWith('2026-03-10T09:00')
    await fireEvent.press(screen.getByRole('button', { name: '15 hours' }))
    expect(onChange).toHaveBeenLastCalledWith('2026-03-10T15:00')
    await fireEvent.press(screen.getByRole('button', { name: 'Thursday, 12 March 2026' }))
    expect(onChange).toHaveBeenLastCalledWith('2026-03-12T15:00')
    expect(within(screen.getByRole('button', { name: /^Meeting:/ })).getByText('12 Mar 2026, 15:00')).toBeTruthy()
  })
})
