import { useState } from 'react'
import { Edit2, TickSquare } from 'iconsax-react'
import Button from '@/components/Button/Button'
import Tooltip from '@/components/Tooltip/Tooltip'
import Table, { type Column } from '@/components/Table/Table'
import {
  attendanceStats,
  courseEvents,
  distinctCount,
  isSessionFuture,
  moreSuffix,
  sortedSessions,
  useEventsState,
  type EventItem,
} from '@/data/events'
import MarkAttendanceDrawer from '@/pages/event-admin/MarkAttendanceDrawer'
import { openEventPage } from './CourseEvents'
import '@/pages/event-admin/EventAdmin.css'
import './CourseEvents.css'

/** Has the event started? Attendance can be marked from the first session's day. */
const started = (e: EventItem) => {
  const [first] = sortedSessions(e)
  return !!first && !isSessionFuture(first)
}

/**
 * Course page Events tab (Figma 10113:208322): the course's events with their
 * attendance. Mark Attendance opens the same drawer as the event page.
 */
function CourseEventsTab({ courseTitle, onToast }: { courseTitle: string; onToast: (message: string) => void }) {
  const state = useEventsState()
  const events = courseEvents(state, courseTitle)
  // The drawer keeps its event while it slides out, so open is a separate flag.
  const [marking, setMarking] = useState<EventItem | null>(null)
  const [markOpen, setMarkOpen] = useState(false)

  const columns: Column<EventItem>[] = [
    {
      key: 'name',
      header: 'Event name',
      width: '1 0 240px',
      render: (e) => (
        <span className="tbl-stack">
          <span className="primary">{e.title}</span>
          <span className="supporting">
            {e.sessions.length} {e.sessions.length === 1 ? 'session' : 'sessions'}
          </span>
        </span>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      width: '0 0 120px',
      render: (e) => {
        const d = new Date(`${sortedSessions(e)[0].date}T00:00:00`)
        return (
          <span className="tbl-date">
            <span className="day">
              {d.toLocaleString('en-US', { month: 'short' })} {d.getDate()},
            </span>
            <span className="year">{d.getFullYear()}</span>
          </span>
        )
      },
    },
    {
      key: 'location',
      header: 'Location',
      width: '1 0 200px',
      render: (e) => `${sortedSessions(e)[0].location ?? '-'}${moreSuffix(distinctCount(e, 'location'), 'location')}`,
    },
    {
      key: 'attendance',
      header: 'Attendance',
      width: '0 0 140px',
      render: (e) => {
        const st = attendanceStats(state, e.id)
        if (!st.marked) return '-'
        return (
          <span className="tbl-stack">
            <span className="primary">{st.pct}%</span>
            <span className="supporting">
              {st.attended} {st.attended === 1 ? 'attendee' : 'attendees'}
            </span>
          </span>
        )
      },
    },
    {
      key: 'actions',
      header: '',
      width: '0 0 auto',
      align: 'right',
      render: (e) => (
        <span className="cev-tab__actions">
          <Tooltip icon={false} text="You can mark attendance when the event starts" position="Top" disabled={started(e)}>
            <Button
              size="sm"
              hierarchy="secondary"
              icon={<TickSquare size={16} color="currentColor" variant="Linear" />}
              disabled={!started(e)}
              onClick={() => {
                setMarking(e)
                setMarkOpen(true)
              }}
            >
              Mark Attendance
            </Button>
          </Tooltip>
          <Tooltip icon={false} text="Edit event" position="Top">
            <button type="button" className="eva-icon-btn" aria-label={`Edit ${e.title}`} onClick={() => openEventPage(e.id)}>
              <Edit2 size={20} color="currentColor" variant="Linear" />
            </button>
          </Tooltip>
        </span>
      ),
    },
  ]

  return (
    <section className="cev-tab" aria-label="Events">
      <Table columns={columns} rows={events} getRowKey={(e) => e.id} />
      {marking && (
        <MarkAttendanceDrawer
          key={marking.id}
          open={markOpen}
          event={marking}
          onClose={() => setMarkOpen(false)}
          onSaved={() => {
            setMarkOpen(false)
            onToast('Attendance marked successfully!')
          }}
        />
      )}
    </section>
  )
}

export default CourseEventsTab
