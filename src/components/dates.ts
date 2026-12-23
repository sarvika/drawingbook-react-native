/*
 * Date and time maths for the calendar and the pickers. Values are strings, as on the web package and in
 * <input type="date">: a day is yyyy-MM-dd, a time HH:mm (24-hour), a moment yyyy-MM-ddTHH:mm. Days are counted in
 * UTC internally, so a day never shifts with the device's time zone or a daylight-saving change.
 */

/** A real calendar date written yyyy-MM-dd (2026-02-30 is not one). */
export function isDate(s: string | null | undefined): s is string {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const [y, m, d] = s.split('-').map(Number) as [number, number, number]
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m)
}

const pad = (n: number, w = 2) => String(n).padStart(w, '0')

/** yyyy-MM-dd of a year, a month (1–12) and a day. */
export function isoDay(y: number, m: number, d: number): string {
  return `${pad(y, 4)}-${pad(m)}-${pad(d)}`
}

/** Year, month (1–12) and day of a yyyy-MM-dd day. */
export function dayParts(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number]
  return { y, m, d }
}

/** yyyy-MM-dd of a Date, in the device's time zone: the day the person sees on their clock. */
export function isoDate(date: Date): string {
  return isoDay(date.getFullYear(), date.getMonth() + 1, date.getDate())
}

/** Today, yyyy-MM-dd, in the device's time zone. */
export const today = (): string => isoDate(new Date())

export function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

const utc = (iso: string) => {
  const { y, m, d } = dayParts(iso)
  return Date.UTC(y, m - 1, d)
}
const fromUtc = (ms: number) => {
  const t = new Date(ms)
  return isoDay(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate())
}

export function addDays(iso: string, n: number): string {
  return fromUtc(utc(iso) + n * 86400000)
}

/** The same day n months on, kept within the month: 31 Jan + 1 month is 28 or 29 Feb. */
export function addMonths(iso: string, n: number): string {
  const { y, m, d } = dayParts(iso)
  const total = y * 12 + (m - 1) + n
  const ny = Math.floor(total / 12)
  const nm = (total % 12) + 1
  return isoDay(ny, nm, Math.min(d, daysInMonth(ny, nm)))
}

/** Days from a to b: positive when b is later. */
export const daysBetween = (a: string, b: string): number => Math.round((utc(b) - utc(a)) / 86400000)

/** Day of the week, 0 for Sunday to 6 for Saturday. */
export const weekday = (iso: string): number => new Date(utc(iso)).getUTCDay()

/** Whether a day is within min–max (either may be left out). yyyy-MM-dd strings compare as text. */
export const dayInRange = (iso: string, min?: string, max?: string): boolean => (!min || iso >= min) && (!max || iso <= max)

/** Cells a month grid always has (six weeks), so every month has the same height. */
export const CALENDAR_CELLS = 42

/**
 * The 42 cells of a month's grid, six weeks from the week the 1st falls in. Cells outside the month are null.
 * `weekStart` is 1 for Monday (the default, as on the web) or 0 for Sunday.
 */
export function monthGrid(year: number, month: number, weekStart: 0 | 1 = 1): (string | null)[] {
  const first = isoDay(year, month, 1)
  const lead = (weekday(first) - weekStart + 7) % 7
  const days = daysInMonth(year, month)
  return Array.from({ length: CALENDAR_CELLS }, (_, i) => {
    const d = i - lead + 1
    return d >= 1 && d <= days ? isoDay(year, month, d) : null
  })
}

/** Weekday names from `weekStart`, short and long, in the locale: ["Mo", …] and ["Monday", …]. */
export function weekdayNames(locale?: string, weekStart: 0 | 1 = 1): { short: string; long: string }[] {
  // 2024-01-07 was a Sunday.
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(Date.UTC(2024, 0, 7 + ((i + weekStart) % 7)))
    const long = format(date, locale, { weekday: 'long', timeZone: 'UTC' }, ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][date.getUTCDay()]!)
    const narrow = format(date, locale, { weekday: 'short', timeZone: 'UTC' }, long.slice(0, 3))
    return { short: narrow.replace(/\.$/, '').slice(0, 2), long }
  })
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** Intl when the engine has it (Hermes does, from React Native 0.70), plain English when it does not. */
function format(date: Date, locale: string | undefined, options: Intl.DateTimeFormatOptions, fallback: string): string {
  try {
    return new Intl.DateTimeFormat(locale, options).format(date)
  } catch {
    return fallback
  }
}

/** The month's name in the locale. */
export function monthName(month: number, locale?: string, style: 'long' | 'short' = 'long'): string {
  const name = MONTHS[month - 1]!
  return format(new Date(Date.UTC(2024, month - 1, 1)), locale, { month: style, timeZone: 'UTC' }, style === 'short' ? name.slice(0, 3) : name)
}

/** "March 2026" in the locale. */
export function monthLabel(year: number, month: number, locale?: string): string {
  return format(new Date(Date.UTC(year, month - 1, 1)), locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }, `${MONTHS[month - 1]} ${year}`)
}

/** A day as text in the locale: "3 Mar 2026" by default; `long` adds the weekday, for screen readers. */
export function formatDay(iso: string, locale?: string, style: 'short' | 'medium' | 'long' = 'medium'): string {
  if (!isDate(iso)) return ''
  const { y, m, d } = dayParts(iso)
  const date = new Date(Date.UTC(y, m - 1, d))
  const options: Intl.DateTimeFormatOptions =
    style === 'long' ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }
    : style === 'short' ? { day: 'numeric', month: 'short', timeZone: 'UTC' }
    : { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }
  return format(date, locale, options, style === 'short' ? `${d} ${MONTHS[m - 1]!.slice(0, 3)}` : `${d} ${MONTHS[m - 1]!.slice(0, 3)} ${y}`)
}

/** Two days as one stretch: "3–9 Mar 2026", "28 Feb – 3 Mar 2026", "30 Dec 2025 – 2 Jan 2026". English order. */
export function rangeText(from: string, to: string, locale?: string): string {
  if (!isDate(from)) return ''
  if (!isDate(to)) return `${formatDay(from, locale)} –`
  const a = dayParts(from)
  const b = dayParts(to)
  if (from === to) return formatDay(from, locale)
  if (locale && !locale.startsWith('en')) return `${formatDay(from, locale)} – ${formatDay(to, locale)}`
  const mon = (m: number) => monthName(m, locale, 'short')
  if (a.y === b.y && a.m === b.m) return `${a.d}–${b.d} ${mon(a.m)} ${a.y}`
  if (a.y === b.y) return `${a.d} ${mon(a.m)} – ${b.d} ${mon(b.m)} ${a.y}`
  return `${formatDay(from, locale)} – ${formatDay(to, locale)}`
}

/* Time ------------------------------------------------------------------------------------------------------------- */

/** 24-hour time (14:30) or 12-hour time with AM and PM (2:30 PM). Values are 24-hour either way. */
export type HourCycle = 12 | 24

/** A real HH:mm time, 00:00 to 23:59. */
export const isTime = (s: string | null | undefined): s is string => !!s && /^([01]\d|2[0-3]):[0-5]\d$/.test(s)

/** Minutes since midnight of an HH:mm time. */
export function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number) as [number, number]
  return h * 60 + m
}

/** HH:mm of a count of minutes since midnight, wrapped into one day. */
export function fromMinutes(minutes: number): string {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
}

/** The time now, HH:mm, in the device's time zone. */
export const nowTime = (): string => fromMinutes(new Date().getHours() * 60 + new Date().getMinutes())

/** An HH:mm time as shown in an hour cycle: 14:30, or 2:30 PM. */
export function formatTime(time: string, cycle: HourCycle = 24): string {
  if (!isTime(time)) return ''
  if (cycle === 24) return time
  const [h, m] = time.split(':').map(Number) as [number, number]
  return `${h % 12 === 0 ? 12 : h % 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`
}

/** Whether a time is within min–max (each HH:mm; either may be left out). */
export const timeInRange = (time: string, min?: string, max?: string): boolean => (!min || time >= min) && (!max || time <= max)

/**
 * A typed time as HH:mm, or null. Takes 24-hour and 12-hour forms: 9, 0930, 9:30, 9.30, 14:05, 9pm, 9:30 am,
 * 12am (00:00) and 12 pm (12:00), as the web package does.
 */
export function parseTime(text: string): string | null {
  const t = text.trim().toLowerCase().replace(/\s+/g, '')
  const match = /^(\d{1,2})(?:[:.]?(\d{2}))?(am|pm|a|p)?$/.exec(t)
  if (!match) return null
  let h = Number(match[1])
  const m = match[2] === undefined ? 0 : Number(match[2])
  const half = match[3]?.[0]
  if (m > 59) return null
  if (half) {
    if (h < 1 || h > 12) return null
    h = (h % 12) + (half === 'p' ? 12 : 0)
  } else if (h > 23) return null
  return `${pad(h)}:${pad(m)}`
}

/** The day and the time of a yyyy-MM-ddTHH:mm moment; either is '' when missing. */
export function splitMoment(value: string): { day: string; time: string } {
  const [day = '', time = ''] = value.split('T')
  return { day: isDate(day) ? day : '', time: isTime(time.slice(0, 5)) ? time.slice(0, 5) : '' }
}
