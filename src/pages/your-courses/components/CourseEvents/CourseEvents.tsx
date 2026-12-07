import { useRef } from 'react'
import { ArrowRight, ExportSquare, Trash } from 'iconsax-react'
import Button from '@/components/Button/Button'
import Tooltip from '@/components/Tooltip/Tooltip'
import SideDrawer from '@/components/SideDrawer/SideDrawer'
import {
  moreSuffix,
  sessionDayLabel,
  sessionLearnerCount,
  sessionTimeRange,
  sortedSessions,
  useEventsState,
  type EventItem,
} from '@/data/events'
import { DateTile, EventTypeLabel, SessionCard } from '@/pages/event-admin/EventBits'
import '@/pages/event-admin/EventAdmin.css'
import './CourseEvents.css'

/** Event page in a new tab, so the admin keeps the course they are building. */
export const openEventPage = (id: string) => window.open(`/manage/events/${id}`, '_blank', 'noopener')

/** "Monday, 14 Dec, +1 session · 11:00 - 12:00 GMT" */
function eventMeta(e: EventItem) {
  const [first] = sortedSessions(e)
  if (!first) return ''
  return `${sessionDayLabel(first)}${moreSuffix(e.sessions.length, 'session')} · ${sessionTimeRange(first)}`
}

function EventRowMain({ event }: { event: EventItem }) {
  const [first] = sortedSessions(event)
  return (
    <>
      {first && <DateTile session={first} image={event.themeImage} />}
      <span className="cev-row__text">
        <span className="cev-row__title">{event.title}</span>
        <span className="cev-row__meta">{eventMeta(event)}</span>
      </span>
    </>
  )
}

/* ── Add Events drawer (Figma 10113:206345) ─────────────────────────────── */

interface AddEventsDrawerProps {
  open: boolean
  onClose: () => void
  /** Events already in this course. */
  selected: string[]
  onToggle: (eventId: string) => void
}

/** Course events the admin can add to the course. Add and Remove apply at once. */
export function AddEventsDrawer({ open, onClose, selected, onToggle }: AddEventsDrawerProps) {
  const state = useEventsState()
  const events = state.events
    .filter((e) => e.kind === 'course' && e.status === 'active')
    .sort((a, b) => (sortedSessions(a)[0]?.date ?? '').localeCompare(sortedSessions(b)[0]?.date ?? ''))

  return (
    <SideDrawer open={open} onClose={onClose} title="Add Events">
      <p className="cev-intro">
        Course events are linked to course enrolment. Learners who enrol in this course are invited to its events.{' '}
        <Button
          hierarchy="link"
          size="sm"
          trailingIcon={<ExportSquare size={16} color="currentColor" variant="Linear" />}
          onClick={() => window.open('/manage/events/new?type=in_person&kind=course', '_blank', 'noopener')}
        >
          Create New Event
        </Button>
      </p>
      {events.length === 0 ? (
        <p className="cev-intro">There are no course events yet.</p>
      ) : (
        <ul className="cev-list">
          {events.map((e) => {
            const added = selected.includes(e.id)
            return (
              <li key={e.id} className="cev-row">
                <EventRowMain event={e} />
                {added ? (
                  <Button size="sm" hierarchy="tertiary" onClick={() => onToggle(e.id)}>
                    Remove
                  </Button>
                ) : (
                  <Button size="sm" hierarchy="secondary" onClick={() => onToggle(e.id)}>
                    Add
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </SideDrawer>
  )
}

/* ── Events block on Course Content ─────────────────────────────────────── */

interface CourseEventsBlockProps {
  eventIds: string[]
  onOpen: (eventId: string) => void
  onRemove: (eventId: string) => void
}

/** The course's events, below the lessons. Hidden when the course has none. */
export function CourseEventsBlock({ eventIds, onOpen, onRemove }: CourseEventsBlockProps) {
  const state = useEventsState()
  const events = eventIds.map((id) => state.events.find((e) => e.id === id)).filter((e): e is EventItem => !!e)
  if (events.length === 0) return null
  return (
    <section className="cev-block" aria-label="Events">
      <h3 className="cev-block__title">Events</h3>
      <ul className="cev-list">
        {events.map((e) => (
          <li key={e.id} className="cev-row cev-row--card">
            <button type="button" className="cev-row__open" onClick={() => onOpen(e.id)}>
              <EventRowMain event={e} />
            </button>
            <Tooltip icon={false} text="Remove event" position="Top">
              <button type="button" className="eva-icon-btn eva-icon-btn--danger" aria-label={`Remove ${e.title}`} onClick={() => onRemove(e.id)}>
                <Trash size={20} color="currentColor" variant="Linear" />
              </button>
            </Tooltip>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ── Event preview drawer ───────────────────────────────────────────────── */

/** Read-only view of a course event: its sessions, no actions. */
export function EventPreviewDrawer({ eventId, onClose }: { eventId: string | null; onClose: () => void }) {
  const state = useEventsState()
  // Keep the last event while the drawer slides out.
  const lastId = useRef(eventId)
  if (eventId) lastId.current = eventId
  const event = state.events.find((e) => e.id === lastId.current)
  return (
    <SideDrawer
      open={!!eventId && !!event}
      onClose={onClose}
      title={event?.title}
      subtitle={event ? <EventTypeLabel event={event} /> : undefined}
      footer={
        event && (
          <Button trailingIcon={<ArrowRight size={20} color="currentColor" variant="Linear" />} onClick={() => openEventPage(event.id)}>
            Edit Event
          </Button>
        )
      }
    >
      {event && (
        <div className="cev-sessions">
          {sortedSessions(event).map((s) => (
            <SessionCard key={s.id} event={event} session={s} learners={sessionLearnerCount(state, s.id)} meetingTool={state.meetingTool} />
          ))}
        </div>
      )}
    </SideDrawer>
  )
}
