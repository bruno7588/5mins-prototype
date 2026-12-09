import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Add, Location, Video } from 'iconsax-react'
import LeftSidebar from '@/components/LeftSidebar/LeftSidebar'
import Button from '@/components/Button/Button'
import RowActionsMenu from '@/components/RowActionsMenu/RowActionsMenu'
import EmptyState from '@/components/EmptyState/EmptyState'
import Search from '@/components/Search/Search'
import noResults from '@/assets/empty-state-illustrations/no-results.svg'
import ToastContainer, { useToast } from '@/components/Toast/Toast'
import emptyBox from '@/assets/empty-state-illustrations/empty-box.svg'
import { EventCard } from '../calendar/CalendarView'
import { MEETING_TOOL_LABEL, eventsCsv, isEventPast, sortedSessions, startsInDays, useEventsState, type EventItem } from '@/data/events'
import CsvIcon from '@/components/icons/CsvIcon'
import { useDownload } from '@/hooks/useDownload'
import { toCardItem } from './eventCard'
import '../calendar/CalendarView.css'
import './EventAdmin.css'

/** The Create Event menu: in-person or online (Figma 10113:204475 / 204501). */
export function CreateEventMenu({ label = 'Create Event' }: { label?: string }) {
  const navigate = useNavigate()
  const { meetingTool } = useEventsState()
  return (
    <RowActionsMenu
      ariaLabel={label}
      caret={false}
      triggerClassName="ds-btn ds-btn--md ds-btn--filled ds-btn--has-icon"
      triggerContent={
        <>
          <span className="ds-btn__icon">
            <Add size={20} color="currentColor" variant="Linear" />
          </span>
          <span className="ds-btn__label">{label}</span>
        </>
      }
      items={[
        {
          key: 'in_person',
          label: 'In-Person Event',
          description: 'Happens at a physical location',
          icon: <Location size={20} color="var(--text-primary)" variant="Linear" />,
        },
        {
          key: 'online',
          label: 'Online Event',
          description: meetingTool
            ? `Learners will join you virtually via ${MEETING_TOOL_LABEL[meetingTool]}`
            : 'Connect with Zoom, Google Meet, or MS Teams',
          icon: <Video size={20} color="var(--text-primary)" variant="Linear" />,
        },
      ]}
      onSelect={(key) => {
        if (key === 'online' && !meetingTool) navigate('/manage/events/connect')
        else navigate(`/manage/events/new?type=${key}`)
      }}
    />
  )
}

/** Lower-case and strip accents, so "jose" finds "José". */
const fold = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function EventsList() {
  const navigate = useNavigate()
  const location = useLocation()
  const state = useEventsState()
  const { toasts, show } = useToast()
  const download = useDownload((m) => show('success', m))
  const [query, setQuery] = useState('')

  // Toast handed over by another page (connect a tool, cancel an event).
  const handoverShown = useRef(false)
  useEffect(() => {
    const toast = (location.state as { toast?: string } | null)?.toast
    if (!toast || handoverShown.current) return
    handoverShown.current = true
    show('success', toast)
    navigate('.', { replace: true, state: null })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Two sections, like production: upcoming soonest first, previous most recent first.
  // A cancelled event is removed from the events page (it stays in the CSV export).
  const events = useMemo(() => state.events.filter((e) => e.status !== 'cancelled'), [state.events])
  // DES-376: match name, instructor and location (or meeting tool), any session, ignoring case and accents.
  const needle = fold(query.trim())
  const matches = (e: EventItem) => {
    if (!needle) return true
    const tool = e.delivery === 'online' && state.meetingTool ? MEETING_TOOL_LABEL[state.meetingTool] : ''
    const haystack = [e.title, tool, ...e.sessions.flatMap((x) => [x.instructor ?? '', x.location ?? ''])]
    return haystack.some((v) => fold(v).includes(needle))
  }
  const { upcoming, previous } = useMemo(() => {
    const start = (e: EventItem) => sortedSessions(e)[0]?.date ?? ''
    const shown = events.filter(matches)
    return {
      upcoming: shown.filter((e) => !isEventPast(e)).sort((a, b) => start(a).localeCompare(start(b))),
      previous: shown.filter((e) => isEventPast(e)).sort((a, b) => start(b).localeCompare(start(a))),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events, needle, state.meetingTool])

  const card = (e: EventItem, tab: 'upcoming' | 'past') => {
    const days = startsInDays(e)
    return (
      <EventCard
        key={e.id}
        item={toCardItem(state, e)}
        tab={tab}
        countdown={tab === 'upcoming' && e.status === 'active' && days >= 0 ? days : null}
        onClick={() => navigate(`/manage/events/${e.id}`)}
        action={
          <Button hierarchy="secondary" onClick={() => navigate(`/manage/events/${e.id}`)}>
            Manage Event
          </Button>
        }
      />
    )
  }

  return (
    <div className="eva-layout">
      <LeftSidebar />
      <main className="eva-main">
        <header className="eva-list-header">
          <h2 className="eva-list-title">Events</h2>
          {/* Create Event stays in the header when the list is empty, so online is offered too. */}
          <div className="eva-list-header__actions">
            {events.length > 0 && (
              <Button
                hierarchy="tertiary"
                icon={<CsvIcon size={20} color="currentColor" />}
                loading={download.isBusy('events')}
                onClick={() =>
                  download.start('events', 'Events exported', () => {
                    const url = URL.createObjectURL(new Blob([eventsCsv(state, events)], { type: 'text/csv;charset=utf-8' }))
                    const a = document.createElement('a')
                    a.href = url
                    a.download = 'events.csv'
                    a.click()
                    URL.revokeObjectURL(url)
                  })
                }
              >
                Export CSV
              </Button>
            )}
            <CreateEventMenu />
          </div>
        </header>
        <div className="eva-divider eva-divider--list" aria-hidden="true" />

        {events.length === 0 ? (
          <EmptyState
            illustration={<img src={emptyBox} alt="" width={72} height={72} />}
            title="No upcoming events!"
            description="To schedule a new event, click Create Event."
          />
        ) : (
          <div className="eva-sections">
            <Search
              value={query}
              onChange={setQuery}
              onClear={() => setQuery('')}
              size="M"
              placeholder="Search events"
              ariaLabel="Search events by name, instructor or location"
              className="eva-list-search"
            />
            {upcoming.length === 0 && previous.length === 0 && (
              <EmptyState
                illustration={<img src={noResults} alt="" width={72} height={72} />}
                title="No events found"
                description="Search by event name, instructor or location."
                secondaryAction={{ label: 'Clear Search', onClick: () => setQuery('') }}
              />
            )}
            {upcoming.length > 0 && (
              <section className="eva-list-section" aria-labelledby="eva-upcoming">
                <h3 id="eva-upcoming" className="eva-section-title">Upcoming events</h3>
                <div className="eva-card-list ev-list">{upcoming.map((e) => card(e, 'upcoming'))}</div>
              </section>
            )}
            {previous.length > 0 && (
              <section className="eva-list-section" aria-labelledby="eva-previous">
                <h3 id="eva-previous" className="eva-section-title">Previous events</h3>
                <div className="eva-card-list ev-list">{previous.map((e) => card(e, 'past'))}</div>
              </section>
            )}
          </div>
        )}
      </main>
      <ToastContainer toasts={toasts} />
    </div>
  )
}

export default EventsList
