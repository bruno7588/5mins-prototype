import WebAppTopNav from '@/components/WebAppTopNav/WebAppTopNav'
import { useEffect, useMemo, useRef, useState } from 'react'
import LearnerMobileNav from '@/components/LearnerMobileNav/LearnerMobileNav'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowDown, ArrowDown2, ImportCurve, TaskSquare, NotificationBing, CalendarAdd, CalendarEdit, RotateLeft, Refresh, Repeat, UserMinus } from 'iconsax-react'
import LeftSidebar from '../../components/LeftSidebar/LeftSidebar'
import Breadcrumb from '../../components/Breadcrumb/Breadcrumb'
import Badge from '../../components/Badge/Badge'
import Button from '../../components/Button/Button'
import Tooltip from '../../components/Tooltip/Tooltip'
import Table, { type Column } from '../../components/Table/Table'
import Tabs from '@/components/Tabs/Tabs'
import ProgressBar from '@/components/ProgressBar/ProgressBar'
import ToastContainer, { useToast } from '../../components/Toast/Toast'
import BulkActionBar from '../../components/BulkActionBar/BulkActionBar'
import ConfirmModal from '@/components/ConfirmModal/ConfirmModal'
import Avatar from '@/components/Avatar/Avatar'
import RowActionsMenu, { type RowMenuItem } from '@/components/RowActionsMenu/RowActionsMenu'
import CourseFilters, { matchesCourse, defaultValueFor, FILTER_DEFS, type FilterId, type FilterValue } from './components/CourseFilters/CourseFilters'
import ExtendDueDateModal, { type ExtendDueDate } from './components/ExtendDueDateModal/ExtendDueDateModal'
import EditStartDateModal, { type StartDateChange } from './components/EditStartDateModal/EditStartDateModal'
import GiveAnotherAttemptModal from './components/GiveAnotherAttemptModal/GiveAnotherAttemptModal'
import AssignCoursesWizard from '@/pages/your-courses/components/AssignCoursesWizard/AssignCoursesWizard'
import type { AssignCourse } from '@/pages/your-courses/components/AssignCoursesWizard/schedule'
import type { EnrolmentStatus } from '@/data/enrolments'
import { COURSE_STATUS_CARDS, type CourseStatusCard } from '@/data/courseStatusCards'
import StatTile from '@/components/StatTile/StatTile'
import ProfileMenu from '@/components/ProfileMenu/ProfileMenu'
import { Logo, learnerSideItems, teamProfiles } from '../my-team/MyTeam'
import noResultsIllustration from '@/assets/empty-state-illustrations/no-results.svg'
import avatarAnthonny from '../../assets/avatars/avatar-1.jpg'
import avatarBrenda from '../../assets/avatars/avatar-2.jpg'
import avatarDiana from '../../assets/avatars/avatar-3.jpg'
import avatarCarlos from '../../assets/avatars/avatar-4.jpg'
import thumb1 from '../../assets/programs/course-thumbs/course-thumb-1.jpg'
import thumb2 from '../../assets/programs/course-thumbs/course-thumb-2.jpg'
import thumb3 from '../../assets/programs/course-thumbs/course-thumb-3.jpg'
import thumb4 from '../../assets/programs/course-thumbs/course-thumb-4.jpg'
import thumb5 from '../../assets/programs/course-thumbs/course-thumb-5.jpg'
import thumb6 from '../../assets/programs/course-thumbs/course-thumb-6.jpg'
import thumb7 from '../../assets/programs/course-thumbs/course-thumb-7.jpg'
import thumb8 from '../../assets/programs/course-thumbs/course-thumb-8.jpg'
import thumb9 from '../../assets/programs/course-thumbs/course-thumb-9.jpg'
import './UserProfile.css'
import AdminMenuItem from '@/components/AdminMenuItem/AdminMenuItem'
import ContentSwitcher from '@/components/ContentSwitcher/ContentSwitcher'
import ExternalTrainingTab, { type ExternalTrainingViewer } from './components/ExternalTrainingTab/ExternalTrainingTab'
import CpdTab from './components/CpdTab/CpdTab'
import { tenantUsesCpd } from '@/data/cpd'
import { useExternalTraining } from '@/data/externalTraining'
import EngagementPanel from './components/EngagementPanel/EngagementPanel'
import SkillsTab from './components/SkillsTab/SkillsTab'
import Chip from '@/components/Chip/Chip'
import type { Panel } from '@/pages/my-progress/MyProgress'
import { SIGNED_IN_LEARNER_ID } from '@/data/externalTraining'
import { getCourseRule, useCourseRules, validUntil } from '@/data/courseValidity'

/* ─── Header lookup ─── Mirrors the active People rows (src/pages/people/People.tsx)
   so a profile resolves from its route id. Kept minimal on purpose — a prototype
   header, not a second source of truth for the whole person record. */
interface ProfilePerson {
  name: string
  role: string
  email: string
  avatar: string
  avatarImg?: string
}

const PEOPLE: Record<string, ProfilePerson> = {
  '1': { name: 'Anthonny Wallace', role: 'Customer Support Specialist', email: 'anthonny@example.com', avatar: 'AW', avatarImg: avatarAnthonny },
  '2': { name: 'Brenda Kwasaki', role: 'Operations Manager', email: 'brenda@email.com', avatar: 'BK', avatarImg: avatarBrenda },
  '3': { name: 'Carlos Mendes', role: 'Software Engineer', email: 'carlos@example.com', avatar: 'CM', avatarImg: avatarCarlos },
  '4': { name: 'Diana Ross', role: 'Marketing Lead', email: 'diana.ross@company.com', avatar: 'DR', avatarImg: avatarDiana },
  '5': { name: 'Erik Johansson', role: 'Data Analyst', email: 'erik.j@email.com', avatar: 'EJ' },
}

/* The four tabs (DES-369). A tenant can switch panels off (?hide=leaderboard,skills,external in the prototype).
   Each has a key in the address bar (?tab=), so a refresh or a
   shared link returns to the same tab; Engagement is the default and carries no key.
   `panel`: a tenant can switch that panel off, which hides the tab. */
const TABS: { key: string; label: string; panel?: Panel }[] = [
  { key: 'engagement', label: 'Engagement' },
  { key: 'skills', label: 'Skills', panel: 'skills' },
  { key: 'course-progress', label: 'Course Progress' },
  { key: 'external-training', label: 'External Training', panel: 'external' },
]

/* Enrolment lifecycle. Scheduled = start date still ahead, so the learner
   can't open it yet; Failed = attempt finished below the pass mark. */
type Status = 'Scheduled' | 'Not Started' | 'In Progress' | 'Overdue' | 'Failed' | 'Completed'

export interface CourseProgress {
  id: string
  course: string
  thumb: string
  startDate: string
  dueDate: string
  progress: number
  score: number | null
  status: Status
  completionDate: string | null
  /** Mandatory compliance training; drives the Compliance Only view. */
  compliance: boolean
}

/* Covers every status so each row action has a row to act on. Rules the data
   holds to (today is Aug 2026): only Completed carries a completion date and
   100% progress; Failed finished its attempt but scored under the pass mark;
   Scheduled starts in the future, so progress is 0 and nothing is late. */
export const COURSES: CourseProgress[] = [
  { id: '1', course: 'Anti Money Laundering and Terrorist Financing', thumb: thumb1, startDate: '2026-01-12', dueDate: '2026-02-13', progress: 100, score: 80, status: 'Completed', completionDate: '2026-02-02', compliance: true },
  { id: '2', course: 'Fraud Prevention and Risk Assessment', thumb: thumb2, startDate: '2026-02-02', dueDate: '2026-03-06', progress: 100, score: 92, status: 'Completed', completionDate: '2026-02-27', compliance: false },
  { id: '3', course: 'Compliance Strategies for Financial Institutions', thumb: thumb3, startDate: '2026-03-09', dueDate: '2026-04-10', progress: 100, score: 75, status: 'Completed', completionDate: '2026-04-01', compliance: true },
  { id: '4', course: 'Counteracting Financial Crimes and Corruption', thumb: thumb4, startDate: '2026-06-01', dueDate: '2026-07-03', progress: 100, score: 41, status: 'Failed', completionDate: null, compliance: true },
  { id: '5', course: 'Regulatory Frameworks for Money Laundering Prevention', thumb: thumb5, startDate: '2026-06-15', dueDate: '2026-07-17', progress: 100, score: 38, status: 'Failed', completionDate: null, compliance: true },
  { id: '6', course: 'Financial Integrity and Security Management', thumb: thumb6, startDate: '2026-05-18', dueDate: '2026-06-19', progress: 45, score: null, status: 'Overdue', completionDate: null, compliance: true },
  { id: '7', course: 'Terrorism Financing and Economic Stability', thumb: thumb7, startDate: '2026-06-22', dueDate: '2026-07-24', progress: 0, score: null, status: 'Overdue', completionDate: null, compliance: true },
  { id: '8', course: 'Sanctions Screening and Reporting Obligations', thumb: thumb8, startDate: '2026-07-20', dueDate: '2026-08-21', progress: 65, score: null, status: 'In Progress', completionDate: null, compliance: true },
  { id: '9', course: 'Know Your Customer Due Diligence', thumb: thumb9, startDate: '2026-07-27', dueDate: '2026-08-28', progress: 20, score: null, status: 'In Progress', completionDate: null, compliance: true },
  { id: '10', course: 'Bribery and Corruption Awareness', thumb: thumb1, startDate: '2026-08-03', dueDate: '2026-09-04', progress: 0, score: null, status: 'Not Started', completionDate: null, compliance: false },
  { id: '11', course: 'Data Protection for Financial Services', thumb: thumb2, startDate: '2026-09-07', dueDate: '2026-10-09', progress: 0, score: null, status: 'Scheduled', completionDate: null, compliance: false },
  { id: '12', course: 'Whistleblowing and Speak-Up Culture', thumb: thumb3, startDate: '2026-10-05', dueDate: '2026-11-06', progress: 0, score: null, status: 'Scheduled', completionDate: null, compliance: false },
  /* Completed in the previous CPD year, so that year shows a course and external training (Bruno, 2026-12-16). */
  { id: '13', course: 'GDPR Essentials (Global): Handling Personal Data, Consent and Breach Reporting', thumb: thumb4, startDate: '2025-09-08', dueDate: '2025-10-10', progress: 100, score: 88, status: 'Completed', completionDate: '2025-10-02', compliance: true },
]

/* Standing for the whole course list — deliberately NOT derived from the
   filtered rows, so the summary stays a fixed reference point while the search
   and filters narrow the table below. "At risk" is Not Started, per the Figma.
   Plain rounding means the four can total 102% on a short list; that beats the
   alternative, where two buckets of 1 course read 13% and 12%. */
/* Which statuses each card counts. "At risk" is Not Started plus Failed, the
   breakdown the Figma spells out. Scheduled belongs to no card and is left out
   of the denominator too — those enrolments haven't opened, so they can't yet
   speak to how the learner is doing, and excluding them keeps the four cards
   summing to the active population instead of falling short of 100%. */
export const STAT_GROUPS: Record<CourseStatusCard['key'], Status[]> = {
  completed: ['Completed'],
  'in-progress': ['In Progress'],
  'at-risk': ['Not Started', 'Failed'],
  overdue: ['Overdue'],
}

export const shareOf = (list: CourseProgress[], statuses: Status[]) => {
  const active = list.filter((c) => c.status !== 'Scheduled')
  const count = active.filter((c) => statuses.includes(c.status)).length
  return active.length ? Math.round((count / active.length) * 100) : 0
}

/* Course Progress view (Figma People 10259:62567): all enrolments, or only the
   compliance ones. Scopes the stats, filters and table alike. */
type CourseView = 'all' | 'compliance'

/* Overdue and Failed intentionally share the red error pill — colour carries
   severity, the label carries which. Matches how Failed reads on My Team. */
export const STATUS_BADGE: Record<Status, 'success' | 'informative' | 'in-progress' | 'error' | 'scheduled'> = {
  Scheduled: 'scheduled',
  'Not Started': 'informative',
  'In Progress': 'in-progress',
  Overdue: 'error',
  Failed: 'error',
  Completed: 'success',
}

type SortKey = 'startDate' | 'dueDate' | 'progress' | 'score' | 'status' | 'completionDate'

// Lifecycle order: not yet open → in flight → gone wrong → done.
const STATUS_ORDER: Record<Status, number> = {
  Scheduled: 0,
  'Not Started': 1,
  'In Progress': 2,
  Overdue: 3,
  Failed: 4,
  Completed: 5,
}

function compareCourses(a: CourseProgress, b: CourseProgress, key: SortKey): number {
  switch (key) {
    case 'progress':
      return a.progress - b.progress
    case 'score':
      return (a.score ?? -1) - (b.score ?? -1)
    case 'status':
      return STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
    default:
      // date columns — ISO strings sort lexicographically; nulls sort first
      return (a[key] ?? '').localeCompare(b[key] ?? '')
  }
}

const FILTER_KIND = Object.fromEntries(FILTER_DEFS.map((d) => [d.id, d.kind])) as Record<FilterId, FilterValue['kind']>

/* Enrolment-level row actions — same set as the course enrolments page; each
   Course Progress row is an enrolment (this learner × this course). */
const ROW_MENU_ITEMS: RowMenuItem[] = [
  { key: 'view-progress', label: 'View progress', icon: <TaskSquare size={20} color="currentColor" variant="Linear" /> },
  /* Reminders are automated per course (see Workflows); this is the manual nudge
     for the exceptional case, so it stays single-row — never a bulk action. */
  { key: 'download-certificate', label: 'Download certificate', icon: <ImportCurve size={20} color="currentColor" variant="Linear" /> },
  { key: 'send-reminder', label: 'Send reminder', icon: <NotificationBing size={20} color="currentColor" variant="Linear" /> },
  { key: 'extend-due-date', label: 'Extend due date', icon: <CalendarAdd size={20} color="currentColor" variant="Linear" /> },
  { key: 'edit-start-date', label: 'Edit start date', icon: <CalendarEdit size={20} color="currentColor" variant="Linear" /> },
  /* Refresh, not RotateLeft — the bar uses RotateLeft for "give another
     attempt", so recurrence keeps its own glyph to stay unambiguous. */
  { key: 'edit-repeat-rules', label: 'Edit repeat rules', icon: <Refresh size={20} color="currentColor" variant="Linear" /> },
  { key: 'give-another-attempt', label: 'Give another attempt', icon: <RotateLeft size={20} color="currentColor" variant="Linear" /> },
  { key: 'restart-enrolment', label: 'Restart enrolment', icon: <Repeat size={20} color="currentColor" variant="Linear" /> },
  { key: 'unenrol', label: 'Unenrol', icon: <UserMinus size={20} color="currentColor" variant="Linear" />, danger: true, dividerBefore: true },
]

/* Floating-bar actions — the subset of the row menu that means something across a
   whole selection. Derived from ROW_MENU_ITEMS so the glyphs and wording can never
   drift between the two menus. No divider before Unenrol here. */
const BULK_ACTION_KEYS = new Set([
  'download-certificate',
  'extend-due-date',
  'edit-start-date',
  'give-another-attempt',
  'restart-enrolment',
  'unenrol',
])
/* A manager on a team member's profile follows progress; changing an enrolment is an
   admin's job. They keep only these actions, in the row menu and the bulk bar. */
const MANAGER_ACTION_KEYS = new Set(['view-progress', 'download-certificate', 'send-reminder'])

const BULK_MENU_ITEMS: RowMenuItem[] = ROW_MENU_ITEMS.filter((item) => BULK_ACTION_KEYS.has(item.key)).map(
  ({ dividerBefore: _divider, ...item }) =>
    item.key === 'download-certificate' ? { ...item, label: 'Download certificates' } : item,
)

/* Which statuses an action can act on. The test is whether the action still has
   something ahead of the learner to change: dates only matter while the course
   is unfinished, retries only once an attempt has concluded. Actions absent
   here — view progress, edit repeat rules, unenrol — are always valid, being
   read-only or configuration that is independent of progress. */
const ACTION_RULES: Record<string, { statuses: Status[]; reason: string }> = {
  'download-certificate': {
    statuses: ['Completed'],
    reason: 'Only for completed courses with a certificate',
  },
  'edit-start-date': {
    statuses: ['Scheduled'],
    reason: 'Only before the enrolment begins',
  },
  'extend-due-date': {
    statuses: ['Scheduled', 'Not Started', 'In Progress', 'Overdue'],
    reason: 'Only while there is still something to complete',
  },
  'send-reminder': {
    statuses: ['Not Started', 'In Progress', 'Overdue'],
    reason: 'Only while the course is open to the learner',
  },
  'give-another-attempt': {
    statuses: ['Failed', 'Completed'],
    reason: 'Only after an attempt has finished',
  },
  'restart-enrolment': {
    statuses: ['In Progress', 'Overdue', 'Failed', 'Completed'],
    reason: 'Nothing has happened yet — edit the dates instead',
  },
}

const allows = (key: string, course: CourseProgress) => {
  // A certificate also needs the course to award one (DES-366).
  if (key === 'download-certificate' && !getCourseRule(course.course).certificate) return false
  const rule = ACTION_RULES[key]
  return !rule || rule.statuses.includes(course.status)
}

/* Short by default; only grows when part of the selection was left out, so the
   numbers appear exactly when they carry information. */
const outcomeToast = (base: string, applied: number, skipped: number) =>
  skipped === 0
    ? base
    : `${base} on ${applied} ${applied === 1 ? 'course' : 'courses'} · ${skipped} skipped`

const ROW_ACTION_LABEL: Record<string, string> = {
  'view-progress': 'View progress',
  'send-reminder': 'Send reminder',
  'extend-due-date': 'Extend due date',
  'edit-start-date': 'Edit start date',
  'edit-repeat-rules': 'Edit repeat rules',
  'give-another-attempt': 'Give another attempt',
  'restart-enrolment': 'Restart enrolment',
  unenrol: 'Unenrol',
}

function DateCell({ value }: { value: string | null }) {
  if (!value) return <span className="up-muted">–</span>
  const d = new Date(value + 'T00:00:00')
  return (
    <span className="tbl-date">
      <span className="day">{d.toLocaleString('en-US', { month: 'short' })} {d.getDate()},</span>
      <span className="year">{d.getFullYear()}</span>
    </span>
  )
}


function UserProfile() {
  const navigate = useNavigate()
  const { id = '1' } = useParams<{ id: string }>()
  /* Two doors into this page, and the route says which one the visitor came
     through: /people/:id from the admin People table, /my-team/people/:id from
     a manager's team list. That decides both the chrome the page wears and
     where its breadcrumb goes back to — a manager who never left the learner
     app should not land in the admin side by clicking a name. Either route
     resolves either roster, so a pasted link still finds its person. */
  const { pathname } = useLocation()
  /* A third door: /my-learning is the signed-in person's own page (DES-369), opened from
     the My Learning item. Not every learner manages a team, so it must not sit under
     My Team; it wears the learner chrome with My Learning lit. */
  const onMyLearning = pathname.startsWith('/my-learning')
  const isLearnerView = onMyLearning || pathname.startsWith('/my-team')
  const person = PEOPLE[id] ?? teamProfiles[id] ?? PEOPLE['1']
  /* External Training viewer (D13): the admin side edits; under /my-team the signed-in
     learner sees their own records and a manager their team's, read-only. Anyone else
     under /my-team gets the team guard (Blocker 2). */
  const externalViewer: ExternalTrainingViewer | null = !isLearnerView
    ? 'admin'
    : id === SIGNED_IN_LEARNER_ID
      ? 'learner'
      : teamProfiles[id]
        ? 'manager'
        : null

  /* View only is decided by who is looking, not by the route (D9): the signed-in person
     on their own page, whether they came through My Learning or My Team. */
  const isOwn = externalViewer === 'learner'

  /* The tab lives in the address bar. Changing it replaces the history entry, so Back
     leaves the page instead of walking through the tabs. A row about courses or external
     training links straight to its tab (D5, D13); an unknown key, or the key of a
     switched-off panel, falls back to Engagement. */
  const [searchParams, setSearchParams] = useSearchParams()
  const hidden = new Set((searchParams.get('hide') ?? '').split(',').map((h) => h.trim()).filter(Boolean))
  // DES-364: the CPD tab is the learner's own, and only once the tenant uses CPD.
  const cpdRules = useCourseRules()
  const cpdTraining = useExternalTraining()
  const showCpd = isOwn && tenantUsesCpd(cpdRules, cpdTraining)
  const tabs = [
    ...TABS.filter((t) => !t.panel || !hidden.has(t.panel)),
    ...(showCpd ? [{ key: 'cpd', label: 'CPD' }] : []),
  ]
  const activeTab = tabs.find((t) => t.key === searchParams.get('tab'))?.key ?? 'engagement'
  const setActiveTab = (key: string) => {
    const params = new URLSearchParams(searchParams)
    if (key === 'engagement') params.delete('tab')
    else params.set('tab', key)
    setSearchParams(params, { replace: true })
  }
  // Prototype only: ?empty=1 shows Engagement for a person with no activity yet.
  const noActivity = searchParams.get('empty') === '1'
  /* Narrow web: the tab row scrolls sideways, so bring the active tab into view. */
  const headerRef = useRef<HTMLElement>(null)
  useEffect(() => {
    headerRef.current?.querySelector('.ds-tab--selected')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [activeTab])
  const [assignOpen, setAssignOpen] = useState(false)
  // Due dates are editable via the bulk actions, so the list is state, not the const.
  const [courses, setCourses] = useState<CourseProgress[]>(COURSES)
  const courseRules = useCourseRules()
  const [view, setView] = useState<CourseView>('all')
  /* Courses assigned from this profile join Course Progress as new enrolments: Not
     Started when they start today, Scheduled when they start later. Re-assigning a
     course the person already has replaces that row (a restart). */
  const addAssigned = (assigned: { course: AssignCourse; startOffset: number }[], skipped = 0) => {
    const isoIn = (days: number) => {
      const d = new Date()
      d.setDate(d.getDate() + days)
      return d.toISOString().slice(0, 10)
    }
    const rows: CourseProgress[] = assigned.map(({ course, startOffset }) => ({
      id: `assigned-${course.id}`,
      course: course.name,
      thumb: course.thumb,
      startDate: isoIn(startOffset),
      dueDate: course.due.kind === 'none' ? '' : isoIn(startOffset + course.due.daysAfterStart),
      progress: 0,
      score: null,
      status: startOffset === 0 ? 'Not Started' : 'Scheduled',
      completionDate: null,
      compliance: false,
    }))
    const names = new Set(rows.map((r) => r.course))
    setCourses((cs) => [...rows, ...cs.filter((c) => !names.has(c.course))])
    // The wizard closes straight after, so the toast lands on Course Progress with the new rows.
    // It names skipped courses too, so the admin can confirm what didn't happen.
    if (rows.length > 0)
      showToast(
        'success',
        `${rows.length} ${rows.length === 1 ? 'course' : 'courses'} assigned to ${person.name}${skipped ? ` · ${skipped} skipped` : ''}`,
      )
  }
  /* What the wizard says this person already has comes from this table, so every
     "Already enrolled" or "Already completed" it shows can be checked here. Failed is
     still a live enrolment (a retake is due). */
  const statusFor = (course: { name: string }): EnrolmentStatus => {
    const row = courses.find((c) => c.course === course.name)
    if (!row) return 'none'
    const map: Record<Status, EnrolmentStatus> = {
      Completed: 'completed',
      'In Progress': 'in-progress',
      Failed: 'in-progress',
      Overdue: 'overdue',
      'Not Started': 'not-started',
      Scheduled: 'not-started',
    }
    return map[row.status]
  }
  const inView = (c: CourseProgress) => view === 'all' || c.compliance
  /* Which enrolments the Extend-due-date modal is acting on: the whole
     selection ('bulk') or the single row its menu was opened from. */
  const [extendTarget, setExtendTarget] = useState<'bulk' | CourseProgress | null>(null)
  const [startDateTarget, setStartDateTarget] = useState<'bulk' | CourseProgress | null>(null)
  const [attemptTarget, setAttemptTarget] = useState<'bulk' | CourseProgress | null>(null)
  const [unenrolTarget, setUnenrolTarget] = useState<'bulk' | CourseProgress | null>(null)
  const [sortKey, setSortKey] = useState<SortKey>('startDate')
  const [sortDesc, setSortDesc] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [filterActive, setFilterActive] = useState<FilterId[]>([])
  const [filterValues, setFilterValues] = useState<Record<string, FilterValue>>({})
  const [filtersExpanded, setFiltersExpanded] = useState(false)
  const { toasts, show: showToast } = useToast()

  const addFilter = (id: FilterId) => {
    setFilterActive((prev) => (prev.includes(id) ? prev : [...prev, id]))
    setFilterValues((prev) => ({ ...prev, [id]: prev[id] ?? defaultValueFor(FILTER_KIND[id]) }))
    setFiltersExpanded(true)
  }
  const removeFilter = (id: FilterId) => {
    setFilterActive((prev) => prev.filter((f) => f !== id))
    setFilterValues((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
  }
  const setFilterValue = (id: FilterId, value: FilterValue) => setFilterValues((prev) => ({ ...prev, [id]: value }))
  const clearFilters = () => {
    setFilterActive([])
    setFilterValues({})
  }

  const handleRowAction = (key: string, row: CourseProgress) => {
    if (key === 'extend-due-date') {
      setExtendTarget(row)
      return
    }
    if (key === 'edit-start-date') {
      setStartDateTarget(row)
      return
    }
    if (key === 'give-another-attempt') {
      setAttemptTarget(row)
      return
    }
    if (key === 'download-certificate') {
      downloadCourseCertificate(row)
      showToast('success', 'Downloading certificate')
      return
    }
    if (key === 'send-reminder') {
      showToast('success', `Reminder sent to ${person.name} for “${row.course}”`)
      return
    }
    if (key === 'unenrol') {
      setUnenrolTarget(row)
      return
    }
    showToast('info', `${ROW_ACTION_LABEL[key] ?? 'Action'} - coming soon`)
  }

  /* Rows in the selection an action can actually touch. A mixed selection runs
     on the eligible subset rather than blocking outright — with 40 rows picked,
     a greyed-out button never says which row poisoned it. */
  const eligible = (key: string) => courses.filter((c) => selected.has(c.id) && allows(key, c))

  const handleBulkAction = (key: string) => {
    const n = selected.size
    if (key === 'extend-due-date') {
      setExtendTarget('bulk')
      return
    }
    if (key === 'edit-start-date') {
      setStartDateTarget('bulk')
      return
    }
    if (key === 'give-another-attempt') {
      setAttemptTarget('bulk')
      return
    }
    if (key === 'unenrol') {
      setUnenrolTarget('bulk')
      return
    }
    if (key === 'download-certificate') {
      // One zip of the selected courses' certificates; a toast stands in for the file.
      const applied = eligible(key).length
      const skipped = n - applied
      showToast('success', `Downloading ${applied} certificate${applied === 1 ? '' : 's'}${skipped ? ` · ${skipped} skipped` : ''}`)
      setSelected(new Set())
      return
    }
    showToast('info', `${ROW_ACTION_LABEL[key] ?? 'Action'} - ${n} selected - coming soon`)
  }

  /* Remove the targeted enrolments from the list (Figma People 9714:97247). */
  const confirmUnenrol = () => {
    const isBulk = unenrolTarget === 'bulk'
    const ids = isBulk ? new Set(selected) : new Set(unenrolTarget ? [unenrolTarget.id] : [])
    setCourses((prev) => prev.filter((c) => !ids.has(c.id)))
    showToast('success', ids.size === 1 ? 'Enrolment removed' : `${ids.size} enrolments removed`)
    setUnenrolTarget(null)
    if (isBulk) setSelected(new Set())
    // A row unenrolled while selected shouldn't linger in the selection count.
    else setSelected((prev) => new Set([...prev].filter((id) => !ids.has(id))))
  }

  /* Apply the new due date to every selected enrolment. A specific date lands on
     all of them; a day offset shifts each row from its own current due date. */
  const applyExtension = (value: ExtendDueDate) => {
    const isBulk = extendTarget === 'bulk'
    const ids = isBulk
      ? new Set(eligible('extend-due-date').map((c) => c.id))
      : new Set(extendTarget ? [extendTarget.id] : [])
    const skipped = isBulk ? selected.size - ids.size : 0
    setCourses((prev) =>
      prev.map((c) => {
        if (!ids.has(c.id)) return c
        if (value.mode === 'date') return { ...c, dueDate: value.date }
        const d = new Date(`${c.dueDate}T00:00:00`)
        d.setDate(d.getDate() + value.days)
        return { ...c, dueDate: d.toISOString().slice(0, 10) }
      }),
    )
    showToast('success', outcomeToast('Due date extended', ids.size, skipped))
    setExtendTarget(null)
    // A row action shouldn't disturb a selection the admin is still building.
    if (isBulk) setSelected(new Set())
  }

  /* Set the enrolment start date on the targeted rows. The timezone is
     collected per the design but has nowhere to live on an enrolment yet, so
     it only surfaces in the confirmation. */
  const applyStartDate = ({ date }: StartDateChange) => {
    const isBulk = startDateTarget === 'bulk'
    const ids = isBulk
      ? new Set(eligible('edit-start-date').map((c) => c.id))
      : new Set(startDateTarget ? [startDateTarget.id] : [])
    const skipped = isBulk ? selected.size - ids.size : 0
    setCourses((prev) => prev.map((c) => (ids.has(c.id) ? { ...c, startDate: date } : c)))
    showToast('success', outcomeToast('Start date updated', ids.size, skipped))
    setStartDateTarget(null)
    if (isBulk) setSelected(new Set())
  }

  /* A fresh attempt in the same enrolment: progress and score wipe, the row
     goes back to In Progress, and any completion date is cleared. Start date
     and due date are untouched — the modal promises they stay put. */
  const applyAnotherAttempt = () => {
    const isBulk = attemptTarget === 'bulk'
    const ids = isBulk
      ? new Set(eligible('give-another-attempt').map((c) => c.id))
      : new Set(attemptTarget ? [attemptTarget.id] : [])
    const skipped = isBulk ? selected.size - ids.size : 0
    setCourses((prev) =>
      prev.map((c) =>
        ids.has(c.id)
          ? { ...c, progress: 0, score: null, status: 'In Progress' as Status, completionDate: null }
          : c,
      ),
    )
    showToast('success', outcomeToast(`New attempt started for ${person.name}`, ids.size, skipped))
    setAttemptTarget(null)
    if (isBulk) setSelected(new Set())
  }

  const rows = useMemo(() => {
    const filtered = courses.filter((c) => (view === 'all' || c.compliance) && matchesCourse(c, filterActive, filterValues))
    const sorted = [...filtered].sort((a, b) => compareCourses(a, b, sortKey))
    return sortDesc ? sorted.reverse() : sorted
  }, [courses, view, sortKey, sortDesc, filterActive, filterValues])

  // Click a sortable header: same column flips direction, a new column starts ascending.
  const handleSort = (key: SortKey) => {
    if (key === sortKey) setSortDesc((s) => !s)
    else {
      setSortKey(key)
      setSortDesc(false)
    }
  }

  // Sort arrow: always shown on the active column (rotates for direction),
  // revealed on hover for the other sortable columns (see .up-sort in the CSS).
  const sortArrow = (key: SortKey) => (
    <ArrowDown
      size={16}
      color="currentColor"
      variant="Linear"
      className={`up-sort${sortKey === key ? ' up-sort--active' : ''}${sortKey === key && sortDesc ? ' up-sort--desc' : ''}`}
    />
  )

  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id))

  const toggleAll = () =>
    setSelected((prev) => {
      if (rows.every((r) => prev.has(r.id))) {
        const next = new Set(prev)
        rows.forEach((r) => next.delete(r.id))
        return next
      }
      return new Set([...prev, ...rows.map((r) => r.id)])
    })

  const toggleRow = (row: CourseProgress) =>
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(row.id) ? next.delete(row.id) : next.add(row.id)
      return next
    })

  /* Prototype download, as on External Training: no certificate file is stored, so this saves a stand-in. */
  const downloadCourseCertificate = (row: CourseProgress) => {
    const body = `Certificate for ${row.course}\nLearner: ${person.name}\nCompleted: ${row.completionDate}\n`
    const url = URL.createObjectURL(new Blob([body], { type: 'text/plain' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${row.course} certificate.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  const columns: Column<CourseProgress>[] = [
    {
      key: 'course',
      header: 'Course',
      width: '2 0 240px',
      render: (row) => (
        <span className="up-course">
          <img className="tbl-thumb" src={row.thumb} alt="" />
          <span className="tbl-stack">
            {/* On their own page the course name opens the course (D14), so an Overdue
                badge is never a dead end. It changes no enrolment. A manager on a team
                member's profile opens the course details for their team instead. */}
            {isOwn || pathname.startsWith('/my-team') ? (
              <button
                type="button"
                className="primary up-course-link"
                onClick={() =>
                  isOwn
                    ? navigate(`/courses/${row.id}`)
                    : navigate(`/my-team/course?title=${encodeURIComponent(row.course)}`, {
                        state: { fromPerson: { id, name: person.name, email: person.email, enrolment: row } },
                      })
                }
              >
                {row.course}
              </button>
            ) : (
              <span className="primary">{row.course}</span>
            )}
          </span>
        </span>
      ),
    },
    {
      key: 'startDate',
      header: <span className="up-th-sort">Start Date{sortArrow('startDate')}</span>,
      sortable: true,
      width: '0 0 108px',
      render: (row) => <DateCell value={row.startDate} />,
    },
    {
      key: 'dueDate',
      header: <span className="up-th-sort">Due Date{sortArrow('dueDate')}</span>,
      sortable: true,
      width: '0 0 108px',
      render: (row) => <DateCell value={row.dueDate} />,
    },
    {
      key: 'progress',
      header: (
        <span className="up-th-sort">
          Progress
          <Tooltip position="Top" text="Share of the course the learner has completed." />
          {sortArrow('progress')}
        </span>
      ),
      sortable: true,
      width: '0 0 156px',
      render: (row) => <ProgressBar value={row.progress} width={72} showValue label={`${row.course} progress`} />,
    },
    {
      key: 'score',
      header: (
        <span className="up-th-sort">
          Score
          <Tooltip position="Top" text="Latest quiz or assessment score for this course." />
          {sortArrow('score')}
        </span>
      ),
      sortable: true,
      width: '0 0 100px',
      render: (row) => (row.score != null ? `${row.score}%` : <span className="up-muted">–</span>),
    },
    {
      key: 'status',
      header: <span className="up-th-sort">Status{sortArrow('status')}</span>,
      sortable: true,
      width: '0 0 140px',
      render: (row) => <Badge type={STATUS_BADGE[row.status]} label={row.status} icon={false} />,
    },
    {
      key: 'completionDate',
      header: <span className="up-th-sort">Completion Date{sortArrow('completionDate')}</span>,
      sortable: true,
      width: '0 0 150px',
      render: (row) => <DateCell value={row.completionDate} />,
    },
    {
      key: 'validUntil',
      header: 'Expiry date',
      width: '0 0 108px',
      // Completed rows only; a re-enrolled course in progress shows a dash (DES-366).
      render: (row) => (
        <DateCell
          value={row.status === 'Completed' ? validUntil(row.completionDate, courseRules[row.course]?.validityMonths ?? null) : null}
        />
      ),
    },
    // Enrolment actions are for managers and admins; the person's own page is view only.
    ...(isOwn ? [] : [{
      key: 'actions',
      header: '',
      width: '0 0 52px',
      align: 'center',
      render: (row) => (
        <RowActionsMenu
          items={ROW_MENU_ITEMS.filter((item) => externalViewer !== 'manager' || MANAGER_ACTION_KEYS.has(item.key)).map((item) =>
            allows(item.key, row) ? item : { ...item, disabled: true },
          )}
          onSelect={(key) => handleRowAction(key, row)}
          ariaLabel={`Actions for ${row.course}`}
        />
      ),
    } satisfies Column<CourseProgress>]),
  ]

  /* The same profile, rendered in whichever shell the route belongs to — admin
     chrome under /people/:id, the learner chrome under /my-team/people/:id.
     .mt-body already pads, so the page drops its own padding inside it. */
  const page = (
        <div className={`up-page${isLearnerView ? ' up-page--in-shell' : ''}`}>
          {/* Admin only. In the learner shell the lit My Team item in the side
              panel is already the way back, so a trail saying the same thing is
              a second answer to a question nobody asked. */}
          {!isLearnerView && (
            <Breadcrumb
              className="up-breadcrumb"
              items={[
                { label: 'People', onClick: () => navigate('/people') },
                { label: person.name },
              ]}
            />
          )}

          {/* A manager who opens someone outside their team sees this and nothing else. */}
          {!externalViewer ? (
            <p className="uet-text uet-guard">You can only see people in your team.</p>
          ) : (<>
          {/* Profile header — divider sits between the headline and the tabs (per headers.md) */}
          <header className="up-header" ref={headerRef}>
            <div className="up-headline">
              <Avatar name={person.name} size={56} src={person.avatarImg} />
              <div className="up-title-group">
                <h2 className="up-name">{person.name}</h2>
                <p className="up-meta">{person.role} · {person.email}</p>
              </div>
              {/* The person's own page, and admins on People; a manager never edits their team.
                  What it opens is not designed yet. */}
              {(isOwn || externalViewer === 'admin') && (
                <div className="up-ctas">
                  <Button hierarchy="primary">
                    Edit Profile
                  </Button>
                </div>
              )}
            </div>

            <div className="up-divider" />

            <Tabs
              items={tabs.map((tab) => ({ key: tab.key, label: tab.label }))}
              activeKey={activeTab}
              onChange={setActiveTab}
              ariaLabel="Profile sections"
            />
          </header>

          {activeTab === 'engagement' ? (
            <EngagementPanel
              own={isOwn}
              firstName={person.name.split(' ')[0]}
              showLeaderboard={isOwn && !hidden.has('leaderboard')}
              empty={noActivity}
            />
          ) : activeTab === 'skills' ? (
            <SkillsTab />
          ) : activeTab === 'external-training' ? (
            <ExternalTrainingTab personId={id} personName={person.name} viewer={externalViewer} showToast={showToast} />
          ) : activeTab === 'cpd' ? (
            <CpdTab
              personId={id}
              personName={person.name}
              personEmail={person.email}
              completions={courses
                .filter((c) => c.status === 'Completed')
                .map((c) => ({ course: c.course, completionDate: c.completionDate }))}
              showToast={showToast}
            />
          ) : (<>
          <div className="up-view-row">
            <ContentSwitcher
              className="up-view-switcher"
              ariaLabel="Course view"
              items={[
                { key: 'all', label: 'All Courses' },
                { key: 'compliance', label: `Compliance Only (${courses.filter((c) => c.compliance).length})` },
              ]}
              activeKey={view}
              onChange={(key) => {
                setView(key as CourseView)
                // Rows outside the new view shouldn't stay silently selected.
                setSelected(new Set())
              }}
            />
            {/* Admin only, and a Course Progress action, so it lives in this tab: the
                Assign Courses flow with this person already chosen (Courses → Review). */}
            <div className="up-view-ctas">
              {!isLearnerView && (
                <Button hierarchy="secondary" onClick={() => setAssignOpen(true)}>
                  Assign Courses
                </Button>
              )}
            </div>
          </div>

          {/* Standing at a glance, before the rows (Figma People 9192:42911).
              Follows the view switcher above; search and filters below narrow
              the table, never this. */}
          <div className="up-stats">
            {COURSE_STATUS_CARDS.map((c) => (
              <StatTile
                layout="inline"
                key={c.key}
                icon={c.icon}
                label={c.label}
                tooltip={c.tooltip}
                value={`${shareOf(COURSES.filter(inView), STAT_GROUPS[c.key])}%`}
              />
            ))}
          </div>

          {/* Smart filters */}
          <CourseFilters
            courses={courses.filter(inView)}
            active={filterActive}
            values={filterValues}
            expanded={filtersExpanded}
            onAdd={addFilter}
            onRemove={removeFilter}
            onSetValue={setFilterValue}
            onClear={clearFilters}
            onToggleExpanded={() => setFiltersExpanded((e) => !e)}
          />

          {/* Course Progress table — or a no-results empty state when the
              filters exclude everything (DS empty-state.md). */}
          {rows.length === 0 ? (
            <div className="up-empty" role="status">
              <img className="up-empty-illustration" src={noResultsIllustration} alt="" width={72} height={72} />
              <div className="up-empty-info">
                <p className="up-empty-title">No results</p>
                <p className="up-empty-desc">No courses match your filters.</p>
                <button type="button" className="up-empty-cta" onClick={clearFilters}>
                  Clear Filters
                </button>
              </div>
            </div>
          ) : (
            <div className="up-course-table">
            <Table
              columns={columns}
              rows={rows}
              getRowKey={(row) => row.id}
              selectable={!isOwn}
              isSelected={(row) => selected.has(row.id)}
              allSelected={allSelected}
              onToggleRow={toggleRow}
              onToggleAll={toggleAll}
              onSort={(key) => handleSort(key as SortKey)}
              pagination={{ from: rows.length ? 1 : 0, to: rows.length, total: rows.length }}
            />
            </div>
          )}
          </>)}

          </>)}
        </div>
  )

  const overlays = (
    <>
      {/* Always mounted — the bar shows/hides itself off `count` so it can animate out. */}
      <BulkActionBar count={selected.size} onClear={() => setSelected(new Set())}>
        <RowActionsMenu
          items={BULK_MENU_ITEMS.filter((item) => externalViewer !== 'manager' || MANAGER_ACTION_KEYS.has(item.key)).map((item) =>
            // Greyed only when the action can touch nothing in the selection.
            eligible(item.key).length === 0
              ? { ...item, disabled: true, title: ACTION_RULES[item.key]?.reason }
              : item,
          )}
          onSelect={handleBulkAction}
          ariaLabel="Actions for the selected enrolments"
          placement="top"
          caret={false}
          triggerClassName="bulk-bar-btn bulk-bar-btn--outlined bulk-bar-trigger"
          triggerContent={
            <>
              Actions
              <span className="bulk-bar-trigger-chevron">
                <ArrowDown2 size={20} color="currentColor" variant="Linear" />
              </span>
            </>
          }
        />
      </BulkActionBar>

      {extendTarget && (
        <ExtendDueDateModal
          count={extendTarget === 'bulk' ? eligible('extend-due-date').length : 1}
          courseName={extendTarget === 'bulk' ? undefined : extendTarget.course}
          onClose={() => setExtendTarget(null)}
          onApply={applyExtension}
        />
      )}

      {startDateTarget && (
        <EditStartDateModal
          count={startDateTarget === 'bulk' ? eligible('edit-start-date').length : 1}
          courseName={startDateTarget === 'bulk' ? undefined : startDateTarget.course}
          startDate={startDateTarget === 'bulk' ? undefined : startDateTarget.startDate}
          onClose={() => setStartDateTarget(null)}
          onApply={applyStartDate}
        />
      )}

      {attemptTarget && (
        <GiveAnotherAttemptModal
          count={attemptTarget === 'bulk' ? eligible('give-another-attempt').length : 1}
          courseName={attemptTarget === 'bulk' ? undefined : attemptTarget.course}
          learnerName={person.name}
          onClose={() => setAttemptTarget(null)}
          onApply={applyAnotherAttempt}
        />
      )}

      <ConfirmModal
        open={!!unenrolTarget}
        onClose={() => setUnenrolTarget(null)}
        className="up-unenrol-modal"
        ariaLabel="Unenrol learners"
      >
        <div className="confirm-modal-header confirm-modal-header--center">
          <UserMinus size={56} color="var(--danger-500)" variant="Linear" />
          <div className="up-unenrol-text">
            <h2 className="confirm-modal-title">Unenrol learners</h2>
            <p className="confirm-modal-body">
              The current enrolments will be removed and the learners will no longer be able to access the course.
            </p>
          </div>
        </div>
        <div className="confirm-modal-actions up-unenrol-actions">
          <Button hierarchy="tertiary" onClick={() => setUnenrolTarget(null)}>
            Cancel
          </Button>
          <Button intent="danger" onClick={confirmUnenrol}>
            Unenrol
          </Button>
        </div>
      </ConfirmModal>

      <ToastContainer toasts={toasts} />
    </>
  )

  if (isLearnerView) {
    return (
      <div className="mt-app">
        <WebAppTopNav />

        <div className="mt-main">
          <aside className="mt-side">
            <nav className="mt-side__menu">
              {learnerSideItems.map(({ label, icon: Icon, path }) => {
                /* My Team stays lit while the manager is on one of its profiles —
                   the profile is a level below the tab, not a sibling of it. The
                   person's own page is the My Learning item itself. */
                const isActive = path === (onMyLearning ? '/my-learning' : '/my-team')
                return (
                  <button
                    key={label}
                    type="button"
                    className={`mt-side__item${isActive ? ' mt-side__item--active' : ''}`}
                    onClick={path ? () => navigate(path) : undefined}
                  >
                    <Icon size={24} color={isActive ? 'var(--brand-selected, var(--selected))' : 'var(--brand-nav, var(--text-secondary))'} variant="Bold" />
                    <span>{label}</span>
                  </button>
                )
              })}
              <AdminMenuItem />
            </nav>

            <ProfileMenu />

            <div className="mt-side__powered">
              <span>Powered by</span>
              <Logo size={12} />
            </div>
          </aside>

          <section className="mt-body">
            {/* Mobile web only: the Progress tab holds My Team and My Learning. */}
            {onMyLearning && (
              <div className="mt-mobile-chips">
                <Chip label="My Learning" selected />
                <Chip label="My Team" onClick={() => navigate('/my-team')} />
              </div>
            )}
            {page}
          </section>
        </div>
        <LearnerMobileNav />

        {overlays}
      </div>
    )
  }

  return (
    <div className="up-layout">
      <LeftSidebar />
      <main className="up-main">{page}</main>
      {overlays}
      {/* The shared people roster keys people as person-N; the profile route id is N. */}
      {assignOpen && (
        <AssignCoursesWizard
          personIds={[`person-${id}`]}
          personName={person.name}
          onClose={() => setAssignOpen(false)}
          statusFor={statusFor}
          onLaunched={addAssigned}
          // After Assign Courses: back to Course Progress, showing every course so the new ones are in view.
          onDone={() => {
            setAssignOpen(false)
            setActiveTab('course-progress')
            setView('all')
          }}
        />
      )}
    </div>
  )
}

export default UserProfile
