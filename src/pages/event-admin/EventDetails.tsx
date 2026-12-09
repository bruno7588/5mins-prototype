import { useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Add, Copy, Danger, Edit2, Global, Location, Lock, Routing, Trash, Link21 } from 'iconsax-react'
import LeftSidebar from '@/components/LeftSidebar/LeftSidebar'
import Breadcrumb from '@/components/Breadcrumb/Breadcrumb'
import Badge from '@/components/Badge/Badge'
import Button from '@/components/Button/Button'
import Tabs from '@/components/Tabs/Tabs'
import Tooltip from '@/components/Tooltip/Tooltip'
import Avatar from '@/components/Avatar/Avatar'
import RowActionsMenu from '@/components/RowActionsMenu/RowActionsMenu'
import ConfirmModal from '@/components/ConfirmModal/ConfirmModal'
import ToastContainer, { useToast } from '@/components/Toast/Toast'
import MoreIcon from '@/components/icons/MoreIcon'
import {
  cancelEvent,
  deleteSession,
  hasLiveInvite,
  sessionLearnerCount,
  sortedSessions,
  useEventsState,
  deliveredBySummary,
  type EventSession,
} from '@/data/events'
import { EventTypeLabel, SessionCard } from './EventBits'
import SessionDrawer from './SessionDrawer'
import EditEventDrawer from './EditEventDrawer'
import LearnersTab from './LearnersTab'
import LinkedCourses from './LinkedCourses'
import './EventAdmin.css'

type Tab = 'sessions' | 'learners' | 'overview'

/** The admin event page: Sessions, Learners and Overview (Figma 10113:204628). */
function EventDetails() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const state = useEventsState()
  const { toasts, show } = useToast()
  const event = state.events.find((e) => e.id === id)

  const [editOpen, setEditOpen] = useState(false)
  const [sessionDrawer, setSessionDrawer] = useState<{ open: boolean; session: EventSession | null }>({ open: false, session: null })
  const [deleting, setDeleting] = useState<EventSession | null>(null)
  const [cancelOpen, setCancelOpen] = useState(false)

  // Toast handed over by the create page (new or duplicated event).
  const location = useLocation()
  const handoverShown = useRef(false)
  useEffect(() => {
    const toast = (location.state as { toast?: string } | null)?.toast
    if (!toast || handoverShown.current) return
    handoverShown.current = true
    show('success', toast)
    navigate(location.pathname + location.search, { replace: true, state: null })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!event) return <Navigate to="/manage/events" replace />

  const tab = (params.get('tab') as Tab) || 'sessions'
  const selectTab = (key: string) => setParams({ tab: key }, { replace: true })
  const sessions = sortedSessions(event)
  const cancelled = event.status === 'cancelled'

  const copy = (text: string, message: string) => {
    navigator.clipboard?.writeText(text).catch(() => undefined)
    show('success', message)
  }

  return (
    <div className="eva-layout">
      <LeftSidebar />
      <main className="eva-main eva-main--details">
        <Breadcrumb items={[{ label: 'Events', onClick: () => navigate('/manage/events') }, { label: event.title }]} />

        <header className="eva-header">
          <div className="eva-header__top">
            <div className="eva-header__meta">
              <EventTypeLabel event={event} />
              <Badge
                type="informative"
                icon
                customIcon={
                  event.kind === 'course' ? (
                    <Routing size={16} color="currentColor" variant="Linear" />
                  ) : (
                    <Location size={16} color="currentColor" variant="Linear" />
                  )
                }
                label={event.kind === 'course' ? 'Course Event' : 'Standalone Event'}
              />
              {/* Standalone events show who can see them: Public, or Invite Only (no value = invite only). */}
              {event.kind === 'standalone' && (
                <Badge
                  type="in-progress"
                  icon
                  customIcon={
                    event.availability === 'public' ? (
                      <Global size={16} color="currentColor" variant="Linear" />
                    ) : (
                      <Lock size={16} color="currentColor" variant="Linear" />
                    )
                  }
                  label={event.availability === 'public' ? 'Public' : 'Invite Only'}
                />
              )}
              {cancelled && <Badge type="error" icon={false} label="Cancelled" />}
            </div>
            {!cancelled && (
              <div className="eva-header__ctas">
                <RowActionsMenu
                  ariaLabel="More options"
                  triggerClassName="eva-icon-btn"
                  triggerContent={<MoreIcon size={24} color="var(--text-secondary)" />}
                  items={[
                    { key: 'copy', label: 'Copy event link', icon: <Link21 size={20} color="var(--text-primary)" variant="Linear" /> },
                    { key: 'duplicate', label: 'Duplicate event', icon: <Copy size={20} color="var(--text-primary)" variant="Linear" /> },
                    { key: 'cancel', label: 'Cancel event', danger: true, icon: <Trash size={20} color="var(--text-error)" variant="Linear" /> },
                  ]}
                  onSelect={(key) => {
                    if (key === 'copy') copy(`${window.location.origin}/events?event=${event.id}`, 'Event link copied to clipboard')
                    if (key === 'duplicate') navigate(`/manage/events/new?from=${event.id}`)
                    if (key === 'cancel') setCancelOpen(true)
                  }}
                />
                <Button onClick={() => setEditOpen(true)}>
                  Edit Details
                </Button>
              </div>
            )}
          </div>
          <div className="eva-header__headline">
            <h2 className="eva-title">{event.title}</h2>
            {event.delivery === 'online' && event.passcode && (
              <div className="eva-passcode">
                Passcode: {event.passcode}
                <Tooltip icon={false} text="Copy passcode" position="Top">
                  <button
                    type="button"
                    className="eva-icon-btn eva-icon-btn--sm"
                    aria-label="Copy passcode"
                    onClick={() => copy(event.passcode!, 'Passcode copied to clipboard')}
                  >
                    <Copy size={16} color="var(--text-secondary)" variant="Linear" />
                  </button>
                </Tooltip>
              </div>
            )}
          </div>
          <div className="eva-divider" aria-hidden="true" />
          <Tabs
            items={[
              { key: 'sessions', label: 'Sessions' },
              { key: 'learners', label: 'Learners' },
              { key: 'overview', label: 'Overview' },
            ]}
            activeKey={tab}
            onChange={selectTab}
            ariaLabel="Event sections"
          />
        </header>

        {tab === 'sessions' && (
          <section className="eva-sessions" aria-label="Sessions">
            {sessions.map((s) => (
              <SessionCard
                key={s.id}
                event={event}
                session={s}
                learners={sessionLearnerCount(state, s.id)}
                meetingTool={state.meetingTool}
                actions={
                  cancelled ? undefined : (
                    <>
                      {sessions.length > 1 && (
                        <Tooltip icon={false} text="Delete session" position="Top">
                          <button
                            type="button"
                            className="eva-icon-btn eva-icon-btn--danger"
                            aria-label={`Delete ${s.name}`}
                            onClick={() => setDeleting(s)}
                          >
                            <Trash size={20} color="currentColor" variant="Linear" />
                          </button>
                        </Tooltip>
                      )}
                      <Tooltip icon={false} text="Edit session" position="Top">
                        <button
                          type="button"
                          className="eva-icon-btn"
                          aria-label={`Edit ${s.name}`}
                          onClick={() => setSessionDrawer({ open: true, session: s })}
                        >
                          <Edit2 size={20} color="currentColor" variant="Linear" />
                        </button>
                      </Tooltip>
                    </>
                  )
                }
              />
            ))}
            {!cancelled && (
              <Button
                hierarchy="text-2"
                icon={<Add size={20} color="currentColor" variant="Linear" />}
                onClick={() => setSessionDrawer({ open: true, session: null })}
              >
                Add Session
              </Button>
            )}
          </section>
        )}

        {tab === 'learners' && <LearnersTab event={event} onToast={(m) => show('success', m)} />}

        {tab === 'overview' && (
          <section className="eva-overview" aria-label="Overview">
            <div className="eva-overview__block">
              <h3 className="eva-section-title">About the event</h3>
              {event.description ? (
                event.description.split('\n\n').map((p, i) => (
                  <p key={i} className="eva-overview__text">
                    {p}
                  </p>
                ))
              ) : (
                <p className="eva-overview__text eva-overview__text--empty">No description yet.</p>
              )}
              <span className="eva-organizer">
                <Avatar name={event.organizer} size={32} />
                Organised by {event.organizer}
              </span>
            </div>
            <div className="eva-overview__block">
              <h3 className="eva-section-title">Delivered by</h3>
              <p className="eva-overview__text">{deliveredBySummary(event)}</p>
            </div>
            {event.kind === 'course' && <LinkedCourses event={event} />}
          </section>
        )}
      </main>

      <EditEventDrawer
        open={editOpen}
        event={event}
        onClose={() => setEditOpen(false)}
        onSaved={() => {
          setEditOpen(false)
          show('success', 'Event details updated')
        }}
      />
      <SessionDrawer
        open={sessionDrawer.open}
        event={event}
        session={sessionDrawer.session}
        onClose={() => setSessionDrawer((d) => ({ ...d, open: false }))}
        onSaved={(m) => {
          setSessionDrawer((d) => ({ ...d, open: false }))
          show('success', m)
        }}
      />

      <ConfirmModal open={!!deleting} onClose={() => setDeleting(null)} ariaLabel="Delete session">
        {deleting && (
          <>
            <div className="confirm-modal-header confirm-modal-header--center">
              <div className="confirm-modal-icon">
                <Danger size={56} color="var(--danger-500)" variant="Linear" />
              </div>
              <h2 className="confirm-modal-title">Delete {deleting.name}</h2>
              <p className="confirm-modal-body">
                Learners might be registered to attend this session
              </p>
              {hasLiveInvite(deleting) && <p className="confirm-modal-body">The instructor gets a cancellation email.</p>}
            </div>
            <div className="confirm-modal-actions">
              <Button hierarchy="tertiary" onClick={() => setDeleting(null)}>
                Cancel
              </Button>
              <Button
                intent="danger"
                onClick={() => {
                  const name = deleting.name
                  deleteSession(event.id, deleting.id)
                  setDeleting(null)
                  show('success', `${name} deleted`)
                }}
              >
                Delete Session
              </Button>
            </div>
          </>
        )}
      </ConfirmModal>

      <ConfirmModal open={cancelOpen} onClose={() => setCancelOpen(false)} ariaLabel="Cancel event">
        <div className="confirm-modal-header confirm-modal-header--center">
          <div className="confirm-modal-icon">
            <Danger size={56} color="var(--danger-500)" variant="Linear" />
          </div>
          <h2 className="confirm-modal-title">Cancel event?</h2>
          <p className="confirm-modal-body">{event.title}</p>
          {/* Learners already get a cancellation email; instructors only when their invite was sent (DES-377). */}
          <p className="confirm-modal-body">
            {event.sessions.some((s) => hasLiveInvite(s))
              ? 'All invited learners and instructors get a cancellation email.'
              : 'All invited learners get a cancellation email.'}
          </p>
        </div>
        <div className="confirm-modal-actions">
          <Button hierarchy="tertiary" onClick={() => setCancelOpen(false)}>
            Discard
          </Button>
          <Button
            intent="danger"
            onClick={() => {
              cancelEvent(event.id)
              setCancelOpen(false)
              navigate('/manage/events', { state: { toast: 'Event cancelled' } })
            }}
          >
            Cancel Event
          </Button>
        </div>
      </ConfirmModal>

      <ToastContainer toasts={toasts} />
    </div>
  )
}

export default EventDetails
