/**
 * Time zones for event sessions, as production lists them: "City (GMT +hh:mm)",
 * west to east. The label is the stored value, as in the calendar mock items.
 * Offsets are standard time; the prototype does not apply daylight saving.
 */
const ZONES: [string, string][] = [
  ['Midway Island, Samoa', '-11:00'],
  ['Hawaii', '-10:00'],
  ['Alaska', '-09:00'],
  ['Pacific Time (US and Canada)', '-08:00'],
  ['Mountain Time (US and Canada)', '-07:00'],
  ['Central Time (US and Canada)', '-06:00'],
  ['Mexico City', '-06:00'],
  ['Eastern Time (US and Canada)', '-05:00'],
  ['Bogota, Lima', '-05:00'],
  ['Atlantic Time (Canada)', '-04:00'],
  ['Caracas', '-04:00'],
  ['Brasilia', '-03:00'],
  ['Buenos Aires', '-03:00'],
  ['Mid-Atlantic', '-02:00'],
  ['Azores', '-01:00'],
  ['Cape Verde Islands', '-01:00'],
  ['Universal Time UTC', '+00:00'],
  ['Greenwich Mean Time', '+00:00'],
  ['Reykjavik', '+00:00'],
  ['Dublin', '+00:00'],
  ['London', '+00:00'],
  ['Lisbon', '+00:00'],
  ['Casablanca', '+00:00'],
  ['Nouakchott', '+00:00'],
  ['Belgrade, Bratislava, Ljubljana', '+01:00'],
  ['Sarajevo, Skopje, Zagreb', '+01:00'],
  ['Oslo', '+01:00'],
  ['Copenhagen', '+01:00'],
  ['Brussels', '+01:00'],
  ['Amsterdam', '+01:00'],
  ['Berlin', '+01:00'],
  ['Madrid', '+01:00'],
  ['Paris', '+01:00'],
  ['Rome', '+01:00'],
  ['Stockholm', '+01:00'],
  ['Vienna', '+01:00'],
  ['Warsaw', '+01:00'],
  ['Lagos', '+01:00'],
  ['Athens', '+02:00'],
  ['Bucharest', '+02:00'],
  ['Cairo', '+02:00'],
  ['Helsinki', '+02:00'],
  ['Jerusalem', '+02:00'],
  ['Johannesburg', '+02:00'],
  ['Istanbul', '+03:00'],
  ['Moscow', '+03:00'],
  ['Nairobi', '+03:00'],
  ['Riyadh', '+03:00'],
  ['Abu Dhabi, Dubai', '+04:00'],
  ['Karachi', '+05:00'],
  ['Mumbai, New Delhi', '+05:30'],
  ['Kathmandu', '+05:45'],
  ['Dhaka', '+06:00'],
  ['Bangkok, Jakarta', '+07:00'],
  ['Hong Kong', '+08:00'],
  ['Singapore', '+08:00'],
  ['Perth', '+08:00'],
  ['Tokyo', '+09:00'],
  ['Seoul', '+09:00'],
  ['Adelaide', '+09:30'],
  ['Sydney, Melbourne', '+10:00'],
  ['Auckland', '+12:00'],
]

export const TIME_ZONES = ZONES.map(([city, offset]) => `${city} (GMT ${offset})`)

/** New sessions start in London time. */
export const DEFAULT_TIME_ZONE = 'London (GMT +00:00)'

/** The zone in the list that matches the browser's time zone: same city first, then the
    same standard offset. Falls back to London. */
export function userTimeZone(): string {
  const iana = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''
  const city = iana.split('/').pop()?.replace(/_/g, ' ') ?? ''
  const byCity = city && ZONES.find(([name]) => name.includes(city))
  if (byCity) return `${byCity[0]} (GMT ${byCity[1]})`
  // Standard time: the larger of the January and July offsets west of UTC.
  const year = new Date().getFullYear()
  const mins = -Math.max(new Date(year, 0, 1).getTimezoneOffset(), new Date(year, 6, 1).getTimezoneOffset())
  const offset = `${mins < 0 ? '-' : '+'}${String(Math.floor(Math.abs(mins) / 60)).padStart(2, '0')}:${String(Math.abs(mins) % 60).padStart(2, '0')}`
  const byOffset = ZONES.find(([, o]) => o === offset)
  return byOffset ? `${byOffset[0]} (GMT ${byOffset[1]})` : DEFAULT_TIME_ZONE
}
