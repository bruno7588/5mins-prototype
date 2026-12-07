import { useMemo, useState } from 'react'
import { Add, CloseCircle, People, TickCircle, Trash } from 'iconsax-react'
import StatTile from '@/components/StatTile/StatTile'
import Button from '@/components/Button/Button'
import Search from '@/components/Search/Search'
import Table, { type Column } from '@/components/Table/Table'
import Tooltip from '@/components/Tooltip/Tooltip'
import EmptyState from '@/components/EmptyState/EmptyState'
import CsvIcon from '@/components/icons/CsvIcon'
import { useDownload } from '@/hooks/useDownload'
import addUsersIllustration from '@/assets/empty-state-illustrations/add-users.svg'
import {
  attendanceCsv,
  attendanceStats,
  eventInvites,
  eventPerson,
  removeInvite,
  sessionShortLabel,
  useEventsState,
  type Attendance,
  type EventItem,
} from '@/data/events'
import InviteLearnersDrawer from './InviteLearnersDrawer'
import MarkAttendanceDrawer from './MarkAttendanceDrawer'

interface Row {
  personId: string
  name: string
  email: string
  team: string
  sessionName: string | null
  sessionLabel: string | null
  attendance: Attendance
}

type SortKey = 'name' | 'email' | 'team' | 'session'
const PAGE = 10

/** Yes / No pills: the marked one fills green or red; read-only here, marked in the drawer. */
export function AttendancePills({ value }: { value: Attendance }) {
  return (
    <span className="eva-yn" role="status" aria-label={value === 'attended' ? 'Attended' : value === 'not_attended' ? "Didn't attend" : 'Not marked'}>
      <span className={`eva-yn__pill${value === 'attended' ? ' eva-yn__pill--yes' : ''}`} aria-hidden="true">
        <TickCircle size={16} color="currentColor" variant="Linear" />
        Yes
      </span>
      <span className={`eva-yn__pill${value === 'not_attended' ? ' eva-yn__pill--no' : ''}`} aria-hidden="true">
        <CloseCircle size={16} color="currentColor" variant="Linear" />
        No
      </span>
    </span>
  )
}

const csvName = (title: string) => `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-attendance.csv`

/** Learners tab (Figma 10113:216444, production 10113:336099). */
function LearnersTab({ event, onToast }: { event: EventItem; onToast: (message: string) => void }) {
  const state = useEventsState()
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'name', dir: 1 })
  const [page, setPage] = useState(0)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [markOpen, setMarkOpen] = useState(false)
  const download = useDownload(onToast)

  const course = event.kind === 'course'
  const cancelled = event.status === 'cancelled'
  const stats = attendanceStats(state, event.id)

  const rows = useMemo<Row[]>(
    () =>
      eventInvites(state, event.id).map((i) => {
        const p = eventPerson(i.personId)
        const s = event.sessions.find((x) => x.id === i.sessionId)
        return {
          personId: i.personId,
          name: p.name,
          email: p.email,
          team: p.team,
          sessionName: s?.name ?? null,
          sessionLabel: s ? sessionShortLabel(s) : null,
          attendance: i.attendance,
        }
      }),
    [state, event],
  )

  const listed = useMemo(() => {
    const q = query.trim().toLowerCase()
    const hit = q ? rows.filter((r) => r.name.toLowerCase().includes(q) || r.email.toLowerCase().includes(q) || r.team.toLowerCase().includes(q)) : rows
    const val = (r: Row) => (sort.key === 'session' ? r.sessionName ?? '~' : r[sort.key])
    return [...hit].sort((a, b) => val(a).localeCompare(val(b)) * sort.dir)
  }, [rows, query, sort])

  const visible = listed.slice(page * PAGE, (page + 1) * PAGE)

  const onSort = (key: string) => {
    setSort((s) => (s.key === key ? { key: s.key, dir: (s.dir * -1) as 1 | -1 } : { key: key as SortKey, dir: 1 }))
    setPage(0)
  }

  const saveCsv = () => {
    const url = URL.createObjectURL(new Blob([attendanceCsv(state, event)], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = csvName(event.title)
    a.click()
    URL.revokeObjectURL(url)
  }

  const columns: Column<Row>[] = [
    { key: 'name', header: 'Name', sortable: true, width: '1 0 180px', render: (r) => r.name },
    { key: 'email', header: 'Email', sortable: true, width: '1 0 200px', render: (r) => r.email },
    { key: 'team', header: 'Team', sortable: true, width: '1 0 160px', render: (r) => r.team },
    {
      key: 'session',
      header: 'Session',
      sortable: true,
      width: '0 0 180px',
      render: (r) =>
        r.sessionName ? (
          <span className="tbl-stack">
            <span className="primary">{r.sessionName}</span>
            <span className="supporting">{r.sessionLabel}</span>
          </span>
        ) : (
          '-'
        ),
    },
    { key: 'attendance', header: 'Attendance', width: '0 0 160px', render: (r) => <AttendancePills value={r.attendance} /> },
  ]
  if (!course && !cancelled) {
    columns.push({
      key: 'remove',
      header: '',
      width: '0 0 56px',
      align: 'right',
      render: (r) => (
        <Tooltip icon={false} text="Remove invitation" position="Top">
          <button
            type="button"
            className="eva-icon-btn eva-icon-btn--danger"
            aria-label={`Remove invitation for ${r.name}`}
            onClick={() => {
              removeInvite(event.id, r.personId)
              onToast("Learner's invitation has been revoked")
            }}
          >
            <Trash size={20} color="currentColor" variant="Linear" />
          </button>
        </Tooltip>
      ),
    })
  }

  const invite = () => setInviteOpen(true)

  return (
    <section className="eva-learners" aria-label="Learners">
      {rows.length === 0 ? (
        course ? (
          <EmptyState
            illustration={<img src={addUsersIllustration} alt="" width={72} height={72} />}
            title="No learners were enrolled yet!"
            description="Learners will appear here once they enrol in the course"
          />
        ) : (
          <EmptyState
            illustration={<img src={addUsersIllustration} alt="" width={72} height={72} />}
            title="No learners invited yet!"
            description="You can invite learners, whole teams, or managers to your event"
            primaryAction={cancelled ? undefined : { label: 'Invite Learners', onClick: invite }}
          />
        )
      ) : (
        <>
          <div className="eva-stats">
            <StatTile
              layout="stacked"
              icon={<People color="var(--warning-500)" variant="Linear" />}
              label="Learners"
              value={rows.length}
              trailing={
                !course && !cancelled ? (
                  <Button hierarchy="secondary" size="sm" trailingIcon={<Add size={16} color="currentColor" variant="Linear" />} onClick={invite}>
                    Invite Learners
                  </Button>
                ) : undefined
              }
            />
            <StatTile
              layout="stacked"
              icon={<TickCircle color="var(--success-500)" variant="Linear" />}
              label="Attendance"
              value={`${stats.pct}%`}
              sub={stats.marked ? `${stats.attended} ${stats.attended === 1 ? 'attendee' : 'attendees'}` : undefined}
              trailing={
                !cancelled ? (
                  <Button hierarchy="secondary" size="sm" onClick={() => setMarkOpen(true)}>
                    Mark Attendance
                  </Button>
                ) : undefined
              }
            />
          </div>

          <div className="eva-toolbar">
            <Search
              size="M"
              value={query}
              onChange={(v) => {
                setQuery(v)
                setPage(0)
              }}
              placeholder="Search for learners"
              className="eva-toolbar__search"
            />
            <Button
              hierarchy="tertiary"
              icon={<CsvIcon size={20} color="currentColor" />}
              loading={download.isBusy('report')}
              onClick={() => download.start('report', 'Report downloaded', saveCsv)}
            >
              Download Report
            </Button>
          </div>

          {listed.length === 0 ? (
            <EmptyState title="No learners found" description="No learners match your search. Try another name or email." />
          ) : (
            <Table
              columns={columns}
              rows={visible}
              getRowKey={(r) => r.personId}
              onSort={onSort}
              pagination={{
                from: page * PAGE + 1,
                to: Math.min((page + 1) * PAGE, listed.length),
                total: listed.length,
                onPrev: page > 0 ? () => setPage(page - 1) : undefined,
                onNext: (page + 1) * PAGE < listed.length ? () => setPage(page + 1) : undefined,
              }}
            />
          )}
        </>
      )}

      <InviteLearnersDrawer
        open={inviteOpen}
        event={event}
        onClose={() => setInviteOpen(false)}
        onInvited={(n) => {
          setInviteOpen(false)
          onToast(`${n} ${n === 1 ? 'learner' : 'learners'} invited to event`)
        }}
      />
      <MarkAttendanceDrawer
        open={markOpen}
        event={event}
        onClose={() => setMarkOpen(false)}
        onSaved={(n) => {
          setMarkOpen(false)
          onToast(`Attendance marked for ${n} ${n === 1 ? 'learner' : 'learners'}`)
        }}
      />
    </section>
  )
}

export default LearnersTab
