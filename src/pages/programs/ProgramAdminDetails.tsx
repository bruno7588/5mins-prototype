import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft2, ArrowRight2, Clock, Copy, Danger, Edit2, Eye, Profile, TaskSquare, TickCircle, Trash, UserCirlceAdd, UserMinus, Link21 } from 'iconsax-react'
import TruncatedText from '@/components/TruncatedText/TruncatedText'
import MoreIcon from '@/components/icons/MoreIcon'
import LeftSidebar from '../../components/LeftSidebar/LeftSidebar'
import Search from '../../components/Search/Search'
import ConfirmModal from '../../components/ConfirmModal/ConfirmModal'
import Tooltip from '../../components/Tooltip/Tooltip'
import ToastContainer, { useToast } from '../../components/Toast/Toast'
import LearnerProgressDrawer from './components/LearnerProgressDrawer/LearnerProgressDrawer'
import EnrolProgramModal, { enrolledToast } from './components/EnrolProgramModal/EnrolProgramModal'
import LaunchSuccessModal from './components/LaunchSuccessModal/LaunchSuccessModal'
import {
  ACTIVITY_LABEL,
  durationLabel,
  deleteProgram,
  duplicateProgram,
  enrolFiveMinsProgram,
  getFiveMinsEnrolment,
  isFiveMinsProgram,
  loadDraftForBuilder,
  programLifecycle,
  removeFiveMinsProgram,
  type ActivityStep,
  type CourseStep,
  type ProgramStep,
} from './programStore'
import { getAssessmentIllustration } from '@/assets/assessment-illustrations'
import Badge from '@/components/Badge/Badge'
import ProgramStatusBadge from './components/ProgramStatusBadge/ProgramStatusBadge'
import coursesIcon from '../../assets/programs/courses-icon.svg'
import avatar1 from '../../assets/programs/avatar-1.png'
import avatar2 from '../../assets/programs/avatar-2.png'
import avatar3 from '../../assets/programs/avatar-3.png'
import '../people/People.css' // confirm-modal-* styles
import './ProgramAdminDetails.css'
import Button from '@/components/Button/Button'
import Avatar from '@/components/Avatar/Avatar'
import Tabs from '@/components/Tabs/Tabs'
import StatTile from '@/components/StatTile/StatTile'
import ProgressBar from '@/components/ProgressBar/ProgressBar'
import { useDownload } from '@/hooks/useDownload'
import { PEOPLE } from '@/data/people'
import { fmtIso } from '@/pages/your-courses/components/EnrolCourseModal/EnrolTimingStep'

const TABS = ['Courses', 'Enrolments', 'Settings']
const PAGE_SIZE = 10

/* ── Mock enrolled learners ──────────────────────────────────────────────── */
interface Learner {
  id: string
  name: string
  avatar: string
  role: string
  enrolled: { day: string; year: string }
  progress: number
  score: number
  completed: { day: string; year: string }
}

const ROLES = [
  'Customer Support Specialist',
  'Product Manager',
  'Sales Executive',
  'Marketing Lead',
  'Operations Analyst',
  'Engineering Manager',
]

const LEARNER_AVATARS = [avatar1, avatar2, avatar3]
const LEARNER_NAMES = [
  'Olivia Bennett', 'Liam Carter', 'Emma Davies', 'Noah Evans', 'Ava Foster',
  'William Grant', 'Sophia Hughes', 'James Irwin', 'Isabella Jones', 'Benjamin King',
  'Mia Lewis', 'Lucas Moore', 'Charlotte Nash', 'Henry Owen', 'Amelia Price',
  'Jack Quinn', 'Harper Reed', 'Oscar Shaw', 'Evie Turner', 'George Underwood',
  'Florence Vance', 'Arthur Walsh', 'Poppy Young', 'Theo Adams', 'Lily Brooks',
  'Max Coleman', 'Daisy Ellis', 'Leo Fisher',
]
const ENROL_DATES = [
  { day: 'Feb 17,', year: '2026' },
  { day: 'Mar 03,', year: '2026' },
  { day: 'Jan 22,', year: '2026' },
  { day: 'Apr 11,', year: '2026' },
]
const COMPLETE_DATES = [
  { day: 'Jun 24,', year: '2026' },
  { day: 'Jul 02,', year: '2026' },
  { day: 'May 19,', year: '2026' },
  { day: 'Aug 08,', year: '2026' },
]
const PROGRESS = [0, 25, 50, 75, 100, 60, 100, 0]
const SCORES = [20, 48, 72, 95, 55, 68, 88, 35]

const LEARNERS: Learner[] = LEARNER_NAMES.map((name, i) => ({
  id: `lrn-${i + 1}`,
  name,
  avatar: LEARNER_AVATARS[i % LEARNER_AVATARS.length],
  role: ROLES[i % ROLES.length],
  enrolled: ENROL_DATES[i % ENROL_DATES.length],
  progress: PROGRESS[i % PROGRESS.length],
  score: SCORES[i % SCORES.length],
  completed: COMPLETE_DATES[i % COMPLETE_DATES.length],
}))

function enrolText(step: ProgramStep): { title: string; sub?: string } {
  if (step.release.kind === 'after-days') {
    const unit = step.release.days === 1 ? 'day' : 'days'
    return { title: 'After delay', sub: `${step.release.days} ${unit} after previous course enrolment` }
  }
  if (step.release.kind === 'on-date') {
    const [y, m, d] = step.release.date.split('-')
    return { title: 'On specific date', sub: d && m && y ? `${d}/${m}/${y}` : step.release.date }
  }
  return { title: 'On program start' }
}

function dueText(step: ProgramStep): string {
  if (step.dueDays == null) return 'No due date'
  const unit = step.dueDays === 1 ? 'day' : 'days'
  return `${step.dueDays} ${unit} after start date`
}

/** Right-aligned "start-end of total" + prev/next; hidden when total ≤ one page. */
function TablePagination({
  page,
  total,
  onPage,
}: {
  page: number
  total: number
  onPage: (p: number) => void
}) {
  if (total <= PAGE_SIZE) return null
  const pageCount = Math.ceil(total / PAGE_SIZE)
  return (
    <div className="pad-pagination">
      <span className="pad-pagination__label">
        {page * PAGE_SIZE + 1}-{Math.min(total, (page + 1) * PAGE_SIZE)} of {total}
      </span>
      <button
        type="button"
        className="pad-pagination__btn"
        aria-label="Previous page"
        disabled={page === 0}
        onClick={() => onPage(Math.max(0, page - 1))}
      >
        <ArrowLeft2 size={16} color="currentColor" variant="Linear" />
      </button>
      <button
        type="button"
        className="pad-pagination__btn"
        aria-label="Next page"
        disabled={page >= pageCount - 1}
        onClick={() => onPage(Math.min(pageCount - 1, page + 1))}
      >
        <ArrowRight2 size={16} color="currentColor" variant="Linear" />
      </button>
    </div>
  )
}

function ProgramAdminDetails() {
  const navigate = useNavigate()
  const location = useLocation()
  const { id } = useParams<{ id: string }>()
  // The 5Mins program page hands over to the Enrolments tab after a first enrolment.
  const [tab, setTab] = useState(() => (location.state as { tab?: string } | null)?.tab ?? 'Courses')
  const [page, setPage] = useState(0)
  const [learnerQuery, setLearnerQuery] = useState('')
  const [learners, setLearners] = useState(LEARNERS)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  // The learner stays set after close so the drawer can play its exit slide.
  const [progressLearner, setProgressLearner] = useState<Learner | null>(null)
  const [progressOpen, setProgressOpen] = useState(false)
  const openProgress = (l: Learner) => {
    setProgressLearner(l)
    setProgressOpen(true)
  }
  const [unenrolTarget, setUnenrolTarget] = useState<Learner | null>(null)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  // DES-374: a 5Mins program keeps its enrolment in the store (one per tenant); the
  // tenant's own programs still hold it in page state.
  const fiveMinsEnrolment = id ? getFiveMinsEnrolment(id) : undefined
  const [enrolled, setEnrolled] = useState(!!fiveMinsEnrolment && fiveMinsEnrolment.learnerCount > 0)
  const [programStart, setProgramStart] = useState<string | null>(fiveMinsEnrolment?.startsAt ?? null)
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [successOpen, setSuccessOpen] = useState(false)
  const { toasts, show: showToast } = useToast()
  const download = useDownload((message) => showToast('success', message))
  const menuRef = useRef<HTMLDivElement>(null)

  // Toast handed over from the builder after saving ("Changes saved" / "Program created").
  const handoverShown = useRef(false)
  useEffect(() => {
    const toast = (location.state as { toast?: string } | null)?.toast
    // Once only: StrictMode runs mount effects twice in dev, which stacked two toasts.
    if (!toast || handoverShown.current) return
    handoverShown.current = true
    showToast('success', toast)
    navigate('.', { replace: true, state: null })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const draft = useMemo(() => loadDraftForBuilder(id), [id])
  const fiveMins = isFiveMinsProgram(draft)
  const courseSteps = draft.steps.filter((s): s is CourseStep => s.type === 'course')
  // The Courses tab lists what learners meet, in order: courses and the activities between them.
  const outlineSteps = draft.steps.filter(
    (s): s is CourseStep | ActivityStep => s.type === 'course' || s.type === 'activity',
  )
  const activityCount = outlineSteps.length - courseSteps.length
  const visibleSteps = outlineSteps.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE)
  const totalMins = courseSteps.reduce((sum, s) => sum + s.durationMinutes, 0)
  const title = draft.title || 'Untitled program'

  const q = learnerQuery.trim().toLowerCase()
  const filteredLearners = q ? learners.filter((l) => l.name.toLowerCase().includes(q)) : learners
  const visibleLearners = filteredLearners.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE)

  const learnerCount = learners.length
  const completedPct = learnerCount ? Math.round((learners.filter((l) => l.progress >= 100).length / learnerCount) * 100) : 0
  const notStartedPct = learnerCount ? Math.round((learners.filter((l) => l.progress <= 0).length / learnerCount) * 100) : 0
  const inProgressPct = Math.max(0, 100 - completedPct - notStartedPct)

  // Close the row action menu on outside click / Escape.
  useEffect(() => {
    if (!openMenuId) return
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpenMenuId(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuId(null)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [openMenuId])

  const confirmUnenrol = () => {
    if (!unenrolTarget) return
    const { id: removedId, name } = unenrolTarget
    setLearners((ls) => ls.filter((l) => l.id !== removedId))
    setUnenrolTarget(null)
    showToast('success', `${name} has been unenrolled from this program`)
  }

  const confirmDelete = () => {
    deleteProgram(draft.id)
    setConfirmDeleteOpen(false)
    navigate('/programs', { state: { toast: `“${title}” has been deleted` } })
  }

  const confirmRemove = () => {
    removeFiveMinsProgram(draft.id)
    setConfirmRemoveOpen(false)
    navigate('/programs', { state: { toast: `${title} removed from Your Programs` } })
  }

  const handleDuplicate = () => {
    const newId = duplicateProgram(draft.id)
    navigate(`/programs/builder/${newId}`, {
      state: { toast: 'Program duplicated. Your copy is saved in Your Programs' },
    })
  }

  const copyLink = () => {
    const url = `${window.location.origin}/programs/${draft.id}`
    navigator.clipboard?.writeText(url).catch(() => {})
    showToast('success', 'Link copied to clipboard')
  }

  const downloadReport = (label: string) => {
    setOpenMenuId(null)
    download.start('report', `${label === 'Snapshot' ? 'Snapshot' : 'Progress report'} downloaded`)
  }

  const handleEnrol = (summary: string, startDate: string, personIds: string[]) => {
    const launching = !enrolled
    // Later enrolments add the people picked as new, not-started learners (anyone already
    // listed is skipped), so the learner count grows with each enrolment.
    const [monthDay, year] = fmtIso(startDate).split(', ')
    const added: Learner[] = launching
      ? []
      : PEOPLE.filter((p) => personIds.includes(p.id) && !learners.some((l) => l.name === p.name)).map((p) => ({
          id: `lrn-${p.id}`,
          name: p.name,
          avatar: '',
          role: p.jobRole,
          enrolled: { day: `${monthDay},`, year },
          progress: 0,
          score: 0,
          completed: { day: '', year: '' },
        }))
    setEnrolled(true)
    // The program keeps its first start date (its Live/Scheduled status); people added
    // later start on the date chosen in their own enrolment.
    setProgramStart(fiveMins ? enrolFiveMinsProgram(draft.id, startDate, launching ? LEARNERS.length : added.length).startsAt : startDate)
    setLearners(launching ? LEARNERS : [...learners, ...added])
    setPage(0)
    setDrawerOpen(false)
    if (launching) {
      setSuccessOpen(true)
    } else {
      showToast('success', enrolledToast(summary, startDate))
    }
  }

  // No enrolments until the program is launched, regardless of the seeded table.
  const enrolledCount = enrolled ? learnerCount : 0
  // Ready to Launch until launched; once launched, Scheduled while the start date
  // is in the future, Live once it has arrived.
  const lifecycle = programLifecycle({
    learnerCount: enrolledCount,
    startsAt: programStart ?? undefined,
  })

  const changeTab = (t: string) => {
    setTab(t)
    setPage(0)
  }

  return (
    <div className="programs-layout">
      <LeftSidebar />
      <main className="pad-main">
        <div className="pad">
      {/* Breadcrumb */}
      <nav className="pad-crumb" aria-label="Breadcrumb">
        <button type="button" className="pad-crumb__link" onClick={() => navigate('/programs')}>
          Your Programs
        </button>
        <ArrowRight2 size={16} color="var(--text-tertiary)" variant="Linear" />
        <span className="pad-crumb__current">{title}</span>
      </nav>

      {/* Header */}
      <header className="pad-header">
        <div className="pad-headline">
          <h2 className="pad-headline__title">{title}</h2>
          {draft.description && <p className="pad-headline__desc">{draft.description}</p>}
          <div className="pad-meta">
            <span className="pad-meta__item">
              <img src={coursesIcon} alt="" width={16} height={16} />
              {courseSteps.length} {courseSteps.length === 1 ? 'course' : 'courses'}
            </span>
            {activityCount > 0 && (
              <span className="pad-meta__item">
                <TaskSquare size={16} color="var(--text-tertiary)" variant="Linear" />
                {activityCount} {activityCount === 1 ? 'activity' : 'activities'}
              </span>
            )}
            <span className="pad-meta__item">
              <Clock size={16} color="var(--text-tertiary)" variant="Linear" />
              {durationLabel(totalMins)}
            </span>
            <span className="pad-meta__item">
              <Profile size={16} color="var(--text-tertiary)" variant="Linear" />
              {enrolledCount} {enrolledCount === 1 ? 'learner' : 'learners'}
            </span>
            <ProgramStatusBadge status={lifecycle} />
            {fiveMins && <Badge type="informative" icon={false} label="5Mins program" />}
          </div>
        </div>

        <div className="pad-cta">
          <Tooltip text="Copy link" position="Top" icon={false}>
            <button type="button" className="pad-icon-btn" aria-label="Copy program link" onClick={copyLink}>
              <Link21 size={24} color="var(--text-secondary)" variant="Linear" />
            </button>
          </Tooltip>
          {/* Program actions — Figma 2464:14871 / 2469:51780 */}
          <div className="pad-menu" ref={openMenuId === 'header-more' ? menuRef : undefined}>
            <button
              type="button"
              className="pad-icon-btn"
              aria-label="Program actions"
              aria-haspopup="menu"
              aria-expanded={openMenuId === 'header-more'}
              onClick={() => setOpenMenuId((cur) => (cur === 'header-more' ? null : 'header-more'))}
            >
              <MoreIcon size={24} color="var(--text-secondary)" />
            </button>
            {openMenuId === 'header-more' && (
              <div className="pad-menu__list pad-menu__list--fit" role="menu">
                {fiveMins ? (
                  /* 5Mins content is locked: the schedule can change, the content
                     only through a copy. */
                  <>
                    <button
                      type="button"
                      className="pad-menu__item"
                      role="menuitem"
                      onClick={() => navigate(`/programs/builder/${draft.id}`)}
                    >
                      <Edit2 size={20} color="var(--text-primary)" variant="Linear" />
                      Edit program
                    </button>
                    <button type="button" className="pad-menu__item" role="menuitem" onClick={handleDuplicate}>
                      <Copy size={20} color="var(--text-primary)" variant="Linear" />
                      Duplicate
                    </button>
                    <button
                      type="button"
                      className="pad-menu__item pad-menu__item--danger"
                      role="menuitem"
                      onClick={() => {
                        setConfirmRemoveOpen(true)
                        setOpenMenuId(null)
                      }}
                    >
                      <Trash size={20} color="var(--text-error)" variant="Linear" />
                      Remove
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="pad-menu__item"
                      role="menuitem"
                      onClick={() => navigate(`/programs/builder/${draft.id}`)}
                    >
                      <Edit2 size={20} color="var(--text-primary)" variant="Linear" />
                      Edit
                    </button>
                    <button
                      type="button"
                      className="pad-menu__item pad-menu__item--danger"
                      role="menuitem"
                      onClick={() => {
                        setConfirmDeleteOpen(true)
                        setOpenMenuId(null)
                      }}
                    >
                      <Trash size={20} color="var(--text-error)" variant="Linear" />
                      Delete
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          <Button icon={<Eye size={20} color="currentColor" variant="Linear" />} hierarchy="secondary" onClick={() => navigate(`/programs/${draft.id}`)}>Preview
          </Button>
          <Button onClick={() => setDrawerOpen(true)}>
            Enrol People
          </Button>
        </div>
      </header>

      <div className="pad-divider" />

      <Tabs
        items={TABS.map((t) => ({ key: t, label: t }))}
        activeKey={tab}
        onChange={changeTab}
        ariaLabel="Program sections"
      />

      {/* ── Courses ── */}
      {tab === 'Courses' &&
        (outlineSteps.length === 0 ? (
          <div className="pad-empty">No courses in this program yet.</div>
        ) : (
          <div className="pad-table">
            <div className="pad-thead">
              <span className="pad-thead__course">{activityCount > 0 ? 'Courses and activities' : 'Course'}</span>
              <span className="pad-thead__col">Enrolment</span>
              <span className="pad-thead__col">Due date</span>
            </div>
            {visibleSteps.map((step, i) => {
              const enrol = enrolText(step)
              return (
                <div key={step.id} className="pad-row">
                  <div className="pad-row__course">
                    <span className="pad-counter">{page * PAGE_SIZE + i + 1}</span>
                    {step.type === 'activity' ? (
                      <>
                        <span className="pad-activity-art">
                          <img src={getAssessmentIllustration(step.assessmentType, 'desktop')} alt="" width={40} height={40} />
                        </span>
                        <span className="pad-row__title">
                          <TruncatedText>{step.title}</TruncatedText>
                          <span className="pad-row__kind">Activity · {ACTIVITY_LABEL[step.assessmentType]}</span>
                        </span>
                      </>
                    ) : (
                      <>
                        <span
                          className="pad-thumb"
                          style={{ backgroundImage: step.thumbnail ? `url(${step.thumbnail})` : undefined }}
                        />
                        <span className="pad-row__title"><TruncatedText lines={2}>{step.title}</TruncatedText></span>
                      </>
                    )}
                  </div>
                  <div className="pad-row__col">
                    <span className="pad-cell__title">{enrol.title}</span>
                    {enrol.sub && <span className="pad-cell__sub">{enrol.sub}</span>}
                  </div>
                  <div className="pad-row__col">
                    <span className="pad-cell__title">{dueText(step)}</span>
                  </div>
                </div>
              )
            })}
            <TablePagination page={page} total={outlineSteps.length} onPage={setPage} />
          </div>
        ))}

      {/* ── Enrolments ── */}
      {tab === 'Enrolments' && (!enrolled ? (
        <div className="pad-empty-state">
          <UserCirlceAdd size={72} variant="Bold" color="var(--text-tertiary)" className="pad-empty-state__icon" />
          <div className="pad-empty-state__info">
            <h3 className="pad-empty-state__title">You haven’t enrolled any learners yet!</h3>
            <p className="pad-empty-state__sub">Enrol people to your program</p>
          </div>
          <Button hierarchy="secondary" onClick={() => setDrawerOpen(true)}>
            Enrol People
          </Button>
        </div>
      ) : (
        <>
          <div className="pad-stats">
            <StatTile
              icon={<Profile size={32} color="var(--primary-600)" variant="Linear" />}
              label="Total people enrolled"
              value={learnerCount}
              sub="+12 this month"
              subTone="success"
            />
            <StatTile icon={<TickCircle size={32} color="var(--success-500)" variant="Linear" />} label="Completed" value={`${completedPct}%`} />
            <StatTile icon={<Clock size={32} color="var(--warning-500)" variant="Linear" />} label="In progress" value={`${inProgressPct}%`} />
            <StatTile icon={<Danger size={32} color="var(--danger-500)" variant="Linear" />} label="Not started" value={`${notStartedPct}%`} />
          </div>

          <div className="pad-enrol-bar">
            <Search
              size="M"
              value={learnerQuery}
              placeholder="Search for learners"
              onChange={(v) => {
                setLearnerQuery(v)
                setPage(0)
              }}
              className="pad-enrol-search"
            />
            <div className="pad-enrol-actions">
              {/* Download Report dropdown — Figma 2422:10883 / listbox 2422:11594 */}
              <div className="pad-menu" ref={openMenuId === 'dl-report' ? menuRef : undefined}>
                <Button hierarchy="tertiary"
                  chevron
                  loading={download.isBusy('report')}
                  loadingLabel="Download Report"
                  aria-haspopup="menu"
                  aria-expanded={openMenuId === 'dl-report'}
                  onClick={() => setOpenMenuId((cur) => (cur === 'dl-report' ? null : 'dl-report'))}
                >
                  Download Report
                </Button>
                {openMenuId === 'dl-report' && (
                  <div className="pad-menu__list pad-menu__list--reports" role="menu">
                    <button
                      type="button"
                      className="pad-menu__item pad-menu__item--rich"
                      role="menuitem"
                      onClick={() => downloadReport('Snapshot')}
                    >
                      <span className="pad-menu__item-title">Download Snapshot</span>
                      <span className="pad-menu__item-supporting">Overall progress, scores, summary data</span>
                    </button>
                    <button
                      type="button"
                      className="pad-menu__item pad-menu__item--rich"
                      role="menuitem"
                      onClick={() => downloadReport('Progress Report')}
                    >
                      <span className="pad-menu__item-title">Download Progress Report</span>
                      <span className="pad-menu__item-supporting">Detailed per-learner breakdown of all courses</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="pad-table">
            <div className="pad-thead">
              <span className="pad-thead__name">Name</span>
              <span className="pad-thead__enrol">Enrolment</span>
              <span className="pad-thead__progress">Progress</span>
              <span className="pad-thead__score">
                Score
                <Tooltip text="Average of this learner’s course scores, from quizzes, assessments, and situational tests. Courses without a score aren’t counted." position="Top" iconColor="var(--text-tertiary)" />
              </span>
              <span className="pad-thead__completion">Completion date</span>
              <span className="pad-thead__more" aria-hidden="true" />
            </div>
            {visibleLearners.length === 0 ? (
              <div className="pad-empty">No learners match “{learnerQuery.trim()}”.</div>
            ) : (
              visibleLearners.map((l) => (
                <div
                  key={l.id}
                  className="pad-row pad-row--click"
                  onClick={() => openProgress(l)}
                >
                  <div className="pad-row__name">
                    <Avatar name={l.name} src={l.avatar} size={32} />
                    <span className="pad-row__title pad-row__title--link"><TruncatedText>{l.name}</TruncatedText></span>
                  </div>
                  <div className="pad-row__date">
                    <span className="pad-date__day">{l.enrolled.day}</span>
                    <span className="pad-date__year">{l.enrolled.year}</span>
                  </div>
                  <div className="pad-row__progress">
                    <ProgressBar value={l.progress} width={72} showValue label={`${l.name} progress`} />
                  </div>
                  <div className="pad-row__score">{l.score}%</div>
                  <div className="pad-row__date pad-row__date--completion">
                    <span className="pad-date__day">{l.completed.day}</span>
                    <span className="pad-date__year">{l.completed.year}</span>
                  </div>
                  <div
                    className="pad-menu"
                    ref={openMenuId === l.id ? menuRef : undefined}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      className="pad-row__more"
                      aria-label="Learner actions"
                      aria-haspopup="menu"
                      aria-expanded={openMenuId === l.id}
                      onClick={() => setOpenMenuId((cur) => (cur === l.id ? null : l.id))}
                    >
                      <MoreIcon size={20} color="var(--text-secondary)" />
                    </button>
                    {openMenuId === l.id && (
                      <div className="pad-menu__list" role="menu">
                        <button
                          type="button"
                          className="pad-menu__item"
                          role="menuitem"
                          onClick={() => {
                            openProgress(l)
                            setOpenMenuId(null)
                          }}
                        >
                          <TaskSquare size={20} color="var(--text-primary)" variant="Linear" />
                          View progress
                        </button>
                        <button
                          type="button"
                          className="pad-menu__item pad-menu__item--danger"
                          role="menuitem"
                          onClick={() => {
                            setUnenrolTarget(l)
                            setOpenMenuId(null)
                          }}
                        >
                          <UserMinus size={20} color="var(--text-error)" variant="Linear" />
                          Unenrol
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            <TablePagination page={page} total={filteredLearners.length} onPage={setPage} />
          </div>
        </>
      ))}

      {/* ── Settings ── */}
      {tab === 'Settings' && <div className="pad-empty">{tab} coming soon.</div>}
        </div>
      </main>

      {progressLearner && (
        <LearnerProgressDrawer
          open={progressOpen}
          learner={progressLearner}
          courses={courseSteps}
          onClose={() => setProgressOpen(false)}
        />
      )}

      <ConfirmModal open={!!unenrolTarget} onClose={() => setUnenrolTarget(null)}>
        {unenrolTarget && (
          <>
            <div className="confirm-modal-header confirm-modal-header--center">
              <div className="confirm-modal-icon">
                <UserMinus size={72} color="var(--danger-500)" variant="Linear" />
              </div>
              <h2 className="confirm-modal-title">Unenrol learner</h2>
              <p className="confirm-modal-body">
                This will remove the learner from this program and all its courses
              </p>
            </div>
            <div className="confirm-modal-actions">
              <Button hierarchy="tertiary"
                onClick={() => setUnenrolTarget(null)}
              >
                Cancel
              </Button>
              <Button intent="danger"
                onClick={confirmUnenrol}
              >
                Unenrol Learner
              </Button>
            </div>
          </>
        )}
      </ConfirmModal>

      {/* Delete program — Figma 2469:52244 */}
      <ConfirmModal open={confirmDeleteOpen} onClose={() => setConfirmDeleteOpen(false)} ariaLabel="Delete program">
        {/* DS Dialog (Error type), as the programs list's delete: centred header with the 72px danger icon. */}
        <div className="confirm-modal-header confirm-modal-header--center">
          <div className="confirm-modal-icon">
            <Danger size={72} color="var(--danger-500)" variant="Linear" />
          </div>
          <h2 className="confirm-modal-title">Delete program</h2>
          <p className="confirm-modal-body">
            Delete <strong>{title}</strong>? This removes it from the list and the learner experience. This
            can’t be undone.
          </p>
        </div>
        <div className="confirm-modal-actions">
          <Button hierarchy="tertiary"
            onClick={() => setConfirmDeleteOpen(false)}
          >
            Cancel
          </Button>
          <Button intent="danger" onClick={confirmDelete}>
            Delete Program
          </Button>
        </div>
      </ConfirmModal>

      {/* Remove a 5Mins program from Your Programs (DES-374). */}
      <ConfirmModal open={confirmRemoveOpen} onClose={() => setConfirmRemoveOpen(false)} ariaLabel="Remove program">
        <div className="confirm-modal-header confirm-modal-header--center">
          <div className="confirm-modal-icon">
            <Danger size={72} color="var(--danger-500)" variant="Linear" />
          </div>
          <h2 className="confirm-modal-title">Remove program</h2>
          <p className="confirm-modal-body">
            Remove <strong>{title}</strong> from Your Programs? Enrolled learners lose access and your release and
            due dates are cleared. The program stays in the 5Mins Content Hub.
          </p>
        </div>
        <div className="confirm-modal-actions">
          <Button hierarchy="tertiary" onClick={() => setConfirmRemoveOpen(false)}>
            Cancel
          </Button>
          <Button intent="danger" onClick={confirmRemove}>
            Remove Program
          </Button>
        </div>
      </ConfirmModal>

      {/* Mounted only while open, so every Enrol People starts fresh (as on a course). */}
      {drawerOpen && (
        <EnrolProgramModal
          open
          onClose={() => setDrawerOpen(false)}
          programTitle={title}
          launched={enrolled}
          onEnrol={handleEnrol}
        />
      )}

      <LaunchSuccessModal
        open={successOpen}
        onClose={() => setSuccessOpen(false)}
        onTrackProgress={() => {
          setTab('Enrolments')
          setSuccessOpen(false)
        }}
      />

      <ToastContainer toasts={toasts} />
    </div>
  )
}

export default ProgramAdminDetails
