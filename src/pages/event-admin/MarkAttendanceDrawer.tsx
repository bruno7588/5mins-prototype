import { useEffect, useMemo, useState } from 'react'
import { CloseCircle, TickCircle } from 'iconsax-react'
import SideDrawer from '@/components/SideDrawer/SideDrawer'
import Button from '@/components/Button/Button'
import Dropdown from '@/components/Dropdown/Dropdown'
import Tooltip from '@/components/Tooltip/Tooltip'
import Table, { type Column } from '@/components/Table/Table'
import {
  eventInvites,
  eventPerson,
  saveAttendance,
  sessionShortLabel,
  sortedSessions,
  useEventsState,
  type Attendance,
  type EventItem,
} from '@/data/events'

interface Props {
  open: boolean
  event: EventItem
  onClose: () => void
  /** Number of learners whose attendance changed. */
  onSaved: (count: number) => void
}

interface Row {
  personId: string
  name: string
  email: string
  sessionId: string | null
  attendance: Attendance
}

const PAGE = 8

/**
 * Mark Attendance (production update, Figma 9705:213614): select learners for a bulk
 * mark, or mark each row. On a multi-session event a learner with no session needs one
 * before Attended; Didn't Attend needs none.
 */
function MarkAttendanceDrawer({ open, event, onClose, onSaved }: Props) {
  const state = useEventsState()
  const sessions = sortedSessions(event)
  const multi = sessions.length > 1
  const [draft, setDraft] = useState<Row[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [page, setPage] = useState(0)

  const original = useMemo(
    () =>
      eventInvites(state, event.id).map<Row>((i) => {
        const p = eventPerson(i.personId)
        return { personId: i.personId, name: p.name, email: p.email, sessionId: i.sessionId, attendance: i.attendance }
      }).sort((a, b) => a.name.localeCompare(b.name)),
    [state, event.id],
  )

  // A fresh draft each time the drawer opens.
  useEffect(() => {
    if (!open) return
    setDraft(original)
    setSelected(new Set())
    setPage(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const byId = useMemo(() => new Map(original.map((r) => [r.personId, r])), [original])
  const changed = draft.filter((r) => {
    const o = byId.get(r.personId)
    return !o || o.sessionId !== r.sessionId || o.attendance !== r.attendance
  })

  const needsSession = (r: Row) => multi && !r.sessionId
  const patch = (ids: Set<string> | string[], fn: (r: Row) => Row) => {
    const set = ids instanceof Set ? ids : new Set(ids)
    setDraft((rows) => rows.map((r) => (set.has(r.personId) ? fn(r) : r)))
  }
  const mark = (ids: Set<string> | string[], attendance: Attendance) =>
    patch(ids, (r) => (attendance === 'attended' && needsSession(r) ? r : { ...r, attendance }))

  const visible = draft.slice(page * PAGE, (page + 1) * PAGE)
  const allSelected = draft.length > 0 && draft.every((r) => selected.has(r.personId))
  const someSelected = selected.size > 0

  const toggleRow = (r: Row) =>
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(r.personId) ? next.delete(r.personId) : next.add(r.personId)
      return next
    })

  const bulk = (
    <span className="eva-att__bulk">
      <Tooltip icon={false} text="Select learners to mark attendance" position="Top" disabled={someSelected}>
        <Button
          size="sm"
          hierarchy="tertiary"
          disabled={!someSelected}
          icon={<TickCircle size={16} color="currentColor" variant="Linear" />}
          onClick={() => {
            mark(selected, 'attended')
            setSelected(new Set())
          }}
        >
          Attended
        </Button>
      </Tooltip>
      <Tooltip icon={false} text="Select learners to mark attendance" position="Top" disabled={someSelected}>
        <Button
          size="sm"
          hierarchy="tertiary"
          disabled={!someSelected}
          icon={<CloseCircle size={16} color="currentColor" variant="Linear" />}
          onClick={() => {
            mark(selected, 'not_attended')
            setSelected(new Set())
          }}
        >
          Didn't Attend
        </Button>
      </Tooltip>
    </span>
  )

  const columns: Column<Row>[] = [
    {
      key: 'name',
      header: 'Select all',
      width: '1 1 0',
      render: (r) => (
        <span className="tbl-stack">
          <span className="primary">{r.name}</span>
          <span className="supporting">{r.email}</span>
        </span>
      ),
    },
    {
      key: 'session',
      header: '',
      width: '0 0 156px',
      render: (r) => {
        const s = sessions.find((x) => x.id === r.sessionId)
        if (multi && !s) {
          return (
            <span onClick={(e) => e.stopPropagation()} className="eva-att__session-pick">
              <Dropdown
                size="sm"
                options={sessions.map((x) => ({ value: x.id, label: x.name, description: sessionShortLabel(x) }))}
                placeholder="Select session"
                value=""
                onChange={(v) => patch([r.personId], (row) => ({ ...row, sessionId: v }))}
              />
            </span>
          )
        }
        if (multi && s && byId.get(r.personId)?.sessionId === null) {
          // Picked here, not yet saved: still editable.
          return (
            <span onClick={(e) => e.stopPropagation()} className="eva-att__session-pick">
              <Dropdown
                size="sm"
                options={sessions.map((x) => ({ value: x.id, label: x.name, description: sessionShortLabel(x) }))}
                value={s.id}
                onChange={(v) => patch([r.personId], (row) => ({ ...row, sessionId: v }))}
              />
            </span>
          )
        }
        return s ? (
          <span className="tbl-stack">
            <span className="primary">{s.name}</span>
            <span className="supporting">{sessionShortLabel(s)}</span>
          </span>
        ) : (
          '-'
        )
      },
    },
    {
      key: 'mark',
      header: bulk,
      width: '0 0 auto',
      align: 'right',
      render: (r) => {
        const blocked = needsSession(r)
        const attended = r.attendance === 'attended'
        const missed = r.attendance === 'not_attended'
        return (
          <span className="eva-att__marks" onClick={(e) => e.stopPropagation()}>
            <Tooltip icon={false} text="Select session before marking attendance" position="Top" disabled={!blocked}>
              <Button
                size="sm"
                hierarchy={attended ? 'primary' : 'tertiary'}
                intent={attended ? 'success' : 'default'}
                disabled={blocked}
                aria-pressed={attended}
                icon={<TickCircle size={16} color="currentColor" variant="Linear" />}
                onClick={() => mark([r.personId], attended ? 'unmarked' : 'attended')}
              >
                Attended
              </Button>
            </Tooltip>
            <Button
              size="sm"
              hierarchy={missed ? 'primary' : 'tertiary'}
              intent={missed ? 'danger' : 'default'}
              aria-pressed={missed}
              icon={<CloseCircle size={16} color="currentColor" variant="Linear" />}
              onClick={() => mark([r.personId], missed ? 'unmarked' : 'not_attended')}
            >
              Didn't Attend
            </Button>
          </span>
        )
      },
    },
  ]

  const save = () => {
    saveAttendance(
      event.id,
      changed.map((r) => ({ personId: r.personId, sessionId: r.sessionId, attendance: r.attendance })),
    )
    onSaved(changed.length)
  }

  return (
    <SideDrawer
      size="wide"
      closeOnBackdrop={false}
      open={open}
      onClose={onClose}
      title="Mark attendance"
      subtitle={event.title}
      className="eva-att"
      footer={
        <Button disabled={changed.length === 0} onClick={save}>
          Save
        </Button>
      }
    >
      <Table
        columns={columns}
        rows={visible}
        getRowKey={(r) => r.personId}
        selectable
        isSelected={(r) => selected.has(r.personId)}
        onToggleRow={toggleRow}
        allSelected={allSelected}
        selectAllIndeterminate={someSelected && !allSelected}
        onToggleAll={() => setSelected(allSelected ? new Set() : new Set(draft.map((r) => r.personId)))}
        getRowState={(r) => (selected.has(r.personId) ? 'selected' : 'enabled')}
        pagination={{
          from: draft.length ? page * PAGE + 1 : 0,
          to: Math.min((page + 1) * PAGE, draft.length),
          total: draft.length,
          onPrev: page > 0 ? () => setPage(page - 1) : undefined,
          onNext: (page + 1) * PAGE < draft.length ? () => setPage(page + 1) : undefined,
        }}
      />
    </SideDrawer>
  )
}

export default MarkAttendanceDrawer
