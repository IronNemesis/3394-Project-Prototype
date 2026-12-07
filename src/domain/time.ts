export const MIN = 60_000
export const HOUR = 60 * MIN
export const DAY = 24 * HOUR

export function startOfDay(ts: number): number {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function addDays(ts: number, n: number): number {
  const d = new Date(ts)
  d.setDate(d.getDate() + n)
  return d.getTime()
}

/** Weeks start on Monday. */
export function startOfWeek(ts: number): number {
  const d = new Date(startOfDay(ts))
  const dow = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - dow)
  return d.getTime()
}

export function startOfMonth(ts: number): number {
  const d = new Date(startOfDay(ts))
  d.setDate(1)
  return d.getTime()
}

export function dayKey(ts: number): string {
  const d = new Date(ts)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export function fromDayKey(key: string): number {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d).getTime()
}

/** Minutes after midnight for an "HH:MM" string. */
export function hmToMin(hm: string): number {
  const [h, m] = hm.split(':').map(Number)
  return h * 60 + m
}

export function minOfDay(ts: number): number {
  const d = new Date(ts)
  return d.getHours() * 60 + d.getMinutes()
}

export function combine(dateKey: string, hm: string): number {
  return fromDayKey(dateKey) + hmToMin(hm) * MIN
}

export function toHM(ts: number): string {
  const d = new Date(ts)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const fTime = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })
const fDate = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
const fDateLong = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
const fMonth = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' })

export const fmtTime = (ts: number) => fTime.format(ts)
export const fmtDate = (ts: number) => fDate.format(ts)
export const fmtDateLong = (ts: number) => fDateLong.format(ts)
export const fmtMonth = (ts: number) => fMonth.format(ts)
export const fmtDateTime = (ts: number) => `${fDate.format(ts)}, ${fTime.format(ts)}`
export const fmtRange = (a: number, b: number) => `${fTime.format(a)} – ${fTime.format(b)}`

/** "3h 20m", "2d 4h", "45m" */
export function fmtDuration(ms: number): string {
  const neg = ms < 0
  let m = Math.round(Math.abs(ms) / MIN)
  const d = Math.floor(m / 1440)
  m -= d * 1440
  const h = Math.floor(m / 60)
  m -= h * 60
  let s: string
  if (d > 0) s = `${d}d ${h}h`
  else if (h > 0) s = `${h}h ${m}m`
  else s = `${m}m`
  return neg ? `-${s}` : s
}

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
