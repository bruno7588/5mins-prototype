import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Avatar from '@/components/Avatar/Avatar'
import EmptyState from '@/components/EmptyState/EmptyState'
import Search from '@/components/Search/Search'
import SideDrawer from '@/components/SideDrawer/SideDrawer'
import Table, { type Column } from '@/components/Table/Table'
import { PEOPLE, type PersonRow } from '@/data/people'
import { useDrawerKeyGuard } from '../AssignCoursesWizard/useDrawerKeyGuard'
import noResultsIllustration from '@/assets/empty-state-illustrations/no-results.svg'

/* "View People" on Enrol People's Review: the people who will get this enrolment (the
   picked people minus anyone skipped), so the admin can check who "N people" are before
   enrolling. Same shell, search and name cell as the already-enrolled drawer. */

const BY_ID = new Map(PEOPLE.map((p) => [p.id, p]))
const PAGE = 10

const columns: Column<PersonRow>[] = [
  {
    key: 'name',
    header: 'Name',
    render: (p) => (
      <span className="tbl-media">
        <Avatar name={p.name} size={40} />
        <span className="tbl-stack">
          <span className="primary">{p.name}</span>
          <span className="supporting">{p.team}</span>
        </span>
      </span>
    ),
  },
]

interface Props {
  open: boolean
  personIds: string[]
  onClose: () => void
}

function EnrolPeopleDrawer({ open, personIds, onClose }: Props) {
  const contentRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)

  useEffect(() => {
    if (open) {
      setQuery('')
      setPage(0)
    }
  }, [open])

  useDrawerKeyGuard(open, contentRef)

  const q = query.trim().toLowerCase()
  const people = personIds.map((id) => BY_ID.get(id)!).filter(Boolean)
  const visible = people.filter((p) => !q || p.name.toLowerCase().includes(q))

  return createPortal(
    <SideDrawer open={open} onClose={onClose} title={`People to enrol (${people.length})`}>
      <div ref={contentRef} className="acw-affected__content">
        <Search
          value={query}
          onChange={(v) => {
            setQuery(v)
            setPage(0)
          }}
          placeholder="Search for people"
          ariaLabel="Search for people"
        />
        {visible.length === 0 ? (
          <EmptyState
            illustration={<img src={noResultsIllustration} width={72} height={72} alt="" />}
            title="No results"
            description="Try a different search."
          />
        ) : (
          <Table
            columns={columns}
            rows={visible.slice(page * PAGE, (page + 1) * PAGE)}
            getRowKey={(p) => p.id}
            pagination={{
              from: page * PAGE + 1,
              to: Math.min(visible.length, (page + 1) * PAGE),
              total: visible.length,
              onPrev: () => setPage((p) => Math.max(0, p - 1)),
              onNext: () => setPage((p) => p + 1),
            }}
          />
        )}
      </div>
    </SideDrawer>,
    document.body,
  )
}

export default EnrolPeopleDrawer
