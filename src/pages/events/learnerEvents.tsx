import { CloseCircle, TickCircle } from 'iconsax-react'
import Button from '@/components/Button/Button'
import { toCardItem } from '@/pages/event-admin/eventCard'
import type { CalendarItem } from '@/pages/calendar/mockItems'
import {
  EVENT_LEARNER,
  isEventPast,
  isSessionDay,
  isSessionFuture,
  joinMeeting,
  sortedSessions,
  startsInDays,
  type EventInvite,
  type EventItem,
  type EventSession,
  type EventsState,
} from '@/data/events'

/** The signed-in learner's invite to an event, if any. */
export const myInvite = (s: EventsState, eventId: string): EventInvite | undefined =>
  s.invites.find((i) => i.eventId === eventId && i.personId === EVENT_LEARNER.id)

/** A session that has started: today or already past. */
export const sessionStarted = (session: EventSession) => !isSessionFuture(session)

/**
 * The session the learner marks attendance on: the one they registered for, or the
 * only session of a single-session event (Figma: no register step is needed there).
 */
export function attendanceSession(e: EventItem, invite: EventInvite | undefined): EventSession | undefined {
  if (!invite) return undefined
  const sessions = sortedSessions(e)
  if (invite.sessionId) return sessions.find((s) => s.id === invite.sessionId)
  return sessions.length === 1 ? sessions[0] : undefined
}

export interface LearnerEvent {
  event: EventItem
  item: CalendarItem
  past: boolean
}

/** Active events the learner is invited to, split into upcoming (soonest first) and previous (latest first). */
export function learnerEvents(s: EventsState) {
  const mine: LearnerEvent[] = s.events
    .filter((e) => e.status === 'active' && myInvite(s, e.id))
    .map((e) => ({ event: e, item: toCardItem(s, e), past: isEventPast(e) }))
  const byStart = (a: LearnerEvent, b: LearnerEvent) => new Date(a.item.startsAt).getTime() - new Date(b.item.startsAt).getTime()
  return {
    upcoming: mine.filter((x) => !x.past).sort(byStart),
    previous: mine.filter((x) => x.past).sort((a, b) => byStart(b, a)),
  }
}

/** Countdown chip value for the learner cards: null once the event has started. */
export const learnerCountdown = (e: EventItem) => {
  const d = startsInDays(e)
  return d >= 0 ? d : null
}

/**
 * The card's button, from the learner's state. The whole card opens the event
 * drawer, so the button only shows the state and the click goes to the card.
 */
export function LearnerCardAction({ state, event }: { state: EventsState; event: EventItem }) {
  const invite = myInvite(state, event.id)
  const session = attendanceSession(event, invite)
  if (invite?.attendance === 'attended') {
    return (
      <Button intent="success" icon={<TickCircle size={20} color="currentColor" variant="Linear" />}>
        Attended
      </Button>
    )
  }
  if (invite?.attendance === 'not_attended') {
    return (
      <Button intent="danger" icon={<CloseCircle size={20} color="currentColor" variant="Linear" />}>
        Didn't Attend
      </Button>
    )
  }
  if (session && (isSessionDay(session) || !isSessionFuture(session))) return <Button chevron>Mark Attendance</Button>
  if (invite?.sessionId) {
    // Join Event acts by itself: it opens the meeting, not the event drawer.
    if (event.delivery === 'online') {
      return (
        <Button
          onClick={(e) => {
            e.stopPropagation()
            joinMeeting(state.meetingTool)
          }}
        >
          Join Event
        </Button>
      )
    }
    return (
      <Button hierarchy="secondary" icon={<TickCircle size={20} color="currentColor" variant="Linear" />}>
        Registered
      </Button>
    )
  }
  if (isEventPast(event)) return null
  return <Button>Register</Button>
}
