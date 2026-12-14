import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Add, ArrowRight2, ArrowDown2, ArrowLeft2, Sort } from 'iconsax-react'
import LeftSidebar from '../../components/LeftSidebar/LeftSidebar'
import Search from '../../components/Search/Search'
import Badge from '../../components/Badge/Badge'
import Button from '../../components/Button/Button'
import Dropdown from '../../components/Dropdown/Dropdown'
import RowActionsMenu from '@/components/RowActionsMenu/RowActionsMenu'
import ToastContainer, { useToast } from '../../components/Toast/Toast'
import CourseCreatedModal from './components/CourseCreatedModal/CourseCreatedModal'
import { formatCourseDate, loadCourses, SEED_COURSES, type SeedCourse } from './courseStore'
import { COURSE_MENU_ITEMS, DeleteCourseDialog, duplicateCourse, editCourseState } from './components/CourseActions/CourseActions'
import AssignCoursesWizard from './components/AssignCoursesWizard/AssignCoursesWizard'
import './YourCoursesList.css'

const thumbImage = 'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=180&h=88&fit=crop'

type CourseRow = SeedCourse & {
  /** Builder-authored courses carry their own artwork; seeds share a stock shot. */
  thumbnail?: string
}

const statusOptions = [
  { value: 'all', label: 'All' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Draft' },
]

function YourCoursesList() {
  const navigate = useNavigate()
  const location = useLocation()
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')

  /* Read once on mount: the builder writes to the store before navigating here,
     and nothing else mutates it while this page is open. */
  const [stored, setStored] = useState(() => loadCourses())
  /* Rows deleted from the three-dot menu, hidden for the rest of the visit. */
  const [deleted, setDeleted] = useState<Set<number>>(new Set())
  const [toDelete, setToDelete] = useState<{ id: number; title: string } | null>(null)

  /* The builder hands over the id it just created; that course gets the
     confirmation modal over this page, so closing it lands on the folder. */
  const createdId = (location.state as { createdCourseId?: number } | null)?.createdCourseId
  const createdCourse = stored.find((c) => c.id === createdId) ?? null
  const [successOpen, setSuccessOpen] = useState(!!createdCourse)
  const [assignOpen, setAssignOpen] = useState(false)

  /* Saving a draft gets a toast rather than the modal — it isn't a finished
     course, so it doesn't earn the celebration. The ref guard stops StrictMode's
     double-invoked effect stacking two identical pills. */
  const { toasts, show } = useToast()
  const toastShown = useRef(false)
  useEffect(() => {
    const toast = (location.state as { toast?: string } | null)?.toast
    if (!toast || toastShown.current) return
    toastShown.current = true
    show('success', toast)
    navigate('.', { replace: true, state: null })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const allRows = useMemo<CourseRow[]>(
    () => [
      // Authored courses lead — newest first, above the seeded mock rows.
      ...[...stored]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((c) => ({
          id: c.id,
          title: c.title,
          status: c.status,
          lessons: c.lessons,
          createdBy: 'You',
          updatedAt: formatCourseDate(c.createdAt),
          thumbnail: c.thumbnail,
        })),
      ...SEED_COURSES,
    ],
    [stored],
  )

  const rows = useMemo(() => {
    return allRows.filter((row) => {
      if (deleted.has(row.id)) return false
      const matchesStatus = statusFilter === 'all' || row.status === statusFilter
      const matchesSearch = row.title.toLowerCase().includes(search.trim().toLowerCase())
      return matchesStatus && matchesSearch
    })
  }, [allRows, statusFilter, search, deleted])

  return (
    <div className="courses-list-layout">
      <LeftSidebar />
      <main className="courses-list-main">
        <div className="courses-list-header">
          <nav className="courses-list-breadcrumb" aria-label="Breadcrumb">
            <button
              type="button"
              className="courses-list-breadcrumb-link"
              onClick={() => navigate('/your-courses')}
            >
              Courses
            </button>
            <ArrowRight2 size={16} color="var(--text-tertiary)" variant="Linear" />
            <span className="courses-list-breadcrumb-current">Your Courses</span>
          </nav>

          <div className="courses-list-headline">
            <h2 className="courses-list-title">Your Courses</h2>
            <div className="courses-list-cta">
              <Button hierarchy="secondary" onClick={() => setAssignOpen(true)}>
                Assign Courses
              </Button>
              <Button icon={<Add size={20} color="currentColor" />} onClick={() => navigate('/create-course')}>
                Create Course
              </Button>
            </div>
          </div>

          <div className="page-header-divider" />
        </div>

        <div className="courses-list-actions">
          <Search
            size="M"
            value={search}
            onChange={setSearch}
            placeholder="Search for courses"
            ariaLabel="Search for courses"
            className="courses-list-search"
          />
          <Dropdown
            label="Course status"
            labelPlacement="start"
            size="sm"
            options={statusOptions}
            value={statusFilter}
            onChange={setStatusFilter}
            iconLeft={<Sort size={20} color="var(--text-secondary)" variant="Linear" />}
            className="courses-list-status-dropdown"
          />
        </div>

        <div className="courses-list-table">
          <div className="courses-list-row courses-list-row--head">
            <div className="courses-list-cell courses-list-cell--course">Course</div>
            <div className="courses-list-cell courses-list-cell--status">Status</div>
            <div className="courses-list-cell courses-list-cell--lessons">Lessons</div>
            <div className="courses-list-cell courses-list-cell--author">Created by</div>
            <div className="courses-list-cell courses-list-cell--updated courses-list-cell--sortable">
              Updated
              <ArrowDown2 size={16} color="var(--text-secondary)" variant="Linear" />
            </div>
            <div className="courses-list-cell courses-list-cell--actions" aria-hidden="true" />
          </div>

          {rows.map((row) => {
            const [month, year] = [row.updatedAt.replace(/,?\s*\d{4}$/, ','), row.updatedAt.match(/\d{4}$/)?.[0]]
            return (
              <div className="courses-list-row" key={row.id}>
                <div className="courses-list-cell courses-list-cell--course">
                  <div className="courses-list-thumb">
                    <img src={row.thumbnail || thumbImage} alt="" />
                  </div>
                  <span
                    className="courses-list-course-title"
                    role="link"
                    tabIndex={0}
                    onClick={() => navigate('/your-courses/course', { state: { courseTitle: row.title } })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        navigate('/your-courses/course', { state: { courseTitle: row.title } })
                      }
                    }}
                  >
                    {row.title}
                  </span>
                </div>
                <div className="courses-list-cell courses-list-cell--status">
                  {row.status === 'published' ? (
                    <Badge type="success" icon label="Published" />
                  ) : (
                    <Badge type="informative" icon label="Draft" />
                  )}
                </div>
                <div className="courses-list-cell courses-list-cell--lessons">{row.lessons}</div>
                <div className="courses-list-cell courses-list-cell--author">{row.createdBy}</div>
                <div className="courses-list-cell courses-list-cell--updated">
                  <div className="courses-list-date">
                    <span>{month}</span>
                    <span className="courses-list-date-year">{year}</span>
                  </div>
                </div>
                <div className="courses-list-cell courses-list-cell--actions">
                  <RowActionsMenu
                    items={COURSE_MENU_ITEMS}
                    ariaLabel={`Actions for ${row.title}`}
                    onSelect={(key) => {
                      if (key === 'edit') navigate('/create-course', { state: editCourseState(row.title, '/your-courses/list') })
                      if (key === 'duplicate') {
                        duplicateCourse(row.title, row.lessons)
                        setStored(loadCourses())
                        show('success', 'Course duplicated')
                      }
                      if (key === 'delete') setToDelete({ id: row.id, title: row.title })
                    }}
                  />
                </div>
              </div>
            )
          })}

          {rows.length === 0 && (
            <div className="courses-list-empty">No courses match your filters.</div>
          )}

          <div className="courses-list-pagination">
            <span className="courses-list-pagination-text">1-{rows.length} of 28</span>
            <button
              className="courses-list-pagination-btn courses-list-pagination-btn--disabled"
              aria-label="Previous page"
            >
              <ArrowLeft2 size={16} color="var(--text-tertiary)" />
            </button>
            <button className="courses-list-pagination-btn" aria-label="Next page">
              <ArrowRight2 size={16} color="var(--text-secondary)" />
            </button>
          </div>
        </div>
      </main>

      <DeleteCourseDialog
        title={toDelete?.title ?? null}
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) setDeleted((prev) => new Set(prev).add(toDelete.id))
          setToDelete(null)
          show('success', 'Course deleted')
        }}
      />
      <ToastContainer toasts={toasts} />

      <CourseCreatedModal
        open={successOpen}
        course={createdCourse}
        onClose={() => setSuccessOpen(false)}
      />
      {assignOpen && <AssignCoursesWizard onClose={() => setAssignOpen(false)} onDone={() => navigate('/your-courses')} />}
    </div>
  )
}

export default YourCoursesList
