import { useRef, useState } from 'react'
import { ArrowDown2, CalendarAdd, CloseCircle, Copy, Danger, TickCircle } from 'iconsax-react'
import Button from '@/components/Button/Button'
import Badge from '@/components/Badge/Badge'
import Avatar from '@/components/Avatar/Avatar'
import AvatarGroup from '@/components/AvatarGroup/AvatarGroup'
import Tooltip from '@/components/Tooltip/Tooltip'
import SideDrawer from '@/components/SideDrawer/SideDrawer'
import ConfirmModal from '@/components/ConfirmModal/ConfirmModal'
import RowActionsMenu from '@/components/RowActionsMenu/RowActionsMenu'
import ToastContainer, { useToast } from '@/components/Toast/Toast'
import {
  EVENT_LEARNER,
  eventInvites,
  eventPerson,
  isSessionFuture,
  joinMeeting,
  registerForSession,
  sessionLearnerCount,
  sessionShortLabel,
  setOwnAttendance,
  sortedSessions,
  useEventsState,
  type EventSession,
} from '@/data/events'
import { SessionCard } from '@/pages/event-admin/EventBits'
import { attendanceSession, myInvite } from '@/pages/events/learnerEvents'
import '@/pages/event-admin/EventAdmin.css'
import './EventDetailsDrawer.css'

interface Props {
  open: boolean
  /** Events-store id; null when closed. */
  eventId: string | null
  onClose: () => void
}

type Confirm =
  | { kind: 'switch'; from: EventSession; to: EventSession }
  | { kind: 'attended' | 'missed'; session: EventSession }

/**
 * The learner's event drawer (Figma 10113:209004 and the event-day screens): one card
 * per session, register on one session only, then mark attendance on the day.
 */
function EventDetailsDrawer({ open, eventId: liveId, onClose }: Props) {
  // The parent clears the id on close; keep the last one so the exit slide still shows it.
  const lastId = useRef(liveId)
  if (open && liveId) lastId.current = liveId
  const state = useEventsState()
  const { toasts, show } = useToast()
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const [whoOpen, setWhoOpen] = useState(false)

  const event = state.events.find((e) => e.id === lastId.current)
  if (!event) return <ToastContainer toasts={toasts} />

  const me = EVENT_LEARNER.id
  const invite = myInvite(state, event.id)
  const sessions = sortedSessions(event)
  const multi = sessions.length > 1
  const marked = invite && invite.attendance !== 'unmarked'
  const markOn = attendanceSession(event, invite)
  const registered = sessions.find((s) => s.id === invite?.sessionId)
  const online = event.delivery === 'online'
  const attendees = eventInvites(state, event.id)

  const register = (s: EventSession) => {
    if (registered && registered.id !== s.id) return setConfirm({ kind: 'switch', from: registered, to: s })
    registerForSession(event.id, me, s.id)
    show('success', 'Thank you for registering')
  }

  const calendarMenu = (s: EventSession) => (
    <Tooltip icon={false} text="Add to calendar" position="Top">
      <RowActionsMenu
        ariaLabel={`Add ${s.name} to calendar`}
        triggerClassName="eva-icon-btn"
        triggerContent={<CalendarAdd size={20} color="var(--text-primary)" variant="Linear" />}
        items={[
          { key: 'google', label: 'Google Calendar' },
          { key: 'outlook', label: 'Outlook Calendar' },
        ]}
        onSelect={() => undefined}
      />
    </Tooltip>
  )

  /** The one control for this session, from the learner's state (none = no button). */
  const sessionAction = (s: EventSession) => {
    if (marked && markOn?.id === s.id) {
      return invite!.attendance === 'attended' ? (
        <Badge type="success" label="Attended" customIcon={<TickCircle size={16} color="currentColor" variant="Linear" />} />
      ) : (
        <Badge type="error" label="Didn't Attend" customIcon={<CloseCircle size={16} color="currentColor" variant="Linear" />} />
      )
    }
    if (marked) return null
    if (markOn?.id === s.id && !isSessionFuture(s)) {
      return (
        <RowActionsMenu
          ariaLabel="Mark attendance"
          triggerClassName="ds-btn ds-btn--md ds-btn--filled ds-btn--has-trailing"
          triggerContent={
            <>
              <span className="ds-btn__label">Mark Attendance</span>
              <span className="ds-btn__icon ds-btn__chevron">
                <ArrowDown2 size={20} color="currentColor" variant="Linear" />
              </span>
            </>
          }
          items={[
            { key: 'attended', label: 'Attended', icon: <TickCircle size={20} color="var(--text-primary)" variant="Linear" /> },
            { key: 'missed', label: "Didn't Attend", icon: <CloseCircle size={20} color="var(--text-primary)" variant="Linear" /> },
          ]}
          onSelect={(key) => setConfirm({ kind: key as 'attended' | 'missed', session: s })}
        />
      )
    }
    // Once the learner's own session has started, the other sessions offer nothing.
    if (!isSessionFuture(s) || (markOn && !isSessionFuture(markOn))) return null
    if (registered?.id === s.id) {
      return online ? (
        <Button onClick={() => joinMeeting(state.meetingTool)}>Join Event</Button>
      ) : (
        <Button hierarchy="secondary" icon={<TickCircle size={20} color="currentColor" variant="Linear" />} aria-disabled="true">
          Registered
        </Button>
      )
    }
    return <Button onClick={() => register(s)}>Register</Button>
  }

  // One helper line under the sessions; gone once attendance is marked.
  const helper = marked
    ? null
    : markOn && !isSessionFuture(markOn)
      ? 'We hope you enjoyed the event! Mark attendance to wrap things up.'
      : registered
        ? 'Thanks for joining! On the day of the event, come back to mark attendance.'
        : multi
          ? 'You can only register for one session of this event!'
          : null

  const shown = attendees.slice(0, 5)

  return (
    <>
      <SideDrawer open={open} onClose={onClose} title={event.title} className="event-drawer">
        <div className="lev-sessions">
          {sessions.map((s) => (
            <SessionCard
              key={s.id}
              event={event}
              session={s}
              learners={sessionLearnerCount(state, s.id)}
              meetingTool={state.meetingTool}
              actions={
                <>
                  {isSessionFuture(s) && calendarMenu(s)}
                  {sessionAction(s)}
                </>
              }
            />
          ))}
          {helper && <p className="lev-helper">{helper}</p>}
          {online && registered && event.passcode && (
            <div className="lev-passcode">
              Passcode: {event.passcode}
              <Tooltip icon={false} text="Copy passcode" position="Top">
                <button
                  type="button"
                  className="eva-icon-btn eva-icon-btn--sm"
                  aria-label="Copy passcode"
                  onClick={() => {
                    navigator.clipboard?.writeText(event.passcode!).catch(() => undefined)
                    show('success', 'Passcode copied to clipboard')
                  }}
                >
                  <Copy size={16} color="var(--text-secondary)" variant="Linear" />
                </button>
              </Tooltip>
            </div>
          )}
        </div>

        <section className="event-drawer__section">
          <h3 className="event-drawer__section-title">About the event</h3>
          {event.description && <p className="event-drawer__description">{event.description}</p>}
          <span className="eva-organizer">
            <Avatar name={event.organizer} size={32} />
            Organised by {event.organizer}
          </span>
        </section>

        {attendees.length > 0 && (
          <section className="event-drawer__attending">
            <h4 className="event-drawer__attending-title">Who's attending</h4>
            <Tooltip icon={false} text="See who's attending" position="Top">
              <button type="button" className="lev-who" aria-label={`See who's attending (${attendees.length})`} onClick={() => setWhoOpen(true)}>
                <AvatarGroup size={32} remaining={attendees.length - shown.length}>
                  {shown.map((a) => (
                    <Avatar key={a.personId} name={eventPerson(a.personId).name} size={32} />
                  ))}
                </AvatarGroup>
              </button>
            </Tooltip>
          </section>
        )}
      </SideDrawer>

      <ConfirmModal open={confirm?.kind === 'switch'} onClose={() => setConfirm(null)} ariaLabel="Switch session">
        {confirm?.kind === 'switch' && (
          <>
            <div className="confirm-modal-header confirm-modal-header--center">
              <div className="confirm-modal-icon">
                <Danger size={56} color="var(--warning-500)" variant="Linear" />
              </div>
              <h2 className="confirm-modal-title">You're already registered on another session!</h2>
              <p className="confirm-modal-body">
                You're currently registered for {confirm.from.name}. Switching to {confirm.to.name} will cancel your existing
                registration. Do you want to proceed?
              </p>
            </div>
            <div className="confirm-modal-actions">
              <Button hierarchy="tertiary" onClick={() => setConfirm(null)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  registerForSession(event.id, me, confirm.to.id)
                  setConfirm(null)
                  show('success', 'Thank you for registering')
                }}
              >
                Register on {confirm.to.name}
              </Button>
            </div>
          </>
        )}
      </ConfirmModal>

      <ConfirmModal
        open={confirm?.kind === 'attended' || confirm?.kind === 'missed'}
        onClose={() => setConfirm(null)}
        ariaLabel="Mark attendance"
      >
        {(confirm?.kind === 'attended' || confirm?.kind === 'missed') && (
          <>
            <div className="confirm-modal-header confirm-modal-header--center">
              <h2 className="confirm-modal-title">{confirm.kind === 'attended' ? 'Mark as Attended' : "Mark as Didn't Attend"}</h2>
            </div>
            <div className="lev-summary">
              <span className="lev-summary__title">{event.title}</span>
              <span className="lev-summary__meta">
                {multi ? `${confirm.session.name} · ` : ''}
                {sessionShortLabel(confirm.session)}
              </span>
            </div>
            <div className="confirm-modal-actions">
              <Button hierarchy="tertiary" onClick={() => setConfirm(null)}>
                Cancel
              </Button>
              <Button
                intent={confirm.kind === 'attended' ? 'success' : 'danger'}
                onClick={() => {
                  setOwnAttendance(event.id, me, confirm.session.id, confirm.kind === 'attended' ? 'attended' : 'not_attended')
                  setConfirm(null)
                  show(
                    'success',
                    confirm.kind === 'attended' ? "You're marked as attended - thanks for joining!" : "You're marked as Didn't Attend",
                  )
                }}
              >
                {confirm.kind === 'attended' ? 'Attended' : "Didn't Attend"}
              </Button>
            </div>
          </>
        )}
      </ConfirmModal>

      <ConfirmModal open={whoOpen} onClose={() => setWhoOpen(false)} closable ariaLabel="Who's attending">
        <div className="confirm-modal-header">
          <h2 className="confirm-modal-title">Who's attending</h2>
        </div>
        <ul className="lev-who-list">
          {attendees.map((a) => {
            const p = eventPerson(a.personId)
            return (
              <li key={a.personId} className="lev-who-list__item">
                <Avatar name={p.name} size={32} />
                <span>{p.name}</span>
              </li>
            )
          })}
        </ul>
      </ConfirmModal>

      <ToastContainer toasts={toasts} />
    </>
  )
}

export default EventDetailsDrawer
