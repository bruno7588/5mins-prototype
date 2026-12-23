import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowDown2,
  CalendarAdd,
  CalendarEdit,
  Clock,
  ImportCurve,
  PlayCircle,
  Repeat,
  RotateRight,
  TaskSquare,
  TickCircle,
  UserMinus,
  Link21,
  Eye,
} from 'iconsax-react'
import Table, { type Column } from '@/components/Table/Table'
import StatTile from '@/components/StatTile/StatTile'
import { COURSE_STATUS_CARDS, type CourseStatusCard } from '@/data/courseStatusCards'

/* Demo shares for the Enrolments summary stats. */
const CD_STAT_SHARES: Record<CourseStatusCard['key'], number> = { completed: 48, 'in-progress': 21, 'at-risk': 11, overdue: 20 }
import CourseIcon from '@/components/icons/CourseIcon'
import LeftSidebar from '../../components/LeftSidebar/LeftSidebar'
import Search from '../../components/Search/Search'
import Tooltip from '../../components/Tooltip/Tooltip'
import ConfirmModal from '../../components/ConfirmModal/ConfirmModal'
import Alert from '../../components/Alert/Alert'
import Breadcrumb from '../../components/Breadcrumb/Breadcrumb'
import Button from '../../components/Button/Button'
import Radio from '@/components/Radio/Radio'
import ToastContainer, { useToast } from '../../components/Toast/Toast'
import MoreIcon from '../../components/icons/MoreIcon'
import CsvIcon from '@/components/icons/CsvIcon'
import PdfIcon from '@/components/icons/PdfIcon'
import { useDownload } from '@/hooks/useDownload'
import RowActionsMenu, { type RowMenuItem } from '@/components/RowActionsMenu/RowActionsMenu'
import { COURSE_MENU_ITEMS, DeleteCourseDialog, duplicateCourse, editCourseState } from './components/CourseActions/CourseActions'
import BulkActionBar from '@/components/BulkActionBar/BulkActionBar'
import SetCompletedModal, { type Completion } from './components/SetCompletedModal/SetCompletedModal'
import { useCurrentUser, type UserRole } from '@/hooks/useCurrentUser'
import { recordCompletionOperation, SETTINGS_TAB_COURSE_ID } from '@/pages/account/data/mockAudit'
import { track } from '@/utils/analytics'
import jewelsIllustration from '../../assets/programs/jewels.svg'
import { getProgressIllustration } from '@/assets/progress-illustrations'
import { COURSE_TITLE } from './courseTitle'
import CourseSettings from './components/CourseSettings/CourseSettings'
import AssessmentsTab from './components/AssessmentsTab/AssessmentsTab'
import SignOffTab from './components/SignOffTab/SignOffTab'
import { SIGN_OFF_DEMO_COURSE } from '@/data/trainerSignOff'
import EnrolCourseModal from './components/EnrolCourseModal/EnrolCourseModal'
import '../people/People.css'
import CourseFilters, { matchesCourse, defaultValueFor, FILTER_DEFS, type FilterId, type FilterRow, type FilterValue } from '@/pages/user-profile/components/CourseFilters/CourseFilters'
import Tabs from '@/components/Tabs/Tabs'
import ProgressBar from '@/components/ProgressBar/ProgressBar'
import './CourseDetails.css'
import WebAppTopNav from '@/components/WebAppTopNav/WebAppTopNav'
import LearnerMobileNav from '@/components/LearnerMobileNav/LearnerMobileNav'
import ProfileMenu from '@/components/ProfileMenu/ProfileMenu'
import AdminMenuItem from '@/components/AdminMenuItem/AdminMenuItem'
import { Logo, learnerSideItems, teamEnrolmentsFor } from '../my-team/MyTeam'
import '../my-team/MyTeam.css'
import CourseEventsTab from './components/CourseEvents/CourseEventsTab'
import { courseEvents, useEventsState } from '@/data/events'
import { passScoreOf, useCourseRules } from '@/data/courseValidity'
import type { ImpactGroup, ImpactRow } from '@/data/passScoreImpact'
import { cpdHoursLabel } from '@/data/cpd'
import { closePreview } from '@/data/contentLanguage'

type Tab = 'content' | 'enrolments' | 'assessments' | 'signoff' | 'events' | 'settings' | 'overview'

type LearnerStatus = 'not-started' | 'in-progress' | 'quizzes-pending' | 'completed' | 'failed' | 'overdue'

/* Why a Pass Score change removed a completion (the groups in passScoreImpact). */
type CompletionRemoved = {
  reason: 'reset' | 'failed' | 'lostCompletion'
  completedOn: string
  changedOn: string
}

/* Who recorded a manual completion, and when (DES-333 AC 8). Role is the
   admin's role at the time; a manual score is never recalculated later. */
interface ManualCompletion {
  by: string
  role: string
  /** ISO 8601. */
  at: string
  source: 'manual'
}

interface Learner {
  id: number
  name: string
  email: string
  startDate: string
  dueDate: string
  progress: number
  score: number | null
  status: LearnerStatus
  attemptNo: number
  completionDate: string | null
  repeat: string
  completion?: ManualCompletion
  /** DES-382: a Pass Score change removed their completion. Shows the "Completion removed" note;
      the reason picks the tooltip copy. */
  completionRemoved?: CompletionRemoved
  /** Opened from My Team: the person's My Team profile, in place of the admin one. */
  profilePath?: string
}

const ROLE_LABELS: Record<UserRole, string> = { admin: 'Admin', manager: 'Team Manager', learner: 'Learner' }

const STATUS_LABELS: Record<LearnerStatus, string> = {
  'not-started': 'Not Started',
  'in-progress': 'In Progress',
  'quizzes-pending': 'Retaking Quizzes',
  completed: 'Completed',
  failed: 'Failed',
  overdue: 'Overdue',
}

const TOTAL = 128

const CD_FILTER_IDS: FilterId[] = ['status', 'progress', 'score', 'dueDate', 'startDate', 'completionDate']
const FILTER_KIND = Object.fromEntries(FILTER_DEFS.map((d) => [d.id, d.kind])) as Record<FilterId, FilterValue['kind']>

/** "Aug 27, 2024" -> "2024-08-27", the format the date filters compare against. */
const toIso = (d: string) => {
  const t = new Date(d)
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
}
const toFilterRow = (l: Learner): FilterRow => ({
  course: COURSE_TITLE,
  status: STATUS_LABELS[l.status],
  startDate: toIso(l.startDate),
  dueDate: toIso(l.dueDate),
  completionDate: l.completionDate ? toIso(l.completionDate) : null,
  progress: l.progress,
  score: l.score,
})

// Course-level attempt policy. In the real app these come from the Settings tab
// (CourseSettings: `autoReset` + `maxAttempts`); mirrored here as constants for the prototype.
// The cap is only enforced while auto-reset is on, so it only frames the manual reset when on.
const AUTO_RESET_ON_FAILURE = true
const MAX_COURSE_ATTEMPTS = 3
// Settings tab `enablePassScore` + pass score; null when no pass score is configured (DES-333 BL4).
const COURSE_PASS_SCORE: number | null = 80

const learners: Learner[] = [
  { id: 1, name: 'Anthony Wallace', email: 'anthony.wallace@email.com', startDate: 'Aug 27, 2024', dueDate: 'Oct 25, 2025', progress: 100, score: 60, status: 'failed', attemptNo: 2, completionDate: 'Sep 25, 2025', repeat: 'Every 12 months' },
  { id: 2, name: 'Sophia Carter', email: 'sophia.carter@email.com', startDate: 'Aug 27, 2024', dueDate: 'Oct 25, 2025', progress: 100, score: 92, status: 'completed', attemptNo: 1, completionDate: 'Sep 25, 2025', repeat: 'Never' },
  { id: 3, name: 'Oliver Bennett', email: 'oliver.bennett@email.com', startDate: 'Jul 14, 2024', dueDate: 'Oct 25, 2025', progress: 0, score: null, status: 'not-started', attemptNo: 1, completionDate: null, repeat: 'Every 12 months' },
  { id: 4, name: 'Emma Thompson', email: 'emma.thompson@email.com', startDate: 'Aug 27, 2024', dueDate: 'Oct 25, 2025', progress: 100, score: 50, status: 'quizzes-pending', attemptNo: 2, completionDate: null, repeat: 'Every 6 months' },
  { id: 5, name: 'Liam Johnson', email: 'liam.johnson@email.com', startDate: 'Sep 02, 2024', dueDate: 'Nov 30, 2025', progress: 75, score: 70, status: 'overdue', attemptNo: 1, completionDate: null, repeat: 'Never', completionRemoved: { reason: 'lostCompletion', completedOn: '12 Nov 2025', changedOn: '7 Dec 2026' } },
  { id: 6, name: 'Ava Martinez', email: 'ava.martinez@email.com', startDate: 'Aug 27, 2024', dueDate: 'Oct 25, 2025', progress: 100, score: 78, status: 'failed', attemptNo: 3, completionDate: 'Oct 01, 2025', repeat: 'Every 12 months', completionRemoved: { reason: 'failed', completedOn: '1 Oct 2025', changedOn: '7 Dec 2026' } },
  { id: 7, name: 'Noah Davis', email: 'noah.davis@email.com', startDate: 'Aug 27, 2024', dueDate: 'Jan 29, 2027', progress: 50, score: 65, status: 'in-progress', attemptNo: 2, completionDate: null, repeat: 'Every 12 months', completionRemoved: { reason: 'lostCompletion', completedOn: '14 Apr 2026', changedOn: '7 Dec 2026' } },
  { id: 8, name: 'Isabella Lewis', email: 'isabella.lewis@email.com', startDate: 'Jun 18, 2024', dueDate: 'Sep 15, 2025', progress: 100, score: 96, status: 'completed', attemptNo: 1, completionDate: 'Sep 12, 2025', repeat: 'Never' },
  { id: 9, name: 'James Walker', email: 'james.walker@email.com', startDate: 'Aug 27, 2024', dueDate: 'Jan 29, 2027', progress: 99, score: 96, status: 'in-progress', attemptNo: 1, completionDate: null, repeat: 'Every 12 months', completionRemoved: { reason: 'lostCompletion', completedOn: '30 Aug 2026', changedOn: '7 Dec 2026' } },
  { id: 10, name: 'Mia Robinson', email: 'mia.robinson@email.com', startDate: 'Aug 27, 2024', dueDate: 'Oct 25, 2025', progress: 0, score: null, status: 'not-started', attemptNo: 3, completionDate: null, repeat: 'Every 6 months', completionRemoved: { reason: 'reset', completedOn: '2 Mar 2026', changedOn: '7 Dec 2026' } },
]

/* Bulk certificate download: everyone who completed the course. Deactivated
   people are never listed in Enrolments (completion stats ignore them); they
   only exist here, as certificates the admin may choose to include. */
const DEACTIVATED_CERTS = 2
const certCount = (n: number) => `${n} certificate${n === 1 ? '' : 's'}`
/* Stands in for building the ZIP on the server; the real call can fail. */
const fetchCertificates = () => new Promise<void>((resolve) => setTimeout(resolve, 1500))
type CertScope = 'active' | 'all'

const TABS: { key: Tab; label: string; count?: number }[] = [
  { key: 'content', label: 'Course Content' },
  { key: 'enrolments', label: 'Enrolments', count: TOTAL },
  { key: 'assessments', label: 'Responses' },
  { key: 'settings', label: 'Settings' },
  { key: 'overview', label: 'Overview' },
]

/* DES-335: a course with the trainer sign-off requirement gets a Sign-off tab
   after Assessments. In the prototype that is the one demo licensing course. */
const tabsFor = (requiresSignOff: boolean) =>
  requiresSignOff
    ? TABS.flatMap((t) => (t.key === 'assessments' ? [t, { key: 'signoff' as const, label: 'Sign-off' }] : [t]))
    : TABS

// Recurring/repeat-rules glyph (partial arc + dashed arc).
function RepeatRules({ size = 20, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M12.1243 18.0557C15.6993 17.1141 18.3327 13.8641 18.3327 9.9974C18.3327 5.3974 14.6327 1.66406 9.99935 1.66406C4.44102 1.66406 1.66602 6.2974 1.66602 6.2974M5.36602 6.2974H3.34102H1.66602V2.4974" stroke={color} strokeWidth="1.04167" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M1.66602 10C1.66602 14.6 5.39935 18.3333 9.99935 18.3333" stroke={color} strokeWidth="1.04167" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2.5 2.5" />
    </svg>
  )
}

/* Row kebab (shared RowActionsMenu, as on People and the user profile). */
const ROW_MENU: RowMenuItem[] = [
  { key: 'view', label: 'View progress', description: "View learner's lessons and quiz progress", icon: <TaskSquare size={20} color="currentColor" variant="Linear" /> },
  { key: 'extend', label: 'Extend due date', description: 'Give more time to complete the course', icon: <CalendarAdd size={20} color="currentColor" variant="Linear" /> },
  { key: 'editStart', label: 'Edit start date', description: 'Change when the enrolment begins', icon: <CalendarEdit size={20} color="currentColor" variant="Linear" /> },
  { key: 'editRepeat', label: 'Edit repeat rules', description: 'How often this course repeats', icon: <RepeatRules size={20} color="currentColor" /> },
  { key: 'complete', label: 'Mark as completed', description: 'Record this enrolment as completed', icon: <TickCircle size={20} color="currentColor" variant="Linear" /> },
  { key: 'resetProgress', label: 'Reset progress', description: 'Start over from 0% in a new attempt', icon: <RotateRight size={20} color="currentColor" variant="Linear" /> },
  { key: 'restart', label: 'Restart enrolment', description: 'Start a new enrolment with new dates', icon: <Repeat size={20} color="currentColor" variant="Bold" /> },
  { key: 'unenrol', label: 'Unenrol', icon: <UserMinus size={20} color="currentColor" variant="Linear" />, danger: true, dividerBefore: true },
]

/* Only "Mark as completed" and "Reset progress" are built on this page;
   the rest look enabled but do nothing, shown by the arrow cursor. */
const NOT_IN_PROTOTYPE = 'Not part of this prototype yet'
const ALREADY_COMPLETED = 'Already completed'
/* D3: every tenant Admin gets the action; roles below Admin see it greyed. */
const NOT_ADMIN = 'Only admins can mark enrolments as completed'
const rowMenuFor = (row: Learner, canComplete: boolean): RowMenuItem[] =>
  ROW_MENU.map((item) => {
    if (item.key === 'resetProgress') return item
    if (item.key === 'complete') {
      if (!canComplete) return { ...item, disabled: true, title: NOT_ADMIN }
      return row.status === 'completed' ? { ...item, disabled: true, title: ALREADY_COMPLETED } : item
    }
    return { ...item, inert: true, title: NOT_IN_PROTOTYPE }
  })

/* The bulk bar's menu (DES-333 M1): the row actions that can act on a whole
   selection, derived from ROW_MENU so the glyphs and wording can never drift
   between the row and the bar. Label-only, as the bar's listbox in the design. */
const BULK_ACTION_KEYS = new Set(['extend', 'editStart', 'editRepeat', 'complete', 'resetProgress', 'restart', 'unenrol'])
const BULK_MENU_ITEMS: RowMenuItem[] = ROW_MENU.filter((item) => BULK_ACTION_KEYS.has(item.key)).map(
  ({ description: _description, ...item }) => item,
)
const bulkMenuFor = (canComplete: boolean): RowMenuItem[] =>
  BULK_MENU_ITEMS.map((item) => {
    if (item.key === 'complete') return canComplete ? item : { ...item, disabled: true, title: NOT_ADMIN }
    return { ...item, inert: true, title: NOT_IN_PROTOTYPE }
  })

/* Table dates read "Sep 25, 2025" (see the mock rows). */
const tableDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })

/* The team member a course was opened from (their profile's Course Progress tab).
   Their profile keeps its own sample courses, so they are added when the My Team
   enrolments don't already list them: the person you came from is always enrolled. */
interface FromPerson {
  id: string
  name: string
  email: string
  enrolment: { startDate: string; dueDate: string; progress: number; score: number | null; status: string; completionDate: string | null }
}

/* Opened from My Team: the manager's direct reports on this course, built from the
   same enrolments the My Team courses panel shows, so the two always agree. */
const teamLearners = (title: string, from?: FromPerson): Learner[] => {
  const today = new Date().toISOString().slice(0, 10)
  const list: Learner[] = teamEnrolmentsFor(title).map(({ memberId, name, course: c }, i) => {
    const status: LearnerStatus =
      c.status === 'completed' ? 'completed'
        : c.status === 'failed' ? 'failed'
          : c.progress === 0 ? 'not-started'
            : 'in-progress'
    return {
      id: i + 1,
      name,
      email: `${name.toLowerCase().replace(/ /g, '.')}@email.com`,
      startDate: tableDate(c.startDate),
      dueDate: tableDate(c.dueDate),
      progress: c.progress,
      score: status === 'completed' ? 92 : status === 'failed' ? 60 : null,
      status,
      attemptNo: status === 'failed' ? 2 : 1,
      completionDate: status === 'completed' ? tableDate(today) : null,
      repeat: 'Never',
      profilePath: `/my-team/people/${memberId}?tab=course-progress`,
    }
  })
  if (from && !list.some((l) => l.name === from.name)) {
    const e = from.enrolment
    const status: LearnerStatus =
      e.status === 'Completed' ? 'completed'
        : e.status === 'Failed' ? 'failed'
          : e.status === 'Not Started' || e.status === 'Scheduled' ? 'not-started'
            : 'in-progress'
    list.unshift({
      id: list.length + 1,
      name: from.name,
      email: from.email,
      startDate: tableDate(e.startDate),
      dueDate: tableDate(e.dueDate),
      progress: e.progress,
      score: e.score,
      status,
      attemptNo: status === 'failed' ? 2 : 1,
      completionDate: e.completionDate ? tableDate(e.completionDate) : null,
      repeat: 'Never',
      profilePath: `/my-team/people/${from.id}?tab=course-progress`,
    })
  }
  return list
}

/* The stat tiles for a team list, in the four My Team buckets: Overdue (past due, not
   completed), At risk (not started or failed), In progress, Completed. */
const teamStatShares = (list: Learner[]): Record<CourseStatusCard['key'], number> => {
  const today = new Date().toISOString().slice(0, 10)
  const counts = { completed: 0, 'in-progress': 0, 'at-risk': 0, overdue: 0 }
  list.forEach((l) => {
    if (l.status === 'completed') counts.completed++
    else if (toIso(l.dueDate) < today) counts.overdue++
    else if (l.status === 'not-started' || l.status === 'failed') counts['at-risk']++
    else counts['in-progress']++
  })
  const pct = (n: number) => (list.length ? Math.round((n / list.length) * 100) : 0)
  return { completed: pct(counts.completed), 'in-progress': pct(counts['in-progress']), 'at-risk': pct(counts['at-risk']), overdue: pct(counts.overdue) }
}

// Info icon (circle-i) used for column/stat hints.
function InfoMark({ size = 16, color = 'var(--text-secondary)' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M7.75 2C4.57469 2 2 4.57469 2 7.75C2 10.9253 4.57469 13.5 7.75 13.5C10.9253 13.5 13.5 10.9253 13.5 7.75C13.5 4.57469 10.9253 2 7.75 2Z" stroke={color} strokeMiterlimit="10" />
      <path d="M6.875 6.875H7.875V10.5" stroke={color} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6.5 10.625H9.25" stroke={color} strokeMiterlimit="10" strokeLinecap="round" />
      <path d="M7.75 4.0625C7.5893 4.0625 7.43221 4.11015 7.2986 4.19943C7.16498 4.28871 7.06084 4.4156 6.99935 4.56407C6.93785 4.71253 6.92176 4.8759 6.95311 5.03351C6.98446 5.19112 7.06185 5.33589 7.17548 5.44952C7.28911 5.56315 7.43388 5.64054 7.59149 5.67189C7.7491 5.70324 7.91247 5.68715 8.06093 5.62565C8.2094 5.56416 8.33629 5.46002 8.42557 5.3264C8.51485 5.19279 8.5625 5.0357 8.5625 4.875C8.5625 4.65951 8.4769 4.45285 8.32452 4.30048C8.17215 4.1481 7.96549 4.0625 7.75 4.0625Z" fill={color} />
    </svg>
  )
}

// Multi-colour bell used in the over-cap warning alert (matches Figma).
function BellIcon() {
  return (
    <svg className="alert__icon" width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M8.2207 2.21493C8.2207 0.993788 9.1824 0 10.3641 0C11.5458 0 12.5075 0.993788 12.5075 2.21493C12.5075 3.43606 11.5458 4.42985 10.3641 4.42985C9.1824 4.42985 8.2207 3.43778 8.2207 2.21493ZM9.46741 2.21493C9.46741 2.72646 9.86909 3.14154 10.3641 3.14154C10.8591 3.14154 11.2608 2.72646 11.2608 2.21493C11.2608 1.70339 10.8591 1.28831 10.3641 1.28831C9.86909 1.28831 9.46741 1.70511 9.46741 2.21493Z" fill="#E2A610" />
      <path d="M12.2075 1.09375C12.2075 1.09375 12.3025 1.48472 11.8642 1.69829C11.4258 1.91014 11.1358 1.75341 11.1358 1.75341C11.2141 1.89119 11.2608 2.04792 11.2608 2.21844C11.2608 2.72997 10.8591 3.14505 10.3641 3.14505C9.86909 3.14505 9.46741 2.72997 9.46741 2.21844C9.46741 2.16677 9.47908 1.97214 9.55908 1.81024C8.81572 2.17538 8.2507 1.86363 8.2507 1.86363C8.23237 1.97903 8.2207 2.09787 8.2207 2.21844C8.2207 3.43957 9.1824 4.43336 10.3641 4.43336C11.5458 4.43336 12.5075 3.43957 12.5075 2.21671C12.5075 1.8068 12.3975 1.42272 12.2075 1.09375Z" fill="#9E740B" />
      <path d="M1.07671 15.8252C2.20508 14.6799 2.90843 14.2941 3.19511 12.6337C3.48178 10.9734 3.25178 7.47532 4.51515 5.18462C5.66852 3.08681 7.78525 2.21875 9.85032 2.21875C9.90032 2.21875 9.95032 2.22219 10.0003 2.22219C10.0503 2.22047 10.1003 2.21875 10.1503 2.21875C12.2154 2.21875 14.3321 3.08681 15.4855 5.18289C16.7472 7.47532 16.5189 10.9734 16.8055 12.632C17.0922 14.2923 17.7956 14.6781 18.9239 15.8235C19.4106 16.3178 19.999 17.1049 20.0006 17.6113C20.0023 18.1176 19.7523 18.3019 19.1573 18.5603C17.4739 19.2923 15.2238 20.0019 10.0003 20.0019C4.77682 20.0019 2.52675 19.2923 0.843368 18.5603C0.248349 18.3019 -0.00165844 18.1194 8.27502e-06 17.6113C0.00167499 17.1066 0.590027 16.3195 1.07671 15.8252Z" fill="#FFCA28" />
      <path d="M18.284 17.6469C18.284 16.8839 14.5755 16.2656 10.0004 16.2656C5.42525 16.2656 1.7168 16.8839 1.7168 17.6469C1.7168 18.4099 5.42525 19.3211 10.0004 19.3211C14.5755 19.3211 18.284 18.4099 18.284 17.6469Z" fill="#4E342E" />
      <path d="M14.9744 6.69599C15.0361 6.93884 15.0878 7.18169 15.1294 7.41937C15.3411 8.63534 15.3028 9.88232 15.3978 11.1138C15.5261 12.7621 15.8095 13.6301 16.4545 14.4052C16.5395 14.5068 16.4528 14.6635 16.3245 14.6429C15.4628 14.5068 14.7711 14.3707 13.9827 13.8334C12.806 13.0325 12.516 11.5254 12.5077 10.1717C12.4944 8.15653 12.531 6.20513 12.376 5.46452C12.161 4.43284 11.961 3.88342 11.6343 3.38222C11.136 2.6175 13.071 3.67846 13.3744 3.91442C14.2194 4.57407 14.7044 5.63503 14.9744 6.69599Z" fill="#E2A610" />
      <path d="M4.48183 9.3691C4.46183 8.06357 4.47183 6.71325 4.97518 5.51451C5.27686 4.79801 5.78854 4.15214 6.44189 3.75083C6.95524 3.43565 7.99861 3.08773 8.37362 3.8025C8.44862 3.94546 8.47862 4.11252 8.48362 4.27615C8.49696 4.84624 8.21028 5.37327 7.93194 5.86586C7.10858 7.3264 6.78024 8.92301 6.34522 10.542C6.16688 11.2103 5.94021 11.8768 5.55186 12.4417C5.28519 12.8293 3.80014 14.2071 4.14015 12.9619C4.46683 11.758 4.50016 10.623 4.48183 9.3691Z" fill="#FFF59D" />
      <path d="M11.5152 17.3755C11.5136 17.0793 11.3586 16.9087 11.0019 16.7813C10.2619 16.5178 9.33518 16.566 8.79516 16.8657C8.22847 17.1792 8.62182 18.917 10.0002 18.917C11.3786 18.917 11.5169 17.6011 11.5152 17.3755Z" fill="#E2A610" />
      <path d="M4.87537 14.7923C3.41199 15.0576 2.35195 15.6311 1.89361 16.0961C1.53026 16.463 1.53026 16.7523 2.17028 16.4509C2.65196 16.2236 4.19535 15.762 5.54705 15.6225C7.86879 15.3814 9.30217 15.3762 9.54051 15.3814C10.0989 15.3934 10.1455 14.949 9.01716 14.7923C7.88879 14.6373 6.33875 14.5288 4.87537 14.7923Z" fill="#FFF59D" />
      <path d="M9.4105 18.5786C9.60384 18.7164 9.86051 18.7835 10.0772 18.6905C10.2939 18.5975 10.4339 18.3133 10.3272 18.098C10.2855 18.0136 10.2139 17.9499 10.1422 17.8914C9.94385 17.7312 9.72384 17.6003 9.4905 17.5038C9.39883 17.4659 9.30216 17.4315 9.20216 17.4384C9.10382 17.4436 9.00049 17.4969 8.96215 17.5917C8.79715 17.9792 9.12716 18.3788 9.4105 18.5786Z" fill="#FFF59D" />
    </svg>
  )
}

function StackedDate({ value }: { value: string | null }) {
  if (!value) return <span className="tbl-novalue">–</span>
  const year = value.match(/\d{4}$/)?.[0] ?? ''
  const label = value.replace(/,?\s*\d{4}$/, ',')
  return (
    <span className="tbl-date">
      <span className="day">{label}</span>
      <span className="year">{year}</span>
    </span>
  )
}

function EnrolmentStatus({ status }: Learner) {
  // "Retaking Quizzes" = content is 100% done but one or more quizzes haven't hit the pass score.
  if (status !== 'quizzes-pending') {
    return <span className={`cd-status cd-status--${status}`}>{STATUS_LABELS[status]}</span>
  }

  const badge = (
    <span className={`cd-status cd-status--${status}`}>
      {STATUS_LABELS[status]}
    </span>
  )

  return (
    <Tooltip
      icon={false}
      position="Top"
      text="Course content is complete, but one or more quizzes haven't reached the pass score yet. The learner can retake quizzes within this attempt."
      className="cd-status-tooltip"
    >
      {badge}
    </Tooltip>
  )
}

/* Lost completion tooltip. Same copy with or without a certificate: some of these learners never had one, and the
   course did not always change (marked as completed by hand, or a sign-off still to do). */
const LOST_COMPLETION_REASON = (on: string) => `The Pass Score changed on ${on}, and their completion was removed.`

/* DES-382 (DEV-5685): a grey note under the progress bar for a learner whose completion
   a Pass Score change removed. One label for every reason (D3); the info icon's tooltip
   says why, per reason (Figma 13000:333619). A course with no certificate leaves it out. */
const REMOVED_REASON: Record<CompletionRemoved['reason'], (changedOn: string) => string> = {
  reset: (on) => `The Pass Score went up on ${on}. Their progress reset to 0%, and they lost their certificate.`,
  failed: (on) => `The Pass Score went up on ${on}. They lost their certificate.`,
  lostCompletion: LOST_COMPLETION_REASON,
}

const REMOVED_REASON_NO_CERTIFICATE: typeof REMOVED_REASON = {
  reset: (on) => `The Pass Score went up on ${on}. Their progress reset to 0%.`,
  failed: (on) => `The Pass Score went up on ${on}. Their score is now too low to pass.`,
  lostCompletion: LOST_COMPLETION_REASON,
}

function CompletionRemovedNote({ reason, changedOn, certificate }: CompletionRemoved & { certificate: boolean }) {
  return (
    <span className="cd-removed-note">
      Completion removed
      <Tooltip
        position="Top"
        iconSize={16}
        iconColor="var(--text-tertiary)"
        text={(certificate ? REMOVED_REASON : REMOVED_REASON_NO_CERTIFICATE)[reason](changedOn)}
        className="cd-removed-tooltip"
      />
    </span>
  )
}

function CourseDetails() {
  const navigate = useNavigate()
  const location = useLocation()
  /* In the URL, not only in state: opening an assessment's answers unmounts this page,
     and without a tab to come back to the browser's Back would land on Enrolments —
     worse than the drawer the answers page replaces. Same device Account.tsx uses. */
  const [searchParams, setSearchParams] = useSearchParams()
  // Course name passed from the list (Your Courses / Active Enrolments) in state, or as
  // ?title= when opened in a new tab from a course row; falls back to the default.
  /* Opened from a person's courses on My Team: the same page in the web app shell,
     with My Team lit and in the breadcrumb (same device as a My Team profile). */
  const fromMyTeam = location.pathname.startsWith('/my-team')
  const courseTitle =
    (location.state as { courseTitle?: string } | null)?.courseTitle ?? searchParams.get('title') ?? COURSE_TITLE
  const fromPerson = (location.state as { fromPerson?: FromPerson } | null)?.fromPerson
  const myTeamLearners = useMemo(
    () => (fromMyTeam ? teamLearners(courseTitle, fromPerson) : null),
    [fromMyTeam, courseTitle, fromPerson],
  )
  /* Course events: the Events tab shows only when the course has events. */
  const hasEvents = courseEvents(useEventsState(), courseTitle).length > 0
  const tabs = tabsFor(courseTitle === SIGN_OFF_DEMO_COURSE.title).flatMap((t) =>
    t.key === 'settings' && hasEvents && !myTeamLearners ? [{ key: 'events' as const, label: 'Events' }, t] : [t],
  ).flatMap((t) =>
    !myTeamLearners ? [t]
      : t.key === 'settings' ? [] // course settings are an admin's
        : t.key === 'enrolments' ? [{ ...t, count: myTeamLearners.length }]
          : [t],
  )
  /* Nothing restores scroll on a route change: a course opened from halfway down
     My Team would otherwise open halfway down itself. */
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [courseTitle])

  const tabParam = searchParams.get('tab') as Tab | null
  const [activeTab, setActiveTab] = useState<Tab>(
    tabParam && tabs.some((t) => t.key === tabParam) ? tabParam : 'enrolments',
  )

  /* Back and Forward move the param; the tab follows it. */
  useEffect(() => {
    if (tabParam && tabs.some((t) => t.key === tabParam)) setActiveTab(tabParam)
  }, [tabParam])

  const selectTab = (key: Tab) => {
    setActiveTab(key)
    /* Replace, so flicking through tabs does not fill the history with them. */
    /* Keep the course (router state or ?title=) across tab switches: the Sign-off
       tab only exists for the course that needs it (DES-335). */
    const title = searchParams.get('title')
    setSearchParams(
      { ...(title ? { title } : {}), ...(key === 'enrolments' ? {} : { tab: key }) },
      { replace: true, state: location.state },
    )
  }
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [learnerList, setLearnerList] = useState<Learner[]>(() => myTeamLearners ?? learners)
  const [resetTarget, setResetTarget] = useState<Learner | null>(null)
  const [completeTarget, setCompleteTarget] = useState<Learner | 'bulk' | null>(null)
  const [enrolOpen, setEnrolOpen] = useState(false)
  const user = useCurrentUser()
  const canComplete = user.role === 'admin'
  const courseRules = useCourseRules()
  const cpdHours = courseRules[courseTitle]?.cpdHours ?? null
  const hasCertificate = courseRules[courseTitle]?.certificate ?? false
  // DES-382: the saved Pass Score; null when Pass Score is off.
  const passScore = passScoreOf(courseRules[courseTitle])
  // Opened from My Team the list is the manager's team, not every enrolment.
  const total = myTeamLearners ? learnerList.length : TOTAL
  const statShares = myTeamLearners ? teamStatShares(learnerList) : CD_STAT_SHARES
  const { toasts, show: showToast } = useToast()
  const [deleteOpen, setDeleteOpen] = useState(false)
  /* Back from Edit Course with Update: confirm it, once. */
  const updatedToast = useRef(false)
  useEffect(() => {
    if (updatedToast.current || !(location.state as { toast?: string } | null)?.toast) return
    updatedToast.current = true
    showToast('success', (location.state as { toast: string }).toast)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [certOpen, setCertOpen] = useState(false)
  const [certScope, setCertScope] = useState<CertScope>('active')
  const [certBusy, setCertBusy] = useState(false)
  // Enrolment report: the Download button loads while the CSV is prepared, then a toast confirms it.
  const reportDownload = useDownload((message) => showToast('success', message))
  const dlBusy = !!reportDownload.busy || (certBusy && !certOpen)
  /* Counted from the live list, so "Mark as completed" adds a certificate. */
  const certsActive = learnerList.filter((l) => l.status === 'completed').length
  const certsAll = certsActive + DEACTIVATED_CERTS
  const certTotal = certScope === 'all' ? certsAll : certsActive
  const closeCert = () => {
    setCertOpen(false)
    setCertScope('active')
  }
  /* The modal stays open, closing blocked, until the file is ready; the toast
     confirms a finished download, never one still running. */
  const downloadCerts = async (total: number) => {
    setCertBusy(true)
    try {
      await fetchCertificates()
      showToast('success', `${certCount(total)} downloaded`)
      closeCert()
    } catch {
      showToast('error', "Couldn't download certificates. Try again.")
    } finally {
      setCertBusy(false)
    }
  }

  /* Enrolment filters: the user profile's Course progress set, minus Course (this page
     is one course). Rows are mapped to its FilterRow shape: status as the label the
     table shows, dates as ISO so they compare with the date pickers. */
  const [filterActive, setFilterActive] = useState<FilterId[]>([])
  const [filterValues, setFilterValues] = useState<Record<string, FilterValue>>({})
  const [filtersExpanded, setFiltersExpanded] = useState(false)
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
  const filterRows = useMemo(() => new Map(learnerList.map((l) => [l.id, toFilterRow(l)])), [learnerList])

  /* ─── Sticky first column: track horizontal scroll ─── */
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return learnerList.filter(
      (l) =>
        (!q || l.name.toLowerCase().includes(q) || l.email.toLowerCase().includes(q)) &&
        matchesCourse(filterRows.get(l.id)!, filterActive, filterValues),
    )
  }, [search, learnerList, filterRows, filterActive, filterValues])

  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id))
  const someSelected = !allSelected && rows.some((r) => selected.has(r.id))

  function toggleRow(id: number) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(rows.map((r) => r.id)))
  }

  /* Already-completed rows stay selectable (D2); the run skips them. */
  const eligibleForCompletion = learnerList.filter((l) => selected.has(l.id) && l.status !== 'completed')

  /* One date and one score land on every eligible enrolment (AC 5, AC 6). */
  function applyCompletion({ date, score, scoreSource }: Completion) {
    const isBulk = completeTarget === 'bulk'
    const ids = isBulk
      ? new Set(eligibleForCompletion.map((l) => l.id))
      : new Set(completeTarget ? [completeTarget.id] : [])
    const skipped = isBulk ? selected.size - ids.size : 0
    const completion: ManualCompletion = {
      by: user.name,
      role: ROLE_LABELS[user.role],
      at: new Date().toISOString(),
      source: 'manual',
    }
    setLearnerList((prev) =>
      prev.map((l) =>
        ids.has(l.id)
          ? { ...l, status: 'completed' as LearnerStatus, progress: 100, score, completionDate: tableDate(date), completion, completionRemoved: undefined }
          : l,
      ),
    )
    // One audit operation per run, listing every learner it touched (AC 8).
    recordCompletionOperation({
      actor: completion.by,
      role: completion.role,
      courseId: SETTINGS_TAB_COURSE_ID,
      learners: learnerList.filter((l) => ids.has(l.id)).map((l) => ({ name: l.name, email: l.email })),
      date,
      score,
    })
    const applied = ids.size
    track('enrolment_completion_applied', {
      scope: isBulk ? 'bulk' : 'single',
      applied,
      skipped,
      score_source: score == null ? 'none' : scoreSource,
    })
    showToast(
      'success',
      skipped === 0
        ? isBulk
          ? `${applied} ${applied === 1 ? 'enrolment' : 'enrolments'} marked as completed`
          : 'Enrolment marked as completed'
        : `${applied} ${applied === 1 ? 'enrolment' : 'enrolments'} marked as completed · ${skipped} skipped`,
    )
    setCompleteTarget(null)
    if (isBulk) setSelected(new Set())
  }

  function confirmReset(id: number) {
    setLearnerList((prev) =>
      prev.map((l) =>
        l.id === id
          ? {
              ...l,
              attemptNo: l.attemptNo + 1,
              status: 'in-progress',
              progress: 0,
              score: null,
              completionDate: null,
              completionRemoved: undefined,
            }
          : l,
      ),
    )
    const name = learnerList.find((l) => l.id === id)?.name ?? 'Learner'
    showToast('success', `Progress reset for ${name}`)
    setResetTarget(null)
  }

  /* Download Report: the enrolments as a CSV (the whole course, not the search). */
  const downloadReport = () => downloadEnrolmentReport(courseTitle)

  /* DS Table (table.md): the shared component owns the row-card structure, the
     horizontal scroll, the select-all checkbox column and the pinned Name
     column. Widths carry over from the old hand-rolled grid. */
  const allColumns: Column<Learner>[] = [
    {
      key: 'name',
      header: 'Name',
      width: '1 1 260px',
      render: (row) => (
        <span
          className="tbl-stack cd-learner-link"
          role="link"
          tabIndex={0}
          onClick={() => navigate(row.profilePath ?? `/people/${row.id}?tab=course-progress`)}
          onKeyDown={(e) => { if (e.key === 'Enter') navigate(row.profilePath ?? `/people/${row.id}?tab=course-progress`) }}
        >
          <span className="primary">{row.name}</span>
          <span className="supporting">{row.email}</span>
        </span>
      ),
    },
    { key: 'startDate', header: 'Start date', width: '0 0 118px', render: (row) => <StackedDate value={row.startDate} /> },
    { key: 'dueDate', header: 'Due date', width: '0 0 112px', render: (row) => <StackedDate value={row.dueDate} /> },
    {
      key: 'progress',
      header: 'Progress',
      width: '0 0 170px',
      cellClassName: 'cd-cell--progress',
      render: (row) => (
        <div className="cd-progress-stack">
          <ProgressBar value={row.progress} width={72} showValue label={`${row.name} progress`} />
          {row.completionRemoved && <CompletionRemovedNote {...row.completionRemoved} certificate={hasCertificate} />}
        </div>
      ),
    },
    {
      key: 'score',
      header: (
        <span className="cd-head-inline">
          Score
          <InfoMark />
        </span>
      ),
      width: '0 0 88px',
      render: (row) => `${row.score ?? 0}%`,
    },
    {
      key: 'status',
      header: 'Status',
      width: '0 0 168px',
      cellClassName: 'cd-cell--status',
      render: (row) => <EnrolmentStatus {...row} />,
    },
    {
      key: 'attempt',
      header: 'Attempt nº',
      width: '0 0 120px',
      align: 'center',
      render: (row) => row.attemptNo,
    },
    { key: 'completionDate', header: 'Completion date', width: '0 0 166px', render: (row) => <StackedDate value={row.completionDate} /> },
    { key: 'repeat', header: 'Repeat', width: '0 0 94px', cellClassName: 'cd-cell--wrap', render: (row) => row.repeat },
    {
      key: 'actions',
      header: '',
      width: '0 0 48px',
      align: 'center',
      // The row menu is a popover anchored in this cell.
      cellClassName: 'is-overflow',
      render: (row) => (
        <RowActionsMenu
          items={rowMenuFor(row, canComplete)}
          onSelect={(key) => {
            if (key === 'resetProgress') setResetTarget(row)
            if (key === 'complete') setCompleteTarget(row)
          }}
          ariaLabel={`Actions for ${row.name}`}
        />
      ),
    },
  ]


  // The row menu edits enrolments (dates, completion, unenrol): admin only.
  const columns = fromMyTeam ? allColumns.filter((c) => c.key !== 'actions') : allColumns

  const main = (
      <main className={`cd-main${fromMyTeam ? ' cd-main--learner' : ''}`}>
        <Breadcrumb
          items={[
            fromMyTeam
              ? { label: 'My Team', onClick: () => navigate('/my-team') }
              : { label: 'Your Courses', onClick: () => navigate('/your-courses') },
            { label: courseTitle },
          ]}
        />

        {/* Page header */}
        <header className="cd-header">
          <div className="cd-header-top">
            <div className="cd-metadata">
              <span className="cd-meta-item">
                <CourseIcon size={16} color="var(--text-secondary)" />
                Course
              </span>
              <span className="cd-meta-item">
                <PlayCircle size={16} color="var(--text-secondary)" variant="Linear" />
                17 lessons
              </span>
              <span className="cd-meta-item">
                <Clock size={16} color="var(--text-secondary)" variant="Linear" />
                20 min
              </span>
            </div>
            <div className="cd-header-ctas">
              <button className="cd-icon-btn ui-disabled" aria-label="Copy course link (coming soon)" disabled>
                <Link21 size={20} color="var(--text-secondary)" variant="Linear" className="cd-link-icon" />
              </button>
              {/* Edit, Duplicate, Delete and Enrol People are an admin's, not a manager's. */}
              {!fromMyTeam && (<>
              <RowActionsMenu
                items={COURSE_MENU_ITEMS}
                ariaLabel="More options"
                triggerClassName="cd-icon-btn"
                triggerContent={<MoreIcon size={24} color="var(--text-primary)" />}
                onSelect={(key) => {
                  if (key === 'edit')
                    navigate('/create-course', {
                      state: editCourseState(courseTitle, `/your-courses/course${location.search}`),
                    })
                  if (key === 'duplicate') {
                    duplicateCourse(courseTitle, 17)
                    showToast('success', 'Course duplicated')
                  }
                  if (key === 'delete') setDeleteOpen(true)
                }}
              />
              {/* Opens the learner course page in preview mode (Figma 17287:66237). */}
              <Button
                hierarchy="secondary"
                icon={<Eye size={20} color="currentColor" variant="Linear" />}
                onClick={() => {
                  // Each preview starts in English (DES-383).
                  closePreview()
                  navigate('/courses/admin-preview', { state: { adminPreview: { title: courseTitle } } })
                }}
              >
                Preview
              </Button>
              <Button onClick={() => setEnrolOpen(true)}>Enrol People</Button>
              </>)}
            </div>
          </div>

          <div className="cd-headline-block">
            <h2 className="cd-title">{courseTitle}</h2>
            <div className="cd-helper">
              <span className="cd-helper-item">
                <img className="cd-helper-icon" src={jewelsIllustration} alt="" />
                Earn 100 jewels
              </span>
              {hasCertificate && (
                <span className="cd-helper-item">
                  <img className="cd-helper-icon" src={getProgressIllustration('certificates')} alt="" />
                  Certificate of completion
                </span>
              )}
              {/* DES-364: shown while Award CPD is on. */}
              {cpdHours != null && (
                <span className="cd-helper-item">
                  <img className="cd-helper-icon" src={getProgressIllustration('cpd')} alt="" />
                  {cpdHoursLabel(cpdHours)}
                </span>
              )}
              {passScore != null && (
                <span className="cd-helper-item">
                  <InfoMark size={20} />
                  Pass score: {passScore}%
                </span>
              )}
            </div>
          </div>

          <div className="cd-divider" />

          <Tabs
            items={tabs.map((tab) => ({ key: tab.key, label: tab.label, counter: tab.count }))}
            activeKey={activeTab}
            onChange={(key) => selectTab(key as Tab)}
            ariaLabel="Course sections"
          />
        </header>

        {activeTab === 'enrolments' ? (
          <section className="cd-enrolments">
            {/* Stats */}
            <div className="cd-stats">
              {COURSE_STATUS_CARDS.map((c) => (
                <StatTile
                  key={c.key}
                  icon={c.icon}
                  label={c.label}
                  tooltip={c.tooltip}
                  value={`${statShares[c.key]}%`}
                />
              ))}
            </div>

            {/* Filters (DS Filter bar, via the user profile's enrolment filters) */}
            <CourseFilters
              courses={[...filterRows.values()]}
              filterIds={CD_FILTER_IDS}
              active={filterActive}
              values={filterValues}
              expanded={filtersExpanded}
              onAdd={addFilter}
              onRemove={removeFilter}
              onSetValue={(id, value) => setFilterValues((prev) => ({ ...prev, [id]: value }))}
              onClear={() => {
                setFilterActive([])
                setFilterValues({})
              }}
              onToggleExpanded={() => setFiltersExpanded((e) => !e)}
            />

            {/* Actions */}
            <div className="cd-actions">
              <div className="cd-select-info">
                <span className="cd-select-count">{selected.size}/{total} selected</span>
                <span className="cd-select-divider" />
                <button
                  className="cd-link-btn"
                  disabled={selected.size === 0}
                  onClick={() => setSelected(new Set())}
                >
                  Clear All ({selected.size})
                </button>
                <span className="cd-select-divider" />
                <button className="cd-link-btn cd-link-btn--primary" onClick={() => setSelected(new Set(rows.map((r) => r.id)))}>
                  Select All ({total})
                </button>
              </div>
              <Search
                size="M"
                value={search}
                onChange={setSearch}
                placeholder="Search for learners"
                ariaLabel="Search for learners"
                className="cd-search"
              />
              {/* One Download menu replaces the two buttons: the enrolment report first, as
                 the download people reach for most; certificates greyed until someone has one. */}
              <RowActionsMenu
                ariaLabel="Download"
                triggerDisabled={dlBusy}
                caret={false}
                align="end"
                /* While a file is prepared (report, or certificates without the modal) the trigger
                   keeps its label and swaps the leading icon for the spinner. */
                triggerClassName={`ds-btn ds-btn--md ds-btn--outlined ds-btn--has-icon ds-btn--has-trailing cd-download-btn${dlBusy ? ' ds-btn--loading-labelled' : ''}`}
                triggerContent={
                  <>
                    <span className="ds-btn__icon">
                      {dlBusy ? (
                        <span className="ds-btn__spinner ds-btn__spinner--inline" aria-hidden="true" />
                      ) : (
                        <ImportCurve size={20} color="currentColor" variant="Linear" />
                      )}
                    </span>
                    <span className="ds-btn__label">Download</span>
                    <span className="ds-btn__icon">
                      <ArrowDown2 size={20} color="currentColor" variant="Linear" />
                    </span>
                  </>
                }
                items={[
                  { key: 'report', label: 'Enrolment report', icon: <CsvIcon size={20} color="var(--text-primary)" /> },
                  {
                    key: 'certificates',
                    label: 'Certificates',
                    icon: <PdfIcon size={20} color="var(--text-primary)" />,
                    disabled: certsAll === 0,
                    title: certsAll === 0 ? 'Nobody has a certificate yet' : undefined,
                  },
                ]}
                onSelect={(key) => {
                  if (key === 'report') reportDownload.start('report', 'Report downloaded', downloadReport)
                  else if (DEACTIVATED_CERTS > 0) setCertOpen(true)
                  else downloadCerts(certsActive)
                }}
              />
            </div>

            {/* Table */}
            <Table
              columns={columns}
              rows={rows}
              getRowKey={(row) => String(row.id)}
              selectable
              isSelected={(row) => selected.has(row.id)}
              onToggleRow={(row) => toggleRow(row.id)}
              onToggleAll={toggleAll}
              allSelected={allSelected}
              selectAllIndeterminate={someSelected}
              pagination={{ from: rows.length ? 1 : 0, to: rows.length, total }}
            />

            {rows.length === 0 && <div className="cd-empty">No people match your search.</div>}

          </section>
        ) : activeTab === 'assessments' ? (
          <AssessmentsTab showToast={showToast} />
        ) : activeTab === 'signoff' ? (
          <SignOffTab />
        ) : activeTab === 'events' ? (
          <CourseEventsTab courseTitle={courseTitle} onToast={(m) => showToast('success', m)} />
        ) : activeTab === 'settings' ? (
          <CourseSettings courseTitle={courseTitle} enrolmentCount={learnerList.length} onDownloadReport={(changes) => downloadEnrolmentReport(courseTitle, changes)} />
        ) : (
          <section className="cd-placeholder">This tab isn’t part of this prototype yet.</section>
        )}


        <ConfirmModal open={!!resetTarget} onClose={() => setResetTarget(null)} className="cd-reset-modal">
          {(() => {
            if (!resetTarget) return null
            const nextAttempt = resetTarget.attemptNo + 1
            const exceedsCap = AUTO_RESET_ON_FAILURE && nextAttempt > MAX_COURSE_ATTEMPTS
            return (
            <>
              <div className="confirm-modal-header confirm-modal-header--center">
                <div className="confirm-modal-icon">
                  <RotateRight size={72} color="var(--primary-600)" variant="Linear" />
                </div>
                <h2 className="confirm-modal-title">Reset {resetTarget.name}&apos;s progress</h2>
                <p className="confirm-modal-body">
                  Their progress goes back to 0 and they start a new course attempt. Their current attempt
                  is saved to their history. Their start date, due date, and recurrence stay the same.
                </p>
              </div>
              {exceedsCap && (
                <Alert
                  type="Warning"
                  customIcon={<BellIcon />}
                  className="cd-reset-cap-alert"
                  message={`${resetTarget.name.split(' ')[0]} has used all ${MAX_COURSE_ATTEMPTS} re-attempts allowed by auto-reset. This grants one more beyond that limit.`}
                />
              )}
              <div className="confirm-modal-actions">
                <Button hierarchy="tertiary" onClick={() => setResetTarget(null)}>
                  Cancel
                </Button>
                <Button onClick={() => confirmReset(resetTarget.id)}>
                  Reset Progress
                </Button>
              </div>
            </>
            )
          })()}
        </ConfirmModal>

        {/* Always mounted — the bar shows/hides itself off `count` so it can animate out. */}
        <BulkActionBar count={selected.size} label={selected.size === 1 ? 'enrolment selected' : 'enrolments selected'} onClear={() => setSelected(new Set())}>
          {!fromMyTeam && (
          <RowActionsMenu
            items={bulkMenuFor(canComplete)}
            onSelect={(key) => {
              if (key === 'complete') setCompleteTarget('bulk')
            }}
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
          )}
          {/* The filled button is the bar's primary action, so it ends the row. */}
          <Button
            onClick={() => {
              showToast('success', `Reminder sent to ${selected.size} ${selected.size === 1 ? 'learner' : 'learners'}`)
              setSelected(new Set())
            }}
          >
            Send Reminder
          </Button>
        </BulkActionBar>

        {completeTarget && (
          <SetCompletedModal
            learnerName={completeTarget === 'bulk' ? undefined : completeTarget.name}
            selectedCount={completeTarget === 'bulk' ? selected.size : 1}
            eligibleCount={completeTarget === 'bulk' ? eligibleForCompletion.length : 1}
            passScore={COURSE_PASS_SCORE}
            onClose={() => setCompleteTarget(null)}
            onApply={applyCompletion}
          />
        )}

        {/* Mounted only while open, so every Enrol People starts fresh. */}
        {enrolOpen && (
          <EnrolCourseModal
            open
            courseTitle={courseTitle}
            onClose={() => setEnrolOpen(false)}
            // The success screen confirms the enrolment; View Enrolments lands on the list.
            onEnrol={() => {
              setEnrolOpen(false)
              selectTab('enrolments')
            }}
          />
        )}

        {/* Download Certificates: a modal (close X, backdrop, Escape), one commit button.
           "Active people only" is selected by default; the admin opts in to
           deactivated people's certificates. */}
        <ConfirmModal open={certOpen} onClose={() => !certBusy && closeCert()} ariaLabel="Download certificates" closable>
          <div className="confirm-modal-header">
            <h2 className="confirm-modal-title">Download certificates</h2>
            <p className="confirm-modal-body cd-cert-body">
              {certsAll} {certsAll === 1 ? 'person' : 'people'} completed this course, {DEACTIVATED_CERTS} of
              them now deactivated. This covers everyone, not your table selection or filters. You'll get
              one PDF per person in a ZIP file.
            </p>
          </div>
          <div className="confirm-modal-radio-cards cd-cert-cards">
            {([
              ['active', 'Active people only', certCount(certsActive)],
              ['all', 'Include deactivated people', `${certCount(certsAll)}, including people who no longer have access`],
            ] as const).map(([value, title, desc]) => (
              <label key={value} className={`confirm-modal-radio-card cd-cert-card${certScope === value ? ' cd-cert-card--selected' : ''}`}>
                <Radio name="cd-cert-scope" checked={certScope === value} disabled={certBusy} onChange={() => setCertScope(value)} />
                <div className="confirm-modal-radio-card-text cd-cert-card-text">
                  <span className="confirm-modal-radio-card-title cd-cert-card-title">{title}</span>
                  <span className="confirm-modal-radio-card-desc cd-cert-card-desc">{desc}</span>
                </div>
              </label>
            ))}
          </div>
          <div className="confirm-modal-actions">
            <Button loading={certBusy} disabled={certTotal === 0} onClick={() => downloadCerts(certTotal)}>
              {`Download ${certTotal} ${certTotal === 1 ? 'Certificate' : 'Certificates'}`}
            </Button>
          </div>
        </ConfirmModal>

        <DeleteCourseDialog
          title={deleteOpen ? courseTitle : null}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={() => navigate('/your-courses/list', { state: { toast: 'Course deleted' } })}
        />
        <ToastContainer toasts={toasts} />
      </main>
  )

  if (fromMyTeam) {
    return (
      <div className="mt-app">
        <WebAppTopNav />
        <div className="mt-main">
          <aside className="mt-side">
            <nav className="mt-side__menu">
              {learnerSideItems.map(({ label, icon: Icon, path }) => {
                const isActive = path === '/my-team'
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
          {main}
        </div>
        <LearnerMobileNav />
      </div>
    )
  }

  return (
    <div className="cd-layout">
      <LeftSidebar />
      {main}
    </div>
  )
}

/** Learners enrolled on the course (mock). Course Settings uses it in the course builder too. */
export const ENROLMENT_COUNT = learners.length

/* What a Pass Score change does to one learner, as the report says it (DES-382). */
const REPORT_CHANGE: Record<ImpactGroup, string> = {
  reset: 'Will fail, progress resets to 0%',
  failed: 'Will fail',
  lostCompletion: 'Will lose completion and certificate',
  passed: 'Will pass and get certificate',
}
// Only "lose completion" adds the detail (100% to 81%); the other labels already say it.
const reportChange = (r: ImpactRow) =>
  !r.group ? r.change : r.group === 'lostCompletion' ? `${REPORT_CHANGE[r.group]} (${r.change})` : REPORT_CHANGE[r.group]

/* The enrolment report as a CSV. Course Details (Download Report, Settings) and the
   Edit Course builder's Settings tab download the same file. From the Pass Score popup
   it gets `changes`: the report then starts with three columns that mark each learner
   whose result changes, and lists those learners first (Bruno, 2026-12-22). */
export function downloadEnrolmentReport(courseTitle: string, changes?: ImpactRow[]) {
  const cell = (v: string | number | null | undefined) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const base = ['Name', 'Email', 'Start date', 'Due date', 'Progress', 'Score', 'Status', 'Attempt', 'Completion date', 'Repeat']
  const rowOf = (l: Learner) =>
    [l.name, l.email, l.startDate, l.dueDate, `${l.progress}%`, `${l.score ?? 0}%`, STATUS_LABELS[l.status], l.attemptNo, l.completionDate, l.repeat]
  let header: string[] = base
  let rows: (string | number | null)[][] = learners.map(rowOf)
  if (changes?.length) {
    const byName = new Map(changes.map((c) => [c.name, c]))
    const usDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    // Demo learners the check names but the mock table does not hold (the course has 128).
    const extra = changes
      .filter((c) => !learners.some((l) => l.name === c.name))
      .map((c) => [
        c.name, `${c.name.toLowerCase().replace(/\s+/g, '.')}@email.com`, '', '', '100%', '',
        c.group === 'passed' ? STATUS_LABELS.failed : STATUS_LABELS.completed, 1, c.group === 'passed' ? '' : usDate(c.completedOn), 'Never',
      ])
    const mark = (r: (string | number | null)[]) => {
      const c = byName.get(String(r[0]))
      return [c ? 'Yes' : 'No', c ? reportChange(c) : '', c?.group ? 'Yes' : 'No', ...r]
    }
    const all = [...rows, ...extra].map(mark)
    header = ['Pass Score change', 'What changes', 'Notified', ...base]
    rows = [...all.filter((r) => r[0] === 'Yes'), ...all.filter((r) => r[0] === 'No')]
  }
  const lines = rows.map((r) => r.map(cell).join(','))
  const url = URL.createObjectURL(new Blob([[header.map(cell).join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${courseTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-enrolments.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default CourseDetails
