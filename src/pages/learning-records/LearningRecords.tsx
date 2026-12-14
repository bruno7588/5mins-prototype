import { useCallback, useRef, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import Tabs from '@/components/Tabs/Tabs'
import EmptyState from '@/components/EmptyState/EmptyState'
import noResults from '@/assets/empty-state-illustrations/no-results.svg'
import ExternalTraining from '@/pages/account/components/ExternalTraining/ExternalTraining'
import { isFullAdmin } from '@/data/externalTraining'
import Button from '@/components/Button/Button'
import Table, { type Column } from '@/components/Table/Table'
import { Add, ArrowDown2, Calendar, ImportCurve, Note1 } from 'iconsax-react'
import RowActionsMenu from '@/components/RowActionsMenu/RowActionsMenu'
import { earnedCpdHours, useCourseRules, validUntil } from '@/data/courseValidity'
import { formatCpdHours, useTenantUsesCpd } from '@/data/cpd'
import LeftSidebar from '../../components/LeftSidebar/LeftSidebar'
import CsvIcon from '../../components/icons/CsvIcon'
import Dropdown from '../../components/Dropdown/Dropdown'
import Toggle from '../../components/Toggle/Toggle'
import Search from '@/components/Search/Search'
import Badge from '../../components/Badge/Badge'
import InputInteger from '../../components/InputInteger/InputInteger'
import InputField from '../../components/InputField/InputField'
import FilterBar, { FilterBarAddButton, type FilterBarFilter } from '@/components/FilterBar/FilterBar'
import Tooltip from '../../components/Tooltip/Tooltip'
import ToastContainer, { useToast } from '../../components/Toast/Toast'
import FilterListbox, { FILTER_BY_ID, filterControl, filterOptions, OPERATOR_OPTIONS } from './components/FilterListbox/FilterListbox'
import FilterMultiSelect from './components/FilterControls/FilterMultiSelect'
import ReportsListDrawer from './components/ReportsListDrawer/ReportsListDrawer'
import SaveReportDrawer from './components/SaveReportDrawer/SaveReportDrawer'

/** Reports listed in the Reports menu; past this it gets search and View All. */
const MENU_REPORTS = 5
import {
  readReports,
  saveReport,
  removeReport,
  type FilterEntry,
  type SavedReport,
} from '../../utils/lrSavedFilters'
import ExternalTrainingRecords from './components/ExternalTraining/ExternalTrainingRecords'
import { useDownload } from '@/hooks/useDownload'
import './LearningRecords.css'

type TabKey = '5mins' | 'external'
type EnrolmentHistory = 'Current' | 'Archived'
type Status = 'Completed' | 'Not Started' | 'In Progress' | 'Overdue'

// Mirrors the People → Deactivate flow: a user is deactivated as either
// 'long-leave' (temporary, expected to return) or 'terminated' (permanent).
type DeactivationType = 'terminated' | 'long-leave'

// Value shapes for the richer filter controls (see filterControl()).
type ControlValue =
  | { multi: string[] }
  | { min: number; max: number }
  | { op: string; a: number; b: number }
  | { from: string; to: string }

interface CourseRecord {
  id: string
  name: string
  email: string
  team: string
  region: string
  course: string
  category: string
  enrolment: EnrolmentHistory
  startDate: string
  dueDate: string
  completionDate: string | null
  daysLate: number | null
  duration: string
  progress: number
  status: Status
  // False when the learner completed below the course pass score: no certificate (DEV-5171).
  passed?: boolean
  // Present only on records belonging to a deactivated user; hidden by default.
  deactivation?: { type: DeactivationType; on: string }
}

const courseData: CourseRecord[] = [
  { id: '1', name: 'Michael Thompson', email: 'michael.t@company.com', team: 'People & Performance', region: 'Southeast Asia', course: 'HBR Guide to Communication Success', category: 'Performance', enrolment: 'Current', startDate: '2026-04-20', dueDate: '2026-05-17', completionDate: '2026-06-18', daysLate: 32, duration: '20 mins', progress: 100, status: 'Completed' },
  { id: '2', name: 'Jessica Hart', email: 'jessica.h@company.com', team: 'People & Performance', region: 'Southeast Asia', course: 'HBR Guide to Communication Success', category: 'Performance', enrolment: 'Current', startDate: '2026-04-20', dueDate: '2026-05-17', completionDate: '2026-06-12', daysLate: 26, duration: '20 mins', progress: 100, status: 'Completed' },
  { id: '3', name: 'David Johnson', email: 'david.j@company.com', team: 'People & Performance', region: 'Southeast Asia', course: 'HBR Guide to Communication Success', category: 'Performance', enrolment: 'Current', startDate: '2026-04-20', dueDate: '2026-05-17', completionDate: '2026-05-29', daysLate: 12, duration: '20 mins', progress: 100, status: 'Completed', passed: false },
  { id: '4', name: 'Noah Williams', email: 'noah.w@company.com', team: 'Operations', region: 'Europe', course: 'Food Safety Essentials', category: 'Safety', enrolment: 'Current', startDate: '2026-04-20', dueDate: '2026-05-17', completionDate: null, daysLate: null, duration: '20 mins', progress: 0, status: 'Not Started' },
  { id: '5', name: 'Mei Tanaka', email: 'mei.t@company.com', team: 'Operations', region: 'Asia Pacific', course: 'Harassment Prevention', category: 'Compliance', enrolment: 'Current', startDate: '2026-04-20', dueDate: '2026-05-17', completionDate: null, daysLate: null, duration: '20 mins', progress: 0, status: 'Not Started' },
  { id: '6', name: 'Ethan Brooks', email: 'ethan.b@company.com', team: 'Food & Beverage', region: 'Europe', course: 'Allergen Awareness', category: 'Safety', enrolment: 'Current', startDate: '2026-04-20', dueDate: '2026-05-17', completionDate: null, daysLate: null, duration: '20 mins', progress: 45, status: 'In Progress' },
  { id: '7', name: 'Priya Shah', email: 'priya.s@company.com', team: 'Shift Operations', region: 'Middle East', course: 'Conflict Resolution', category: 'Soft Skills', enrolment: 'Current', startDate: '2026-04-20', dueDate: '2026-05-17', completionDate: null, daysLate: null, duration: '20 mins', progress: 70, status: 'In Progress' },
  { id: '8', name: 'Samantha Rivers', email: 'samantha.r@company.com', team: 'Finance', region: 'North America', course: 'Cash Handling', category: 'Operations', enrolment: 'Current', startDate: '2026-04-20', dueDate: '2026-05-17', completionDate: null, daysLate: 47, duration: '20 mins', progress: 20, status: 'Overdue' },
  { id: '9', name: 'Laura Chen', email: 'laura.c@company.com', team: 'Compliance', region: 'Asia Pacific', course: 'Fire Safety', category: 'Safety', enrolment: 'Archived', startDate: '2026-04-20', dueDate: '2026-05-17', completionDate: null, daysLate: 43, duration: '20 mins', progress: 20, status: 'Overdue' },
  { id: '10', name: 'Marcus Reid', email: 'marcus.r@company.com', team: 'Compliance', region: 'Europe', course: 'POS System Training', category: 'Operations', enrolment: 'Archived', startDate: '2026-04-20', dueDate: '2026-05-17', completionDate: null, daysLate: 38, duration: '20 mins', progress: 55, status: 'Overdue' },
  // Prior (archived) enrolment of Michael Thompson on the same course — appears
  // only when "Archived enrolments" is on, demonstrating the once-per-course dedup.
  { id: '11', name: 'Michael Thompson', email: 'michael.t@company.com', team: 'People & Performance', region: 'Southeast Asia', course: 'HBR Guide to Communication Success', category: 'Performance', enrolment: 'Archived', startDate: '2025-10-01', dueDate: '2025-10-28', completionDate: '2025-10-20', daysLate: null, duration: '20 mins', progress: 100, status: 'Completed' },
]

/* Records for users who have since been deactivated in People. Hidden by
   default; surfaced only when "Include deactivated users" is on — mainly to
   evidence that leavers completed mandatory / compliance training. */
const deactivatedData: CourseRecord[] = [
  { id: 'd1', name: 'Olivia Bennett', email: 'olivia.b@company.com', team: 'Front Office', region: 'Europe', course: 'Harassment Prevention', category: 'Compliance', enrolment: 'Current', startDate: '2025-09-01', dueDate: '2025-09-28', completionDate: '2025-09-20', daysLate: null, duration: '20 mins', progress: 100, status: 'Completed', deactivation: { type: 'terminated', on: 'Nov 12, 2025' } },
  { id: 'd2', name: 'Daniel Okafor', email: 'daniel.o@company.com', team: 'Food & Beverage', region: 'Middle East', course: 'Food Safety Essentials', category: 'Compliance', enrolment: 'Current', startDate: '2025-08-10', dueDate: '2025-09-06', completionDate: '2025-08-30', daysLate: null, duration: '20 mins', progress: 100, status: 'Completed', deactivation: { type: 'terminated', on: 'Oct 03, 2025' } },
  { id: 'd3', name: 'Sofia Marchetti', email: 'sofia.m@company.com', team: 'Operations', region: 'Europe', course: 'Fire Safety', category: 'Compliance', enrolment: 'Current', startDate: '2025-10-05', dueDate: '2025-11-01', completionDate: '2025-10-22', daysLate: null, duration: '20 mins', progress: 100, status: 'Completed', deactivation: { type: 'long-leave', on: 'Nov 28, 2025' } },
  { id: 'd4', name: 'James Whitfield', email: 'james.w@company.com', team: 'Finance', region: 'North America', course: 'Anti-Money Laundering', category: 'Compliance', enrolment: 'Current', startDate: '2025-09-15', dueDate: '2025-10-12', completionDate: null, daysLate: 21, duration: '20 mins', progress: 60, status: 'Overdue', deactivation: { type: 'long-leave', on: 'Dec 05, 2025' } },
]


function formatDate(dateStr: string): { line1: string; line2: string } {
  const d = new Date(dateStr + 'T00:00:00')
  const month = d.toLocaleString('en-US', { month: 'short' })
  const day = d.getDate()
  const year = d.getFullYear()
  return { line1: `${month} ${day}`, line2: `${year}` }
}

const STATUS_BADGE: Record<Status, string> = {
  Completed: 'lrp-badge--completed',
  'In Progress': 'lrp-badge--in-progress',
  'Not Started': 'lrp-badge--not-started',
  Overdue: 'lrp-badge--overdue',
}

/* ── Filtering ── Maps a filter id to the CourseRecord field it constrains.
   Filters without an entry (compliance-course, custom fields) don't narrow the
   table. Option values are slugs of their labels, so row values are slugged too. */
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-')

const MULTI_FILTER_FIELD: Partial<Record<string, keyof CourseRecord>> = {
  'user-name': 'name',
  email: 'email',
  team: 'team',
  region: 'region',
  course: 'course',
  category: 'category',
}
const SINGLE_FILTER_FIELD: Partial<Record<string, keyof CourseRecord>> = { status: 'status' }
const DATE_FILTER_FIELD: Partial<Record<string, keyof CourseRecord>> = {
  'start-date': 'startDate',
  'due-date': 'dueDate',
  'completion-date': 'completionDate',
}

function DateCell({ value }: { value: string | null }) {
  if (!value) return <span className="lrp-dash">–</span>
  const { line1, line2 } = formatDate(value)
  return (
    <div className="lrp-date">
      <span className="lrp-date-1">{line1}</span>
      <span className="lrp-date-2">{line2}</span>
    </div>
  )
}

function LearningRecords() {
  /* The sidebar picks the view: Learning Records > 5Mins Courses or External Training. */
  const activeTab: TabKey = useLocation().pathname === '/learning-records/external' ? 'external' : '5mins'
  /* External Training's own tabs: Records, and Approved list (?tab=approved-list). */
  const [searchParams, setSearchParams] = useSearchParams()
  const extTab = isFullAdmin() && searchParams.get('tab') === 'approved-list' ? 'approved' : 'records'
  const [query, setQuery] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [filtersExpanded, setFiltersExpanded] = useState(false)
  const [activeFilters, setActiveFilters] = useState<string[]>([])
  const [filterValues, setFilterValues] = useState<Record<string, string>>({})
  // Rich values for non-single controls (multi-select arrays, numeric ranges,
  // operator + value, date ranges). Kept separate from the string filterValues
  // used by pills / saved reports. Prototype: not applied to the table.
  const [controlValues, setControlValues] = useState<Record<string, ControlValue>>({})
  // "Also show" scope toggles — both widen the view and are OFF by default.
  // Archived: previous enrolment records (learner can appear >once per course).
  // Deactivated: learners whose accounts were deactivated in People.
  const [showArchived, setShowArchived] = useState(false)
  const [showDeactivated, setShowDeactivated] = useState(false)
  // Name of the saved report currently being viewed in the table (via "View in
  // Table"); cleared once the user edits the filters manually.
  const [viewingName, setViewingName] = useState<string | null>(null)
  const [reports, setReports] = useState<SavedReport[]>(() => readReports())
  const [reportsListOpen, setReportsListOpen] = useState(false)
  const [reportDrawerOpen, setReportDrawerOpen] = useState(false)
  const [editingReport, setEditingReport] = useState<SavedReport | null>(null)
  // True when the edit drawer is opened as a handoff from the reports list, so
  // it swaps content in place instead of sliding in over a closing list drawer.
  const [drawerInstant, setDrawerInstant] = useState(false)
  const headerAddRef = useRef<HTMLDivElement>(null)
  const bottomAddRef = useRef<HTMLDivElement>(null)
  const { toasts, show: showToast } = useToast()
  const courseRules = useCourseRules()

  /* DES-366: each completion's own Valid until, from its course's current period. */
  const recordValidUntil = (r: CourseRecord) =>
    r.status === 'Completed' ? validUntil(r.completionDate, courseRules[r.course]?.validityMonths ?? null) : null
  /* DEV-5171: completed, met the pass score, on a course with certificates. */
  /* DES-364: the hours each completion earned, fixed when earned. */
  const usesCpd = useTenantUsesCpd()
  const recordCpd = (r: CourseRecord) =>
    r.status === 'Completed' ? earnedCpdHours(r.course, r.completionDate, r.passed !== false) : null
  const hasCertificate = (r: CourseRecord) =>
    r.status === 'Completed' && r.passed !== false && !!courseRules[r.course]?.certificate

  const toggleExpanded = useCallback(() => {
    setFiltersExpanded((e) => !e)
    setFiltersOpen(false)
  }, [])

  const addFilter = useCallback((id: string) => {
    setActiveFilters((prev) => (prev.includes(id) ? prev : [...prev, id]))
    setFiltersOpen(false)
    setFiltersExpanded(true)
    setViewingName(null)
  }, [])

  const removeFilter = useCallback((id: string) => {
    setActiveFilters((prev) => prev.filter((f) => f !== id))
    setFilterValues((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
    setControlValues((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
    setViewingName(null)
  }, [])

  const clearAllFilters = useCallback(() => {
    setActiveFilters([])
    setFilterValues({})
    setControlValues({})
    setViewingName(null)
  }, [])

  // Update a rich control's value (multi/range/operator/date).
  const setControl = useCallback((id: string, value: ControlValue) => {
    setControlValues((prev) => ({ ...prev, [id]: value }))
    setViewingName(null)
  }, [])

  /* ─── Saved reports ─── */
  const currentFilterEntries: FilterEntry[] = activeFilters.map((id) => ({
    id,
    value: filterValues[id] ?? null,
  }))

  // Apply a saved report's filters to the table.
  const applyReport = useCallback((report: SavedReport) => {
    setActiveFilters(report.filters.map((f) => f.id))
    const values: Record<string, string> = {}
    report.filters.forEach((f) => {
      if (f.value != null) values[f.id] = f.value
    })
    setFilterValues(values)
    setFiltersExpanded(true)
  }, [])


  // "View Records" — apply the report's filters and flag it as being viewed.
  const viewReportInTable = useCallback(
    (report: SavedReport) => {
      applyReport(report)
      setViewingName(report.name)
    },
    [applyReport],
  )

  const deleteReport = useCallback(
    (id: string) => {
      setReports(removeReport(id))
      showToast('success', 'Report deleted')
    },
    [showToast],
  )

  // Download a saved report (prototype: the caller showed the loading state; this confirms it).
  const downloadReport = useCallback(
    (_report: SavedReport) => {
      showToast('success', 'Report downloaded')
    },
    [showToast],
  )

  // Quick export of the current table view, without saving a report (prototype):
  // the button loads while the file is prepared, then a toast confirms it.
  const download = useDownload(useCallback((message: string) => showToast('success', message), [showToast]))
  const downloadCurrentView = () => download.start('view', 'Report downloaded')

  const openCreateReport = useCallback(() => {
    setEditingReport(null)
    setDrawerInstant(false)
    setReportDrawerOpen(true)
  }, [])

  const openEditReport = useCallback(
    (report: SavedReport) => {
      // Load the report onto the page so its filters can be adjusted there (with
      // live results), then open the drawer for name/schedule.
      applyReport(report)
      setEditingReport(report)
      setViewingName(null)
      // From the list drawer it swaps in place; from the Reports menu it slides in.
      setDrawerInstant(reportsListOpen)
      setReportsListOpen(false)
      setReportDrawerOpen(true)
    },
    [applyReport, reportsListOpen],
  )

  // Persist (upsert). The drawer drives closing — step 1 saves and may continue to
  // the schedule step, so we don't close here.
  const handleSaveReport = useCallback(
    (report: SavedReport) => {
      const isEdit = !!editingReport
      setReports(saveReport(report))
      showToast('success', report.scheduled ? 'Report scheduled' : isEdit ? 'Report updated' : 'Report saved')
    },
    [editingReport, showToast],
  )

  // Does a row satisfy every active filter that maps to a table column?
  const matchesFilters = (row: CourseRecord): boolean => {
    for (const id of activeFilters) {
      const ctrl = filterControl(id)
      if (ctrl.kind === 'multi') {
        const sel = (controlValues[id] as { multi: string[] } | undefined)?.multi ?? []
        const field = MULTI_FILTER_FIELD[id]
        if (!sel.length || !field) continue
        if (!sel.includes(slugify(String(row[field] ?? '')))) return false
      } else if (ctrl.kind === 'single') {
        const v = filterValues[id]
        const field = SINGLE_FILTER_FIELD[id]
        if (!v || !field) continue
        if (slugify(String(row[field] ?? '')) !== v) return false
      } else if (ctrl.kind === 'range') {
        const cv = controlValues[id] as { min: number; max: number } | undefined
        if (!cv || id !== 'progress') continue
        if (row.progress < cv.min || row.progress > cv.max) return false
      } else if (ctrl.kind === 'operator') {
        const cv = controlValues[id] as { op: string; a: number; b: number } | undefined
        if (!cv || id !== 'days-late') continue
        const dl = row.daysLate ?? 0
        if (cv.op === 'more-than' && !(dl > cv.a)) return false
        if (cv.op === 'less-than' && !(dl < cv.a)) return false
        if (cv.op === 'between' && !(dl >= cv.a && dl <= cv.b)) return false
      } else if (ctrl.kind === 'date') {
        const cv = controlValues[id] as { from: string; to: string } | undefined
        const field = DATE_FILTER_FIELD[id]
        if (!cv || (!field && id !== 'valid-until') || (!cv.from && !cv.to)) continue
        const val = id === 'valid-until' ? recordValidUntil(row) : (row[field!] as string | null)
        if (!val) return false
        if (cv.from && val < cv.from) return false
        if (cv.to && val > cv.to) return false
      }
    }
    return true
  }

  // Row set = active learners, plus (when toggled on) archived enrolments and
  // deactivated learners surfaced toward the TOP so they're easy to spot; then
  // narrowed by the active filters.
  const displayedCourseRows = (() => {
    const current = courseData.filter((r) => r.enrolment === 'Current')
    const archived = courseData.filter((r) => r.enrolment === 'Archived')
    let rows = showArchived ? [...archived, ...current] : current
    if (showDeactivated) rows = [...deactivatedData, ...rows]
    /* Search narrows by learner or course, on top of the filters. */
    const q = query.trim().toLowerCase()
    return rows.filter(matchesFilters).filter((r) => !q || [r.name, r.email, r.course].some((t) => t.toLowerCase().includes(q)))
  })()

  // Renders the correct input for an added filter based on its control type.
  const renderControl = (id: string) => {
    const ctrl = filterControl(id)
    const title = FILTER_BY_ID[id]?.title ?? id

    switch (ctrl.kind) {
      case 'multi': {
        const cv = controlValues[id]
        const selected = cv && 'multi' in cv ? cv.multi : []
        return (
          <FilterMultiSelect
            options={ctrl.options}
            value={selected}
            placeholder={ctrl.placeholder}
            onChange={(arr) => setControl(id, { multi: arr })}
          />
        )
      }
      case 'range': {
        const cv = controlValues[id]
        const v = cv && 'min' in cv ? cv : { min: ctrl.min, max: ctrl.max }
        return (
          <div className="lrp-control-inline">
            <span className="lrp-filter-connector">between</span>
            <InputInteger
              value={v.min}
              min={ctrl.min}
              max={ctrl.max}
              suffix={ctrl.suffix}
              ariaLabel={`${title} from`}
              onChange={(n) => setControl(id, { min: n, max: v.max })}
            />
            <span className="lrp-filter-connector">and</span>
            <InputInteger
              value={v.max}
              min={ctrl.min}
              max={ctrl.max}
              suffix={ctrl.suffix}
              ariaLabel={`${title} to`}
              onChange={(n) => setControl(id, { min: v.min, max: n })}
            />
          </div>
        )
      }
      case 'operator': {
        const cv = controlValues[id]
        const v = cv && 'op' in cv ? cv : { op: 'more-than', a: 0, b: 0 }
        return (
          <div className="lrp-control-inline">
            <Dropdown
              size="sm"
              className="lrp-filter-dropdown"
              options={OPERATOR_OPTIONS}
              value={v.op}
              onChange={(op) => setControl(id, { ...v, op })}
            />
            <InputInteger value={v.a} min={0} ariaLabel={`${title} value`} onChange={(n) => setControl(id, { ...v, a: n })} />
            {v.op === 'between' && (
              <>
                <span className="lrp-filter-connector">and</span>
                <InputInteger value={v.b} min={0} ariaLabel={`${title} upper value`} onChange={(n) => setControl(id, { ...v, b: n })} />
              </>
            )}
            <span className="lrp-filter-connector">{ctrl.unit}</span>
          </div>
        )
      }
      case 'date': {
        const cv = controlValues[id]
        const v = cv && 'from' in cv ? cv : { from: '', to: '' }
        const calIcon = <Calendar size={20} color="var(--text-tertiary)" variant="Linear" />
        return (
          <div className="lrp-control-inline">
            <span className="lrp-filter-connector">between</span>
            <InputField
              type="date"
              className="lrp-date-input"
              placeholder="dd/mm/yyyy"
              value={v.from}
              iconRight={calIcon}
              onChange={(e) => setControl(id, { from: e.target.value, to: v.to })}
            />
            <span className="lrp-filter-connector">and</span>
            <InputField
              type="date"
              className="lrp-date-input"
              placeholder="dd/mm/yyyy"
              value={v.to}
              iconRight={calIcon}
              onChange={(e) => setControl(id, { from: v.from, to: e.target.value })}
            />
          </div>
        )
      }
      case 'single':
      default:
        return (
          <Dropdown
            size="sm"
            className="lrp-filter-dropdown"
            options={ctrl.options}
            value={filterValues[id]}
            placeholder={ctrl.placeholder}
            onChange={(val) => {
              setFilterValues((prev) => ({ ...prev, [id]: val }))
              setViewingName(null)
            }}
          />
        )
    }
  }

  // Collapsed pill text: the chosen option for a set filter, else the field name.
  const pillLabel = (id: string): string => {
    const v = filterValues[id]
    if (v) {
      const ctrl = filterControl(id)
      const opts = ctrl.kind === 'single' ? ctrl.options : filterOptions(id)
      return opts.find((o) => o.value === v)?.label ?? FILTER_BY_ID[id]?.title ?? id
    }
    return FILTER_BY_ID[id]?.title ?? id
  }

  // Active filters for the shared Filter bar, in the order they were added.
  const filterBarFilters: FilterBarFilter[] = activeFilters.flatMap((id) => {
    const meta = FILTER_BY_ID[id]
    if (!meta) return []
    return [{
      id,
      title: meta.title,
      pillLabel: pillLabel(id),
      Icon: meta.Icon,
      // Custom fields read as the bare field name, not "<Field> is".
      rowLabel: meta.section === 'Custom Fields' ? meta.title : undefined,
      control: renderControl(id),
    }]
  })

  /* DS Table (table.md): the shared component owns the row-card structure, the
     horizontal scroll and the pinned first column. Widths carry over from the
     old hand-rolled grid. */
  const courseColumns: Column<CourseRecord>[] = [
    {
      key: 'user',
      header: 'User',
      width: '1 0 240px',
      render: (row) => (
        <span className={`tbl-stack${row.deactivation ? ' lrp-stack--deactivated' : ''}`}>
          <span className="lrp-name-row">
            <span className="lrp-name">{row.name}</span>
            {row.deactivation && <Badge type="error" label="Deactivated" />}
          </span>
          <span className="lrp-email">{row.email}</span>
        </span>
      ),
    },
    { key: 'team', header: 'Team', width: '0 0 180px', render: (row) => row.team },
    { key: 'region', header: 'Region', width: '0 0 160px', render: (row) => row.region },
    {
      key: 'course',
      header: 'Course',
      width: '0 0 200px',
      cellClassName: 'lrp-cell--wrap',
      render: (row) => row.course,
    },
    { key: 'category', header: 'Category', width: '0 0 160px', render: (row) => row.category },
    {
      key: 'enrolment',
      header: 'Enrolment history',
      width: '0 0 146px',
      render: (row) => (
        <span className={`lrp-badge ${row.enrolment === 'Current' ? 'lrp-badge--current' : 'lrp-badge--archived'}`}>
          {row.enrolment}
        </span>
      ),
    },
    { key: 'startDate', header: 'Start date', width: '0 0 94px', render: (row) => <DateCell value={row.startDate} /> },
    { key: 'dueDate', header: 'Due date', width: '0 0 94px', render: (row) => <DateCell value={row.dueDate} /> },
    { key: 'completionDate', header: 'Completion date', width: '0 0 94px', render: (row) => <DateCell value={row.completionDate} /> },
    { key: 'validUntil', header: 'Expiry date', width: '0 0 94px', render: (row) => <DateCell value={recordValidUntil(row)} /> },
    {
      key: 'daysLate',
      header: 'Days late',
      width: '0 0 90px',
      align: 'center',
      render: (row) => (row.daysLate != null ? row.daysLate : <span className="lrp-dash">–</span>),
    },
    { key: 'duration', header: 'Duration', width: '0 0 84px', render: (row) => row.duration },
    ...(usesCpd
      ? [{
          key: 'cpdHours',
          header: 'CPD hours',
          width: '0 0 84px',
          align: 'center' as const,
          render: (row: CourseRecord) => {
            // No hours earned reads 0, not a dash, as on External Training (Bruno, 2026-12-14).
            return formatCpdHours(recordCpd(row) ?? 0)
          },
        }]
      : []),
    { key: 'progress', header: 'Progress', width: '0 0 86px', render: (row) => `${row.progress}%` },
    {
      key: 'status',
      header: 'Status',
      width: '0 0 128px',
      render: (row) => <span className={`lrp-badge ${STATUS_BADGE[row.status]}`}>{row.status}</span>,
    },
    /* Records with no certificate show no download (DEV-5171). */
    {
      key: 'actions',
      header: '',
      width: '0 0 52px',
      align: 'center',
      render: (row) =>
        hasCertificate(row) ? (
          <RowActionsMenu
            items={[{ key: 'download-certificate', label: 'Download certificate', icon: <ImportCurve size={20} color="currentColor" variant="Linear" /> }]}
            onSelect={() => showToast('success', 'Downloading certificate')}
            ariaLabel={`Actions for ${row.name}, ${row.course}`}
          />
        ) : null,
    },
  ]


  return (
    <div className="lrp-layout">
      <LeftSidebar />
      <main className="lrp-main">
        <div className="lrp-page">
          {/* Header */}
          <div className="lrp-header">
            <div className="lrp-tabs-row">
              <h2 className="lrp-title">{activeTab === 'external' ? 'External Training' : '5Mins Courses'}</h2>

            </div>
            <div className="lrp-divider" />
            {/* External Training: the records, and the approved list they are recorded against. */}
            {activeTab === 'external' && (
              <Tabs
                ariaLabel="External training sections"
                activeKey={extTab}
                onChange={(key) => setSearchParams(key === 'approved' ? { tab: 'approved-list' } : {})}
                items={[
                  { key: 'records', label: 'Training records' },
                  // Only full admins manage the approved list (DES-336 D21).
                  ...(isFullAdmin() ? [{ key: 'approved', label: 'Approved list' }] : []),
                ]}
              />
            )}
          </div>

          {activeTab === '5mins' && (<>
          {/* Filters bar (DS filter-bar.md) */}
          <div className="lrp-filters-wrap">
            <FilterBar
              className="lrp-filters"
              filters={filterBarFilters}
              expanded={filtersExpanded}
              onToggleExpanded={toggleExpanded}
              onRemove={removeFilter}
              onClearAll={clearAllFilters}
              renderAddFilter={(placement) => {
                // Only the live instance gets an open listbox so their click-outside handlers don't clash.
                const ref = placement === 'header' ? headerAddRef : bottomAddRef
                const open = filtersOpen && (placement === 'header' ? !filtersExpanded : filtersExpanded)
                return (
                  <FilterBarAddButton ref={ref} open={open} onClick={() => setFiltersOpen((o) => !o)}>
                    <FilterListbox
                      open={open}
                      onClose={() => setFiltersOpen(false)}
                      onSelect={addFilter}
                      anchorRef={ref}
                    />
                  </FilterBarAddButton>
                )
              }}
            />

            {/* "Also show" scope toggles, plus the saved report being viewed. The shared
                Filter bar has no footer or head slot, so they sit just below it. */}
            <div className="lrp-also-show">
              <span className="lrp-also-show-label">Include</span>
              <div className="lrp-also-item">
                <Toggle
                  id="lrp-show-archived"
                  size="sm"
                  checked={showArchived}
                  onChange={(e) => setShowArchived(e.target.checked)}
                />
                <label htmlFor="lrp-show-archived" className="lrp-also-text">Archived enrolments</label>
                <Tooltip
                  position="Top"
                  text="Include past enrolments from before a learner was re-enrolled. Each keeps its own expiry date. Off by default."
                />
              </div>
              <div className="lrp-also-item">
                <Toggle
                  id="lrp-show-deactivated"
                  size="sm"
                  checked={showDeactivated}
                  onChange={(e) => setShowDeactivated(e.target.checked)}
                />
                <label htmlFor="lrp-show-deactivated" className="lrp-also-text">Deactivated users</label>
                <Tooltip
                  position="Top"
                  text="Include learners whose account was deactivated in the People page. Off by default."
                />
              </div>

              {viewingName && (
                <span className="lrp-viewing" title={`Viewing ${viewingName}`}>
                  <span className="lrp-viewing-dot" aria-hidden="true" />
                  <span className="lrp-viewing-label">Viewing</span>
                  <span className="lrp-viewing-text">{viewingName}</span>
                </span>
              )}
            </div>
          </div>

          {/* Under the Filter bar: search on the left, the report actions on the right
              (the same row as External Training). */}
          <div className="lrp-toolbar">
            <Search
              value={query}
              onChange={setQuery}
              placeholder="Search learners or courses"
              ariaLabel="Search learning records"
              className="lrp-search"
            />
            <div className="lrp-head-actions">
              {/* Saved reports and saving the current view, in one menu. A report opens
                  in the table with its drawer (download, schedule, delete). Never
                  disabled: with no reports the menu still offers to save one. */}
              <RowActionsMenu
                ariaLabel={`Reports (${reports.length})`}
                caret={false}
                triggerClassName="ds-btn ds-btn--md ds-btn--outlined-2 ds-btn--has-icon ds-btn--has-trailing"
                triggerContent={
                  <>
                    <span className="ds-btn__icon">
                      <Note1 size={20} color="currentColor" variant="Linear" />
                    </span>
                    <span className="ds-btn__label">Reports ({reports.length})</span>
                    <span className="ds-btn__icon ds-btn__chevron">
                      <ArrowDown2 size={20} color="currentColor" variant="Linear" />
                    </span>
                  </>
                }
                items={reports.map((r) => ({ key: r.id, label: r.name }))}
                /* Past five reports the menu gets a search row, which searches every
                   report and lists the first five matches, and ends its list with
                   "View all reports (N)" (the list drawer, which has its own search).
                   Saving stays alone below. */
                search={reports.length > MENU_REPORTS ? { placeholder: 'Search reports' } : undefined}
                maxItems={MENU_REPORTS}
                moreAction={
                  reports.length > MENU_REPORTS ? { key: 'all', label: `View all reports (${reports.length})` } : undefined
                }
                footerActions={[
                  { key: 'new', label: 'Save New Report', icon: <Add size={20} color="currentColor" variant="Linear" /> },
                ]}
                onSelect={(key) => {
                  if (key === 'new') return openCreateReport()
                  if (key === 'all') return setReportsListOpen(true)
                  const report = reports.find((r) => r.id === key)
                  if (report) openEditReport(report)
                }}
              />
              {/* Quick export: download the current table view without saving a report */}
              <Button icon={<CsvIcon size={20} color="currentColor" />} loading={download.isBusy('view')} loadingLabel="Download Report" onClick={downloadCurrentView}>
                Download Report
              </Button>
            </div>
          </div>
          </>)}

          {/* Table */}
          {activeTab === '5mins' ? (
            displayedCourseRows.length ? (
              <Table
                columns={courseColumns}
                rows={displayedCourseRows}
                getRowKey={(row) => row.id}
              />
            ) : (
              /* Nothing matches the search and filters. */
              <EmptyState
                illustration={<img src={noResults} alt="" width={72} height={72} />}
                title="No results"
                description="Try a different learner or course, or change a filter."
              />
            )
          ) : extTab === 'approved' ? (
            <ExternalTraining />
          ) : (
            <ExternalTrainingRecords showToast={showToast} />
          )}



        </div>
      </main>

      {/* On a hand-off to the edit drawer the list leaves at once (no exit
          slide), so its scrim does not stack under the edit drawer's. */}
      {!(reportDrawerOpen && drawerInstant) && (
        <ReportsListDrawer
          open={reportsListOpen}
          onClose={() => setReportsListOpen(false)}
          reports={reports}
          onEdit={openEditReport}
          onDownload={downloadReport}
        />
      )}

      <SaveReportDrawer
        open={reportDrawerOpen}
        onClose={() => setReportDrawerOpen(false)}
        onSave={handleSaveReport}
        initial={editingReport}
        instant={drawerInstant}
        currentFilters={currentFilterEntries}
        onDownload={downloadReport}
        onViewInTable={viewReportInTable}
        onDelete={deleteReport}
      />

      <ToastContainer toasts={toasts} />
    </div>
  )
}

export default LearningRecords
