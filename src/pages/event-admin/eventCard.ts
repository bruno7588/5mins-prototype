import type { CalendarItem } from '../calendar/mockItems'
import { initialsFrom } from '@/components/Avatar/Avatar'
import {
  MEETING_TOOL_LABEL,
  distinctCount,
  eventInvites,
  eventPerson,
  firstSession,
  deliveredBySummary,
  moreSuffix,
  sessionEnd,
  sessionStart,
  type EventItem,
  type EventsState,
} from '@/data/events'

/** An events-store event in the shape the shared EventCard (CalendarView) draws.
 *  `admin` adds admin-only lines (Delivered by); learners never see them. */
export function toCardItem(s: EventsState, e: EventItem, admin = false): CalendarItem {
  const first = firstSession(e)
  const invites = eventInvites(s, e.id)
  const shown = invites.slice(0, 3)
  const online = e.delivery === 'online'
  return {
    id: e.id,
    type: 'event',
    title: e.title,
    startsAt: first ? sessionStart(first).toISOString() : e.createdAt,
    endsAt: first ? sessionEnd(first).toISOString() : e.createdAt,
    timezone: first?.timezone ?? 'GMT',
    location: online ? (s.meetingTool ? MEETING_TOOL_LABEL[s.meetingTool] : 'Online') : first?.location,
    locationKind: online ? 'virtual' : 'venue',
    kind: online ? 'Online Event' : 'In-Person Event',
    thumbnailGradient: 'var(--cards-background-hover)',
    image: e.themeImage,
    instructor: first?.instructor,
    description: e.description,
    attendees: shown.map((i) => ({ initials: initialsFrom(eventPerson(i.personId).name), background: '' })),
    overflowCount: Math.max(0, invites.length - shown.length),
    attendance: 'none',
    dateSuffix: moreSuffix(distinctCount(e, 'date'), 'date'),
    timeSuffix: moreSuffix(e.sessions.length, 'session'),
    locationSuffix: online ? '' : moreSuffix(distinctCount(e, 'location'), 'location'),
    deliveredBy: admin ? deliveredBySummary(e) : undefined,
    courseEvent: e.kind === 'course',
    cancelled: e.status === 'cancelled',
  }
}
