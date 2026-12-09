import { DEFAULT_TIME_ZONE } from './timezones'
import { useSyncExternalStore } from 'react'
import { PEOPLE, type PersonRow } from './people'
import { providerById } from './externalTraining'
import { PROGRAM_THEMES } from '@/pages/programs/programThemes'
import course1 from '@/assets/programs/course-1.png'
import course2 from '@/assets/programs/course-2.png'
import course4 from '@/assets/programs/course-4.png'
import course5 from '@/assets/programs/course-5.png'
import course6 from '@/assets/programs/course-6.png'
import ws2 from '@/assets/workspace/course-2.png'

/**
 * Events (Figma "Events" MaSiEPNVKxn8rKVS6LuFya): in-person and online events with one
 * or more sessions. Admin pages, the learner /events page and course pages all read
 * and write this one store, so a learner's registration shows in the admin table.
 *
 * Saved in localStorage; bump STORAGE_KEY when the seed changes shape.
 */

export type EventDelivery = 'in_person' | 'online'
export type EventKind = 'standalone' | 'course'
export type DurationUnit = 'mins' | 'hours' | 'days'
export type Attendance = 'unmarked' | 'attended' | 'not_attended'
export type MeetingTool = 'zoom' | 'google_meet' | 'teams'

export interface EventSession {
  id: string
  /** "Session 1". Renumbered when a session is deleted. */
  name: string
  /** ISO yyyy-mm-dd, local day. */
  date: string
  /** 'HH:mm'. */
  start: string
  duration: number
  unit: DurationUnit
  timezone: string
  location?: string
  instructor?: string
  /** The instructor's email (DES-377). With a name, saving sends a calendar invite. */
  instructorEmail?: string
  /** The address the current instructor invite went to; set = "Invite sent" on the card. */
  inviteSentTo?: string
  /** Who delivers the session (DES-379): an approved provider's id from External
   *  Training (DEV-4740). Empty = Internal. */
  providerId?: string
}

/** Who can see and register for a standalone event. Course events follow the course. */
export type EventAvailability = 'public' | 'invite'

export interface EventItem {
  id: string
  title: string
  description: string
  delivery: EventDelivery
  kind: EventKind
  /** Image URL: a gallery theme or an uploaded file (data URL). */
  themeImage: string
  organizer: string
  passcode?: string
  /** Standalone events only. Empty = invite only. */
  availability?: EventAvailability
  status: 'active' | 'cancelled'
  sessions: EventSession[]
  /** Courses that include this event (course events only), keyed by course title:
   *  the one name the admin course pages and the learner course pages share. */
  courseIds: string[]
  createdAt: string
}

export interface EventInvite {
  eventId: string
  personId: string
  source: 'admin' | 'course'
  /** The session the learner registered for, or was assigned to. Null = not chosen. */
  sessionId: string | null
  attendance: Attendance
}

export interface EventsState {
  events: EventItem[]
  invites: EventInvite[]
  meetingTool: MeetingTool | null
  /** Instructor emails 5Mins would send (DES-377). The prototype sends nothing; this is the record. */
  instructorMail?: InstructorMail[]
}

export type InstructorMailKind = 'invite' | 'update' | 'cancel'
export interface InstructorMail {
  kind: InstructorMailKind
  to: string
  eventId: string
  sessionId: string
  at: string
}

/* ── People ── */

/** The prototype learner (matches the learner ProfileMenu). */
export const EVENT_LEARNER = {
  id: 'me',
  name: 'Anthonny Wallace',
  email: 'anthonny@email.com',
  team: 'Front Office',
}

export const EVENT_ORGANIZER = 'Laura Pereira'

export interface EventPerson {
  id: string
  name: string
  email: string
  team: string
}

const PEOPLE_BY_ID = new Map<string, PersonRow>(PEOPLE.map((p) => [p.id, p]))

export function eventPerson(id: string): EventPerson {
  if (id === EVENT_LEARNER.id) return EVENT_LEARNER
  const p = PEOPLE_BY_ID.get(id)
  return p ? { id: p.id, name: p.name, email: p.email, team: p.team } : { id, name: 'Unknown', email: '', team: '' }
}

/* ── Themes ── */

export const EVENT_THEME_GALLERY: string[] = [
  PROGRAM_THEMES[1].light,
  PROGRAM_THEMES[2].light,
  PROGRAM_THEMES[3].light,
  PROGRAM_THEMES[4].light,
  PROGRAM_THEMES[5].light,
  PROGRAM_THEMES[6].light,
  course1,
  course2,
  course4,
  course5,
  course6,
  ws2,
]

export const DEFAULT_EVENT_THEME = EVENT_THEME_GALLERY[3]

export const MEETING_TOOL_LABEL: Record<MeetingTool, string> = {
  zoom: 'Zoom',
  google_meet: 'Google Meet',
  teams: 'Microsoft Teams',
}

/** Join Event opens the meeting tool. The prototype has no meeting links, so it opens the tool's site. */
export const MEETING_TOOL_URL: Record<MeetingTool, string> = {
  zoom: 'https://zoom.us/join',
  google_meet: 'https://meet.google.com',
  teams: 'https://teams.microsoft.com',
}

export const joinMeeting = (tool: MeetingTool | null) => {
  if (tool) window.open(MEETING_TOOL_URL[tool], '_blank', 'noopener')
}

/* ── Dates ── */

const pad = (n: number) => String(n).padStart(2, '0')
export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const dayFromToday = (offset: number) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return isoDay(d)
}

const MINUTES: Record<DurationUnit, number> = { mins: 1, hours: 60, days: 1440 }

export function sessionStart(s: EventSession): Date {
  return new Date(`${s.date}T${s.start}:00`)
}
export function sessionEnd(s: EventSession): Date {
  return new Date(sessionStart(s).getTime() + s.duration * MINUTES[s.unit] * 60_000)
}
const hhmm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`

/** "12:00 - 16:00 London (GMT +00:00)" */
export const sessionTimeRange = (s: EventSession) => `${s.start} - ${hhmm(sessionEnd(s))} ${s.timezone}`
/** "Aug 30, 12:00-16:00" */
export const sessionShortLabel = (s: EventSession) =>
  `${sessionStart(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${s.start}-${hhmm(sessionEnd(s))}`
/** "Monday, 30 Aug" */
export const sessionDayLabel = (s: EventSession) =>
  sessionStart(s).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })
/** { month: 'Aug', day: 30 } for the date tile. */
export const sessionTile = (s: EventSession) => {
  const d = sessionStart(s)
  return { month: d.toLocaleDateString('en-US', { month: 'short' }), day: d.getDate() }
}

export const sortedSessions = (e: EventItem) =>
  [...e.sessions].sort((a, b) => sessionStart(a).getTime() - sessionStart(b).getTime())
export const firstSession = (e: EventItem) => sortedSessions(e)[0]
export const lastSessionEnd = (e: EventItem) => Math.max(...e.sessions.map((s) => sessionEnd(s).getTime()))

export const isSessionDay = (s: EventSession, now = new Date()) => s.date === isoDay(now)
export const isSessionFuture = (s: EventSession, now = new Date()) => s.date > isoDay(now)
export const isEventPast = (e: EventItem, now = new Date()) => lastSessionEnd(e) < now.getTime() && !e.sessions.some((s) => isSessionDay(s, now))

/** Whole days from today to the event's first session (0 = today). */
export function startsInDays(e: EventItem, now = new Date()): number {
  const s = firstSession(e)
  if (!s) return -1
  const a = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const b = new Date(`${s.date}T00:00:00`).getTime()
  return Math.round((b - a) / 86_400_000)
}
export function startsInLabel(days: number): string {
  if (days === 0) return 'Today'
  if (days === 1) return 'Starts tomorrow'
  return `Starts in ${days} days`
}

export function overlaps(a: EventSession, b: EventSession): boolean {
  return sessionStart(a) < sessionEnd(b) && sessionStart(b) < sessionEnd(a)
}

/** Delivered by (DES-379): the provider's name, or "Internal" when the session has none. */
export const deliveredBy = (s: EventSession) => (s.providerId && providerById(s.providerId)?.name) || 'Internal'

/** Each Delivered by value of an event once, in session order. */
export const deliveredByValues = (e: EventItem) => [...new Set(sortedSessions(e).map(deliveredBy))]

/** Overview: every value in full, in session order ("Internal, St John Ambulance"). */
export function deliveredBySummary(e: EventItem): string {
  return deliveredByValues(e).join(', ') || 'Internal'
}

/** ", +2 sessions" style suffixes for cards with more than one session. */
export const moreSuffix = (count: number, noun: string) => (count > 1 ? `, +${count - 1} ${noun}${count - 1 === 1 ? '' : 's'}` : '')
export const distinctCount = (e: EventItem, key: 'date' | 'location') =>
  new Set(e.sessions.map((s) => s[key] ?? '')).size

/* ── Seed ── */

const seedSession = (
  id: string,
  name: string,
  offset: number,
  start: string,
  duration: number,
  location: string,
  instructor?: string,
  /** DES-377: seeded as already invited. */
  instructorEmail?: string,
): EventSession => ({
  id,
  name,
  date: dayFromToday(offset),
  start,
  duration,
  unit: 'mins',
  timezone: DEFAULT_TIME_ZONE,
  location,
  instructor,
  instructorEmail,
  inviteSentTo: instructorEmail,
})

const SPOOKY_DESC =
  "Prepare for a thrilling, spine-tingling competition with 5Mins.ai that will put your soft skills to the test, Halloween-style! This isn't your average challenge: it's a haunting battle of wits and (soft) skills.\n\nStep into the spotlight and showcase your talents in this fast-paced showdown. Compete against fellow 5Mins.ai'ers for your chance to take home terrifying treats.\n\nLimited spots available. Don't miss this ghoulish opportunity to prove your skills, conquer the competition, and win big!"

/** The seeded course that includes the course event: on the admin course list
 *  (Your Courses) and in a learner program, so both course pages show it. */
export const EVENT_DEMO_COURSE_ID = 'Licensing (Scotland) Staff Training'

function seed(): EventsState {
  const now = new Date()
  const created = (daysAgo: number) => new Date(now.getTime() - daysAgo * 86_400_000).toISOString()
  const events: EventItem[] = [
    {
      id: 'ev-spooky',
      title: 'Spooky Skill Battle Royale: The Ultimate Halloween Soft Skills Showdown!',
      description: SPOOKY_DESC,
      delivery: 'in_person',
      kind: 'standalone',
      themeImage: EVENT_THEME_GALLERY[3],
      organizer: EVENT_ORGANIZER,
      status: 'active',
      sessions: [
        seedSession('s-sp-1', 'Session 1', 0, '12:00', 240, 'Main office, room 101', 'Martina Rossi'),
        seedSession('s-sp-2', 'Session 2', 1, '14:00', 120, 'Main office, room 101', 'Martina Rossi'),
        seedSession('s-sp-3', 'Session 3', 2, '12:00', 240, 'Conference Room B', 'Martina Rossi'),
      ],
      courseIds: [],
      createdAt: created(10),
    },
    {
      id: 'ev-roundtable',
      title: 'Leadership Roundtable: Leading Through Change',
      description:
        'An open conversation for team leads on keeping people focused and motivated through change. Bring one real challenge from your team; we will work through it together.',
      delivery: 'in_person',
      kind: 'standalone',
      themeImage: EVENT_THEME_GALLERY[0],
      organizer: EVENT_ORGANIZER,
      status: 'active',
      sessions: [
        // DES-377: a multi-session event with different instructors, each sent an invite.
        seedSession('s-rt-1', 'Session 1', 6, '09:00', 120, 'Main office, room 204', 'Daniel Wu', 'daniel.wu@example.com'),
        seedSession('s-rt-2', 'Session 2', 7, '14:00', 120, 'Main office, room 204', 'Sam Patel', 'sam.patel@example.com'),
        seedSession('s-rt-3', 'Session 3', 9, '10:00', 120, 'Lisbon office, Atlantic room', 'Daniel Wu', 'daniel.wu@example.com'),
      ],
      courseIds: [],
      createdAt: created(8),
    },
    {
      id: 'ev-firstaid',
      title: 'First Aid Refresher Workshop',
      description:
        'A hands-on refresher of the first aid basics: CPR, the recovery position and what to do in the first five minutes of an emergency.',
      delivery: 'in_person',
      kind: 'standalone',
      themeImage: EVENT_THEME_GALLERY[6],
      organizer: EVENT_ORGANIZER,
      status: 'active',
      // Delivered by an outside provider (DES-379): St John Ambulance from the External Training approved list.
      sessions: [{ ...seedSession('s-fa-1', 'Session 1', 3, '10:00', 180, 'Training centre, hall A', 'Grace Bennett', 'grace.bennett@example.com'), providerId: 'p1' }],
      courseIds: [],
      createdAt: created(6),
    },
    {
      id: 'ev-privacy',
      title: 'Licensing in Practice: Age Checks Role-Play',
      description:
        'Put the course into practice. We act out real age checks and refusals at the bar in small groups, with a licence holder on hand.',
      delivery: 'in_person',
      kind: 'course',
      themeImage: EVENT_THEME_GALLERY[1],
      organizer: EVENT_ORGANIZER,
      status: 'active',
      sessions: [
        seedSession('s-dp-1', 'Session 1', 10, '11:00', 60, 'Main office, room 101', 'Priya Nair'),
        seedSession('s-dp-2', 'Session 2', 12, '11:00', 60, 'Main office, room 305', 'Priya Nair'),
      ],
      courseIds: [EVENT_DEMO_COURSE_ID],
      createdAt: created(5),
    },
    {
      id: 'ev-briefing',
      title: 'Licence Holder Briefing',
      description: 'Your licence holder explains the premises licence conditions and answers your questions.',
      delivery: 'in_person',
      kind: 'course',
      themeImage: EVENT_THEME_GALLERY[5],
      organizer: EVENT_ORGANIZER,
      status: 'active',
      sessions: [seedSession('s-lb-1', 'Session 1', -3, '09:30', 45, 'Main office, room 101', 'Priya Nair')],
      courseIds: [EVENT_DEMO_COURSE_ID],
      createdAt: created(20),
    },
    {
      id: 'ev-allergen',
      title: 'Allergen Awareness Workshop',
      description: 'A hands-on session on the 14 major allergens, labelling and what to say when a guest asks.',
      delivery: 'in_person',
      kind: 'course',
      themeImage: EVENT_THEME_GALLERY[6],
      organizer: EVENT_ORGANIZER,
      status: 'active',
      sessions: [
        seedSession('s-al-1', 'Session 1', 20, '14:00', 120, 'Training centre, kitchen', 'Omar Haddad'),
        { ...seedSession('s-al-2', 'Session 2', 27, '14:00', 120, 'Training centre, kitchen', 'Omar Haddad'), providerId: 'p7' },
      ],
      courseIds: [],
      createdAt: created(2),
    },
    {
      id: 'ev-townhall',
      title: 'Quarterly Learning Town Hall',
      description: 'The learning team shares what is new this quarter and answers your questions live.',
      delivery: 'online',
      kind: 'standalone',
      themeImage: EVENT_THEME_GALLERY[4],
      organizer: EVENT_ORGANIZER,
      passcode: '996635',
      status: 'active',
      sessions: [{ ...seedSession('s-th-1', 'Session 1', 5, '16:00', 60, '', 'Noor Haddad', 'noor.haddad@example.com'), location: undefined }],
      courseIds: [],
      createdAt: created(4),
    },
    {
      id: 'ev-safety',
      title: 'Fire Safety Walkthrough',
      description: 'A guided walk of the building: exits, assembly points and how to use the extinguishers.',
      delivery: 'in_person',
      kind: 'standalone',
      themeImage: EVENT_THEME_GALLERY[7],
      organizer: EVENT_ORGANIZER,
      status: 'active',
      sessions: [seedSession('s-fs-1', 'Session 1', -14, '10:00', 90, 'Main office, reception', 'Omar Haddad')],
      courseIds: [],
      createdAt: created(30),
    },
  ]

  const invites: EventInvite[] = []
  const add = (eventId: string, personId: string, sessionId: string | null, attendance: Attendance = 'unmarked', source: 'admin' | 'course' = 'admin') =>
    invites.push({ eventId, personId, source, sessionId, attendance })

  // Spooky: 28 invitees, a mix of sessions; today's Session 1 is partly marked.
  add('ev-spooky', 'me', 's-sp-1')
  const spSessions = [null, 's-sp-1', 's-sp-2', 's-sp-3', 's-sp-1', 's-sp-2', null]
  for (let i = 0; i < 27; i++) {
    const sessionId = spSessions[i % spSessions.length]
    const attendance: Attendance = sessionId === 's-sp-1' ? (i % 3 === 0 ? 'not_attended' : 'attended') : 'unmarked'
    add('ev-spooky', PEOPLE[i].id, sessionId, attendance)
  }
  // Roundtable: invited, nobody registered yet except a few.
  add('ev-roundtable', 'me', null)
  for (let i = 30; i < 42; i++) add('ev-roundtable', PEOPLE[i].id, i % 4 === 0 ? 's-rt-2' : null)
  // First aid: single session, so everyone sits on Session 1.
  add('ev-firstaid', 'me', null)
  for (let i = 50; i < 58; i++) add('ev-firstaid', PEOPLE[i].id, 's-fa-1')
  // Course event: learners come from the course enrolment.
  add('ev-privacy', 'me', null, 'unmarked', 'course')
  for (let i = 60; i < 72; i++) add('ev-privacy', PEOPLE[i].id, i % 2 ? 's-dp-1' : 's-dp-2', 'unmarked', 'course')
  // Past course event, still to be marked: the course Events tab demo.
  add('ev-briefing', 'me', 's-lb-1', 'unmarked', 'course')
  for (let i = 60; i < 72; i++) add('ev-briefing', PEOPLE[i].id, 's-lb-1', 'unmarked', 'course')
  // Online town hall.
  add('ev-townhall', 'me', null)
  for (let i = 80; i < 100; i++) add('ev-townhall', PEOPLE[i].id, 's-th-1')
  // Past event, marked.
  add('ev-safety', 'me', 's-fs-1', 'attended')
  for (let i = 100; i < 110; i++) add('ev-safety', PEOPLE[i].id, 's-fs-1', i % 4 === 0 ? 'not_attended' : 'attended')

  return { events, invites, meetingTool: 'google_meet' }
}

/* ── Store ── */

const STORAGE_KEY = '5mins-events-v5'
const listeners = new Set<() => void>()

function load(): EventsState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as EventsState
      if (Array.isArray(parsed.events) && Array.isArray(parsed.invites)) return parsed
    }
  } catch {
    /* bad JSON or no storage: fall back to the seed */
  }
  return seed()
}

let state: EventsState = load()

function commit(next: EventsState) {
  state = next
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* storage full or unavailable: the change still applies for this visit */
  }
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export function useEventsState(): EventsState {
  return useSyncExternalStore(subscribe, () => state)
}
export const getEventsState = () => state

/** Start the demo over (used by the Demos panel if needed). */
export function resetEvents() {
  commit(seed())
}

export const makeId = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`

/* Events */

export function createEvent(input: Omit<EventItem, 'id' | 'status' | 'createdAt' | 'courseIds' | 'organizer'> & { courseIds?: string[] }): string {
  const id = makeId('ev')
  const mail: InstructorMail[] = []
  const sessions = input.sessions.map((s) => withInstructorMail(id, null, s, mail)!)
  const event: EventItem = {
    ...input,
    sessions,
    id,
    courseIds: input.courseIds ?? [],
    organizer: EVENT_ORGANIZER,
    status: 'active',
    createdAt: new Date().toISOString(),
  }
  commit({ ...state, events: [event, ...state.events], instructorMail: [...(state.instructorMail ?? []), ...mail] })
  return id
}

/** One session of a duplicate, before the admin picks its date and start. */
export type EventSessionDraft = Omit<EventSession, 'id' | 'name'>

/** What the Create Event form opens with in duplicate mode (DES-379). */
export interface EventDraft {
  copiedFrom: { id: string; title: string }
  title: string
  description: string
  delivery: EventDelivery
  kind: EventKind
  themeImage: string
  passcode?: string
  availability?: EventAvailability
  courseIds: string[]
  sessions: EventSessionDraft[]
}

/**
 * Duplicate an event (DES-379): every field is copied, except each session's date and
 * start, which stay empty so an old date cannot be kept by accident. Invitations,
 * registrations and attendance are not copied: a new run gets new people. Online or in
 * person comes from the source event. Pure: nothing is saved until Create Event.
 */
export function duplicateEvent(source: EventItem): EventDraft {
  return {
    copiedFrom: { id: source.id, title: source.title },
    title: `${source.title} (copy)`,
    description: source.description,
    delivery: source.delivery,
    kind: source.kind,
    themeImage: source.themeImage,
    passcode: source.passcode,
    availability: source.availability,
    courseIds: [...source.courseIds],
    sessions: sortedSessions(source).map(({ id: _id, name: _name, inviteSentTo: _sent, ...rest }) => ({ ...rest, date: '', start: '' })),
  }
}

export function updateEvent(id: string, patch: Partial<EventItem>) {
  commit({ ...state, events: state.events.map((e) => (e.id === id ? { ...e, ...patch } : e)) })
}

export function cancelEvent(id: string) {
  const event = state.events.find((e) => e.id === id)!
  const mail: InstructorMail[] = []
  // Sessions whose instructor got a cancellation lose "Invite sent"; ended sessions keep it.
  const sessions = event.sessions.map((s) => {
    const sent = mail.length
    withInstructorMail(id, s, null, mail)
    return mail.length > sent ? { ...s, inviteSentTo: undefined } : s
  })
  commit({
    ...state,
    events: state.events.map((e) => (e.id === id ? { ...e, status: 'cancelled', sessions } : e)),
    instructorMail: [...(state.instructorMail ?? []), ...mail],
  })
}

/* Instructor emails (DES-377) */

/** The fields that move the instructor's calendar entry. A name or Delivered by change sends nothing. */
const SCHEDULE_FIELDS = ['date', 'start', 'duration', 'unit', 'timezone', 'location'] as const

const sameAddress = (a?: string, b?: string) => (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase()

/**
 * What saving a session sends to its instructor (AC 6, 9-11, 16). `before` is null for a new
 * session; `after` is null when the session is deleted or the event cancelled. An invite needs a
 * name and an email. A session that has already ended sends nothing.
 */
export function instructorMailFor(
  before: EventSession | null,
  after: EventSession | null,
  now = new Date(),
): { mail: { kind: InstructorMailKind; to: string }[]; inviteSentTo?: string } {
  const old = before?.inviteSentTo
  const target = after?.instructor?.trim() && after.instructorEmail?.trim() ? after.instructorEmail.trim() : undefined
  const ref = (after ?? before)!
  if (sessionEnd(ref) <= now) return { mail: [], inviteSentTo: old }
  const mail: { kind: InstructorMailKind; to: string }[] = []
  if (!sameAddress(old, target)) {
    if (old) mail.push({ kind: 'cancel', to: old })
    if (target) mail.push({ kind: 'invite', to: target })
  } else if (old && after && before && SCHEDULE_FIELDS.some((k) => (before[k] ?? '') !== (after[k] ?? ''))) {
    mail.push({ kind: 'update', to: old })
  }
  return { mail, inviteSentTo: target }
}

/** Apply instructorMailFor: returns the saved session (null when removed) and adds the emails to `log`. */
function withInstructorMail(eventId: string, before: EventSession | null, after: EventSession | null, log: InstructorMail[]): EventSession | null {
  const { mail, inviteSentTo } = instructorMailFor(before, after)
  const sessionId = (after ?? before)!.id
  const at = new Date().toISOString()
  log.push(...mail.map((m) => ({ ...m, eventId, sessionId, at })))
  return after ? { ...after, inviteSentTo } : null
}

/** Has a sent instructor invite on a session that has not ended: the dialogs mention the cancellation (AC 18). */
export const hasLiveInvite = (s: EventSession, now = new Date()) => !!s.inviteSentTo && sessionEnd(s) > now

/* Sessions */

const renumber = (sessions: EventSession[]) =>
  [...sessions]
    .sort((a, b) => sessionStart(a).getTime() - sessionStart(b).getTime())
    .map((s, i) => ({ ...s, name: `Session ${i + 1}` }))

export function addSession(eventId: string, session: Omit<EventSession, 'id' | 'name'>): EventSession {
  const event = state.events.find((e) => e.id === eventId)!
  const mail: InstructorMail[] = []
  const created = withInstructorMail(eventId, null, { ...session, id: makeId('s'), name: `Session ${event.sessions.length + 1}` }, mail)!
  commit({
    ...state,
    events: state.events.map((e) => (e.id === eventId ? { ...e, sessions: [...event.sessions, created] } : e)),
    instructorMail: [...(state.instructorMail ?? []), ...mail],
  })
  return created
}

export function updateSession(eventId: string, sessionId: string, patch: Partial<EventSession>) {
  const event = state.events.find((e) => e.id === eventId)!
  const mail: InstructorMail[] = []
  const sessions = event.sessions.map((s) => (s.id === sessionId ? withInstructorMail(eventId, s, { ...s, ...patch }, mail)! : s))
  commit({
    ...state,
    events: state.events.map((e) => (e.id === eventId ? { ...e, sessions } : e)),
    instructorMail: [...(state.instructorMail ?? []), ...mail],
  })
}

export function deleteSession(eventId: string, sessionId: string) {
  const event = state.events.find((e) => e.id === eventId)!
  const mail: InstructorMail[] = []
  withInstructorMail(eventId, event.sessions.find((s) => s.id === sessionId)!, null, mail)
  commit({
    ...state,
    instructorMail: [...(state.instructorMail ?? []), ...mail],
    events: state.events.map((e) => (e.id === eventId ? { ...e, sessions: renumber(event.sessions.filter((s) => s.id !== sessionId)) } : e)),
    // Learners on the deleted session go back to "no session".
    invites: state.invites.map((i) => (i.eventId === eventId && i.sessionId === sessionId ? { ...i, sessionId: null } : i)),
  })
}

/* Invites */

export const eventInvites = (s: EventsState, eventId: string) => s.invites.filter((i) => i.eventId === eventId)

export function inviteLearners(eventId: string, personIds: string[], sessionId: string | null, source: 'admin' | 'course' = 'admin') {
  const existing = new Set(eventInvites(state, eventId).map((i) => i.personId))
  const added = personIds
    .filter((id) => !existing.has(id))
    .map<EventInvite>((personId) => ({ eventId, personId, source, sessionId, attendance: 'unmarked' }))
  commit({ ...state, invites: [...state.invites, ...added] })
  return added.length
}

export interface AttendanceChange {
  personId: string
  sessionId: string | null
  attendance: Attendance
}

export function saveAttendance(eventId: string, changes: AttendanceChange[]) {
  const byPerson = new Map(changes.map((c) => [c.personId, c]))
  commit({
    ...state,
    invites: state.invites.map((i) => {
      const c = i.eventId === eventId ? byPerson.get(i.personId) : undefined
      return c ? { ...i, sessionId: c.sessionId, attendance: c.attendance } : i
    }),
  })
}

/** Learner registration: one session per event; a new pick replaces the old one. */
export function registerForSession(eventId: string, personId: string, sessionId: string) {
  commit({
    ...state,
    invites: state.invites.map((i) => (i.eventId === eventId && i.personId === personId ? { ...i, sessionId } : i)),
  })
}

export function setOwnAttendance(eventId: string, personId: string, sessionId: string, attendance: Attendance) {
  saveAttendance(eventId, [{ personId, sessionId, attendance }])
}

/** Course enrolment invites every learner to that course's events. */
export function inviteToCourseEvents(courseTitle: string, personIds: string[]) {
  state.events
    .filter((e) => e.kind === 'course' && e.status === 'active' && e.courseIds.includes(courseTitle))
    .forEach((e) => inviteLearners(e.id, personIds, e.sessions.length === 1 ? e.sessions[0].id : null, 'course'))
}

/** Link exactly these events to a course (by title); unlink the others. */
export function setCourseEvents(courseId: string, eventIds: string[]) {
  commit({
    ...state,
    events: state.events.map((e) => {
      const has = e.courseIds.includes(courseId)
      const want = eventIds.includes(e.id)
      if (has === want) return e
      return { ...e, courseIds: want ? [...e.courseIds, courseId] : e.courseIds.filter((c) => c !== courseId) }
    }),
  })
}

/* Org */

export function setMeetingTool(tool: MeetingTool) {
  commit({ ...state, meetingTool: tool })
}

/* ── Derived ── */

export function attendanceStats(s: EventsState, eventId: string) {
  const list = eventInvites(s, eventId)
  const attended = list.filter((i) => i.attendance === 'attended').length
  const marked = list.some((i) => i.attendance !== 'unmarked')
  return {
    total: list.length,
    attended,
    pct: list.length ? Math.round((attended / list.length) * 100) : 0,
    marked,
  }
}

export const sessionLearnerCount = (s: EventsState, sessionId: string) =>
  s.invites.filter((i) => i.sessionId === sessionId).length

/** "Hi 👋, I want to invite you…" from the Figma invite email. */
export function inviteEmailTemplate(e: EventItem, session?: EventSession): string {
  const s = session ?? firstSession(e)
  const when = s
    ? ` It's happening on ${sessionStart(s).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, from ${s.start} to ${hhmm(sessionEnd(s))} (${s.timezone}).`
    : ''
  return `Hi 👋,\nI want to invite you to join our "${e.title}" event.${when}\n\nMake sure you can join us! 🚀`
}

export function attendanceCsv(s: EventsState, event: EventItem): string {
  const cell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
  const label: Record<Attendance, string> = { unmarked: '', attended: 'Yes', not_attended: 'No' }
  const lines = eventInvites(s, event.id).map((i) => {
    const p = eventPerson(i.personId)
    const session = event.sessions.find((x) => x.id === i.sessionId)
    return [p.name, p.email, p.team, session ? `${session.name} (${sessionShortLabel(session)})` : '', label[i.attendance]]
      .map(cell)
      .join(',')
  })
  return '﻿' + ['Name,Email,Team,Session,Attended', ...lines].join('\n')
}

/** One row per event for the admin list export. */
export function eventsCsv(s: EventsState, events: EventItem[]): string {
  const cell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
  const lines = events.map((e) => {
    const first = sortedSessions(e)[0]
    const stats = attendanceStats(s, e.id)
    return [
      e.title,
      e.delivery === 'online' ? 'Online' : 'In-person',
      e.kind === 'course' ? 'Course' : 'Standalone',
      e.status === 'cancelled' ? 'Cancelled' : 'Active',
      first ? sessionShortLabel(first) : '',
      String(e.sessions.length),
      String(stats.total),
      String(stats.attended),
      stats.marked ? `${stats.pct}%` : '',
      deliveredByValues(e).join('; ') || 'Internal',
    ]
      .map(cell)
      .join(',')
  })
  return '\uFEFF' + ['Event,Type,Event type,Status,First session,Sessions,Learners,Attendees,Attendance,Delivered by', ...lines].join('\n')
}

/** Active course events linked to a course (by title), soonest first. */
export const courseEvents = (s: EventsState, courseTitle: string) =>
  s.events
    .filter((e) => e.kind === 'course' && e.status === 'active' && e.courseIds.includes(courseTitle))
    .sort((a, b) => (sortedSessions(a)[0]?.date ?? '').localeCompare(sortedSessions(b)[0]?.date ?? ''))
