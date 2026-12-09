import { describe, expect, it } from 'vitest'
import { deliveredBySummary, duplicateEvent, eventsCsv, instructorMailFor, type EventItem, type EventSession } from './events'

const session = (id: string, date: string, start: string, extra: Partial<EventSession> = {}): EventSession => ({
  id, name: id, date, start, duration: 90, unit: 'mins', timezone: 'GMT', ...extra,
})

const source: EventItem = {
  id: 'ev-1',
  title: 'Fire Warden Training',
  description: 'Annual refresher.',
  delivery: 'in_person',
  kind: 'course',
  themeImage: 'theme.png',
  organizer: 'Laura Pereira',
  passcode: undefined,
  status: 'active',
  sessions: [
    session('s2', '2026-12-10', '14:00', { location: 'Room B', instructor: 'Omar Haddad', providerId: 'p1' }),
    session('s1', '2026-12-09', '09:00', { location: 'Room A', instructor: 'Grace Bennett' }),
  ],
  courseIds: ['Fire Safety'],
  createdAt: '2026-11-01T10:00:00.000Z',
}

describe('duplicateEvent', () => {
  it('copies the event fields and names the copy "(copy)"', () => {
    const d = duplicateEvent(source)
    expect(d.copiedFrom).toEqual({ id: 'ev-1', title: 'Fire Warden Training' })
    expect(d.title).toBe('Fire Warden Training (copy)')
    expect(d.description).toBe('Annual refresher.')
    expect(d.delivery).toBe('in_person')
    expect(d.kind).toBe('course')
    expect(d.themeImage).toBe('theme.png')
    expect(d.courseIds).toEqual(['Fire Safety'])
  })

  it('copies every session in date order, with the date and start cleared', () => {
    const d = duplicateEvent(source)
    expect(d.sessions).toEqual([
      { date: '', start: '', duration: 90, unit: 'mins', timezone: 'GMT', location: 'Room A', instructor: 'Grace Bennett' },
      { date: '', start: '', duration: 90, unit: 'mins', timezone: 'GMT', location: 'Room B', instructor: 'Omar Haddad', providerId: 'p1' },
    ])
  })

  it('takes online or in person, and the passcode, from the source event', () => {
    const online = duplicateEvent({ ...source, delivery: 'online', kind: 'standalone', passcode: '4821' })
    expect(online.delivery).toBe('online')
    expect(online.passcode).toBe('4821')
  })

  it('copies no people and leaves the source unchanged', () => {
    const before = JSON.stringify(source)
    const d = duplicateEvent(source)
    expect(Object.keys(d)).not.toContain('invites')
    d.courseIds.push('Other')
    expect(JSON.stringify(source)).toBe(before)
  })
})

describe('Delivered by display', () => {
  const internalOnly = { ...source, sessions: source.sessions.map(({ providerId: _p, ...rest }) => rest) }

  it('shows Internal, a provider, or every value in full', () => {
    expect(deliveredBySummary(internalOnly)).toBe('Internal')
    expect(deliveredBySummary({ ...source, sessions: [source.sessions[0]] })).toBe('St John Ambulance')
    // Sessions in date order: s1 (Internal) on the 9th, then s2 (St John Ambulance).
    expect(deliveredBySummary(source)).toBe('Internal, St John Ambulance')
  })

  it('adds a Delivered by column to Export CSV, with each value once', () => {
    const csv = eventsCsv({ events: [], invites: [], meetingTool: null }, [source, internalOnly]).split('\n')
    expect(csv[0].endsWith(',Delivered by')).toBe(true)
    expect(csv[1].endsWith(',Internal; St John Ambulance')).toBe(true)
    expect(csv[2].endsWith(',Internal')).toBe(true)
  })
})

describe('instructorMailFor (DES-377)', () => {
  const now = new Date('2026-12-09T08:00:00')
  const base = session('s1', '2026-12-10', '10:00', { location: 'Room A', instructor: 'Sam Patel', instructorEmail: 'sam@example.com' })
  const sent = { ...base, inviteSentTo: 'sam@example.com' }

  it('invites when a new session has a name and an email', () => {
    expect(instructorMailFor(null, base, now)).toEqual({ mail: [{ kind: 'invite', to: 'sam@example.com' }], inviteSentTo: 'sam@example.com' })
  })

  it('sends nothing for a name without an email', () => {
    expect(instructorMailFor(null, { ...base, instructorEmail: undefined }, now)).toEqual({ mail: [], inviteSentTo: undefined })
  })

  it('sends an update when the time or location changes', () => {
    expect(instructorMailFor(sent, { ...sent, start: '11:00' }, now).mail).toEqual([{ kind: 'update', to: 'sam@example.com' }])
    expect(instructorMailFor(sent, { ...sent, location: 'Room B' }, now).mail).toEqual([{ kind: 'update', to: 'sam@example.com' }])
  })

  it('sends nothing when only the name or Delivered by changes', () => {
    expect(instructorMailFor(sent, { ...sent, instructor: 'Sam P.' }, now).mail).toEqual([])
    expect(instructorMailFor(sent, { ...sent, providerId: 'p1' }, now).mail).toEqual([])
  })

  it('cancels the old address and invites the new one on a replace', () => {
    expect(instructorMailFor(sent, { ...sent, instructor: 'Ana', instructorEmail: 'ana@example.com' }, now)).toEqual({
      mail: [
        { kind: 'cancel', to: 'sam@example.com' },
        { kind: 'invite', to: 'ana@example.com' },
      ],
      inviteSentTo: 'ana@example.com',
    })
  })

  it('cancels when the email is removed, the session deleted or the event cancelled', () => {
    expect(instructorMailFor(sent, { ...sent, instructorEmail: undefined }, now)).toEqual({ mail: [{ kind: 'cancel', to: 'sam@example.com' }], inviteSentTo: undefined })
    expect(instructorMailFor(sent, null, now).mail).toEqual([{ kind: 'cancel', to: 'sam@example.com' }])
  })

  it('sends nothing for a session that has already ended', () => {
    const past = { ...sent, date: '2026-12-01' }
    expect(instructorMailFor(past, { ...past, start: '11:00' }, now)).toEqual({ mail: [], inviteSentTo: 'sam@example.com' })
    expect(instructorMailFor(past, null, now).mail).toEqual([])
  })

  it('treats a change of letter case as the same address', () => {
    expect(instructorMailFor(sent, { ...sent, instructorEmail: 'Sam@Example.com' }, now).mail).toEqual([])
  })
})

describe('duplicateEvent and instructors (DES-377)', () => {
  it('copies the instructor email but not the sent invite', () => {
    const withInvite = { ...source, sessions: [session('s1', '2026-12-09', '09:00', { instructor: 'Sam', instructorEmail: 'sam@example.com', inviteSentTo: 'sam@example.com' })] }
    const [copy] = duplicateEvent(withInvite).sessions
    expect(copy.instructorEmail).toBe('sam@example.com')
    expect(copy).not.toHaveProperty('inviteSentTo')
  })
})
