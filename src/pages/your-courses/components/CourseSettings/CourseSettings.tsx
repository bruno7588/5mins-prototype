import { useRef, useState, type ReactNode } from 'react'
import Button from '@/components/Button/Button'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Clock } from 'iconsax-react'
import Checkbox from '../../../../components/Checkbox/Checkbox'
import Toggle from '../../../../components/Toggle/Toggle'
import InputInteger from '../../../../components/InputInteger/InputInteger'
import Collapse from '../../../../components/Collapse/Collapse'
import Dropdown from '@/components/Dropdown/Dropdown'
import Alert from '@/components/Alert/Alert'
import ConfirmModal from '@/components/ConfirmModal/ConfirmModal'
import ResourceCard from '@/components/ResourceCard/ResourceCard'
import SectionHeader from '@/pages/your-courses/components/SectionHeader/SectionHeader'
import { DEFAULT_PASS_SCORE, formatValidity, getCourseRule, passScoreOf, setCourseRule } from '@/data/courseValidity'
import {
  CHECK_LIMIT_MS,
  CHECK_SLOW_AFTER_MS,
  checkPassScoreImpact,
  groupLine,
  impactFor,
  notifiedLine,
  savedToast,
  toScenario,
  type ImpactRow,
  type PassScoreImpact,
} from '@/data/passScoreImpact'
import { CPD_MIN, CPD_STEP, cpdHoursFromDuration, formatCpdHours, isValidCpdHours, useCpdEnabled } from '@/data/cpd'
import ToastContainer, { useToast } from '../../../../components/Toast/Toast'
import { SETTINGS_TAB_COURSE_ID } from '@/pages/account/data/mockAudit'
import './CourseSettings.css'

type SettingKey =
  | 'managersSeeAll'
  | 'complianceCourse'
  | 'addToCategory'
  | 'enablePassScore'
  | 'allowReattempts'
  | 'accessAfterDue'
  | 'rewards'
  | 'electronicSignature'
  | 'certificate'
  | 'completionValidity'
  | 'awardCpd'
  | 'autoReset'
  | 'lessonsInOrder'
  | 'fastForward'
  | 'backgroundPlayback'

interface SettingItem {
  key: SettingKey
  title: string
  description: ReactNode
  /** Optional content revealed when the setting is enabled. */
  expand?: ReactNode
}

interface SettingSection {
  heading: string
  items: SettingItem[]
}

const INITIAL_VALUES: Record<SettingKey, boolean> = {
  managersSeeAll: false,
  complianceCourse: false,
  addToCategory: false,
  enablePassScore: true,
  allowReattempts: true,
  accessAfterDue: false,
  rewards: false,
  electronicSignature: false,
  certificate: false,
  completionValidity: false,
  awardCpd: false,
  autoReset: false,
  lessonsInOrder: false,
  fastForward: false,
  backgroundPlayback: false,
}

const INITIAL_QUIZ_ATTEMPTS = 2
const INITIAL_MAX_ATTEMPTS = 3
const INITIAL_DUE_DAYS = 5

/* Demo workspace categories, edited under Account & Settings > Categories. */
const CATEGORY_OPTIONS = [
  { value: 'compliance', label: 'Compliance' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'co-pilot', label: 'Co-Pilot Mastery' },
  { value: 'onboarding', label: 'Onboarding' },
]

type ValidityUnit = 'months' | 'years'
const UNIT_OPTIONS = [
  { value: 'months', label: 'Months' },
  { value: 'years', label: 'Years' },
]
/* Up to 20 years either way (DES-366), matching External Training's 240 months. */
const VALIDITY_MAX: Record<ValidityUnit, number> = { months: 240, years: 20 }

/** The saved period as the field shows it: whole years when it divides, else months. */
function validityFields(months: number | null): { amount: number; unit: ValidityUnit } {
  if (months == null) return { amount: 3, unit: 'years' }
  return months % 12 === 0 ? { amount: months / 12, unit: 'years' } : { amount: months, unit: 'months' }
}

/** "45 min" / "1 h 30 min", for the CPD fill-in helper. */
const durationText = (minutes: number) =>
  minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}`

interface CourseSettingsProps {
  courseTitle: string
  durationMinutes?: number | null
  /** Learners enrolled on the course. A Pass Score change asks first when there are any. */
  enrolmentCount?: number
  /** Downloads the enrolment report (the same CSV as the Enrolments tab). From the Pass
      Score popup it gets the learners whose result changes, and the report marks them. */
  onDownloadReport?: (changes?: ImpactRow[]) => void
}

function CourseSettings({ courseTitle, durationMinutes = 20, enrolmentCount = 0, onDownloadReport }: CourseSettingsProps) {
  const rule = getCourseRule(courseTitle)
  const cpdEnabled = useCpdEnabled()
  const initialValues: Record<SettingKey, boolean> = {
    ...INITIAL_VALUES,
    certificate: rule.certificate,
    completionValidity: rule.validityMonths != null,
    awardCpd: rule.cpdHours != null,
    // DES-382: the saved Pass Score, so the course header and a reopened tab agree.
    enablePassScore: passScoreOf(rule) != null,
  }
  // DES-364: the hours filled in from the duration (nearest quarter hour). Null when
  // the course has no duration or it rounds to 0: the admin enters the hours.
  const filledCpd = durationMinutes ? cpdHoursFromDuration(durationMinutes, 'minutes') : null
  const [cpdHours, setCpdHours] = useState<number | null>(rule.cpdHours ?? filledCpd)
  const [savedCpdHours, setSavedCpdHours] = useState<number | null>(rule.cpdHours ?? null)
  const initialValidity = validityFields(rule.validityMonths)
  const [values, setValues] = useState<Record<SettingKey, boolean>>(initialValues)
  const [validityAmount, setValidityAmount] = useState(initialValidity.amount)
  const [validityUnit, setValidityUnit] = useState<ValidityUnit>(initialValidity.unit)
  const [savedValidity, setSavedValidity] = useState(initialValidity)
  const [passScore, setPassScore] = useState(passScoreOf(rule) ?? DEFAULT_PASS_SCORE)
  const [quizAttempts, setQuizAttempts] = useState(INITIAL_QUIZ_ATTEMPTS)
  const [maxAttempts, setMaxAttempts] = useState(INITIAL_MAX_ATTEMPTS)
  const [newAttemptDueDays, setNewAttemptDueDays] = useState(INITIAL_DUE_DAYS)
  const [categories, setCategories] = useState<string[]>([])
  const [savedCategories, setSavedCategories] = useState<string[]>([])

  // Last-saved snapshot — a section's Update button is enabled only while it has unsaved changes.
  const [savedValues, setSavedValues] = useState<Record<SettingKey, boolean>>(initialValues)
  const [savedPassScore, setSavedPassScore] = useState(passScoreOf(rule) ?? DEFAULT_PASS_SCORE)
  const [savedQuizAttempts, setSavedQuizAttempts] = useState(INITIAL_QUIZ_ATTEMPTS)
  const [savedMaxAttempts, setSavedMaxAttempts] = useState(INITIAL_MAX_ATTEMPTS)
  const [savedDueDays, setSavedDueDays] = useState(INITIAL_DUE_DAYS)
  const toast = useToast()
  const navigate = useNavigate()

  // Settings-history entry point (Admin-only): deep link into the Audit log with
  // the Course filter applied.
  const openSettingsHistory = () =>
    navigate(`/account?tab=audit-log&course=${SETTINGS_TAB_COURSE_ID}`)

  const toggle = (key: SettingKey) =>
    setValues((prev) => {
      const next = { ...prev, [key]: !prev[key] }
      // Auto-reset can't be set unless Pass Score is enabled — turning Pass Score off clears it.
      if (key === 'enablePassScore' && !next.enablePassScore) next.autoReset = false
      return next
    })

  // A period outside 1 to 20 years (or 240 months), e.g. 35 left in the field after
  // switching Months to Years, blocks Save until it is fixed.
  const validityInvalid =
    values.completionValidity && (validityAmount < 1 || validityAmount > VALIDITY_MAX[validityUnit])
  const validityMonths = values.completionValidity
    ? validityAmount * (validityUnit === 'years' ? 12 : 1)
    : null
  const savedValidityMonths = savedValues.completionValidity
    ? savedValidity.amount * (savedValidity.unit === 'years' ? 12 : 1)
    : null

  const cpdInvalid = values.awardCpd && !isValidCpdHours(cpdHours)
  const cpdValue = values.awardCpd ? cpdHours : null
  const cpdHelper = cpdHours == null
    ? 'Enter the CPD hours for this course.'
    : cpdInvalid
    ? 'Enter a number that is more than 0.'
    // The duration helper stays while the admin edits the hours; only an error replaces it (Bruno, 2026-12-15).
    : durationMinutes
      ? `Suggested from the course duration (${durationText(durationMinutes)}), to the nearest quarter hour. You can change the hours.`
      : null

  // Section order and content follow the production app.
  const allSections: SettingSection[] = [
    {
      heading: 'Data privacy',
      items: [
        {
          key: 'managersSeeAll',
          title: 'Allow Managers / Experts to see all enrolments',
          description:
            'Managers and Experts can view all course enrolments in Knowledge Hub page. When unchecked, they only see their team members and learners they assigned. This setting controls privacy for this course only.',
        },
      ],
    },
    {
      heading: 'Course organisation',
      items: [
        {
          key: 'complianceCourse',
          title: 'Compliance course',
          description:
            'When selected, this course will be treated as a compliance course and included in Reports as well as Learning records.',
        },
        {
          key: 'addToCategory',
          title: 'Add to category',
          description: (
            <>
              Add this course to a relevant category (e.g., Compliance, Marketing). These courses would show up in
              the &ldquo;Your Workspace&rdquo; page. You can edit these categories from{' '}
              <Button hierarchy="link" onClick={() => window.open('https://app.5mins.ai/admin/account-settings?tab=5', '_blank', 'noreferrer')}>
                Account &amp; Settings
              </Button>{' '}
              page.
            </>
          ),
          expand: (
            <div className="cs-card-expand">
              <Dropdown
                multiple
                label="Category"
                placeholder="Select a category"
                summaryLabel="Categories"
                options={CATEGORY_OPTIONS}
                values={categories}
                onChangeValues={setCategories}
                className="cs-category"
              />
            </div>
          ),
        },
      ],
    },
    {
      heading: 'Course completion',
      items: [
        {
          key: 'enablePassScore',
          title: 'Enable Pass Score',
          description: (
            <>
              Set the minimum quiz score required to pass the course. The quiz score is the average of all lesson
              quizzes and assessments in the course. We recommend not changing the pass score once it has been set.
              Read more about it{' '}
              <Button hierarchy="link" onClick={() => window.open('https://5mins.featurebase.app/en/help/articles/6973225-pass-score-for-courses', '_blank', 'noreferrer')}>
                here
              </Button>
              .
            </>
          ),
          // Pass score, re-attempts and auto-reset are all meaningless without a pass score,
          // so they live inside the Pass Score block and only show while it's enabled.
          expand: (
            <div className="cs-card-expand cs-passscore-group">
              <InputInteger
                label="Pass score is"
                value={passScore}
                onChange={setPassScore}
                min={1}
                max={100}
                suffix="%"
              />

              <div className="cs-setting cs-panel">
                <Toggle size="sm" checked={values.allowReattempts} onChange={() => toggle('allowReattempts')} />
                <div className="cs-card-body">
                  <span className="cs-card-title">Allow re-attempts for quizzes and assessments</span>
                  <p className="cs-card-desc">
                    Set how many times learners can attempt assessments in the course. When disabled, attempt only once.
                  </p>
                  <Collapse open={values.allowReattempts}>
                    <div className="cs-card-expand">
                      <InputInteger
                        label="Maximum retakes allowed"
                        value={quizAttempts}
                        onChange={setQuizAttempts}
                        min={1}
                        helperText="We recommend 2-3 attempts for better learning outcomes."
                      />
                    </div>
                  </Collapse>
                </div>
              </div>

              <div className="cs-setting cs-panel">
                <Toggle size="sm" checked={values.autoReset} onChange={() => toggle('autoReset')} />
                <div className="cs-card-body">
                  <span className="cs-card-title">Auto-reset on failure</span>
                  <p className="cs-card-desc">
                    When a learner fails a course, automatically reset their progress. Their start date, due date,
                    and repeat rules do not change.
                  </p>
                  <Collapse open={values.autoReset}>
                    <div className="cs-card-expand">
                      <InputInteger
                        label="Maximum course re-attempts"
                        value={maxAttempts}
                        onChange={setMaxAttempts}
                        min={1}
                        helperText={
                          <>
                            Once a learner uses all re-attempts, auto-reset stops and they&apos;re marked{' '}
                            <span className="cs-failed">Failed</span>
                          </>
                        }
                      />
                      <InputInteger
                        label="Days to complete each re-attempt"
                        value={newAttemptDueDays}
                        onChange={setNewAttemptDueDays}
                        min={1}
                      />
                    </div>
                  </Collapse>
                </div>
              </div>
            </div>
          ),
        },
        {
          key: 'awardCpd',
          title: 'Award CPD',
          description:
            "Learners who complete this course earn CPD hours. The hours show on the course page, the certificate and in Learning Records.",
          expand: (
            <div className="cs-card-expand">
              <InputInteger
                className="cs-cpd-int"
                label="CPD hours"
                value={cpdHours}
                onChange={setCpdHours}
                onClear={() => setCpdHours(null)}
                min={CPD_MIN}
                step={CPD_STEP}
                unit="hours"
                validation={cpdInvalid && cpdHours != null ? 'error' : 'none'}
                helperText={cpdHelper ?? undefined}
              />
            </div>
          ),
        },
        {
          key: 'accessAfterDue',
          title: 'Allow course access after Due Date',
          description: 'Users can continue viewing lessons and assessments after the due date has passed.',
        },
        {
          key: 'rewards',
          title: 'Rewards',
          description: 'Award jewels when course is completed (max of 500 jewels).',
        },
        {
          key: 'electronicSignature',
          title: 'Electronic Signature',
          description: 'An Electronic Signature is required to complete the course.',
        },
        {
          key: 'certificate',
          title: 'Certificate',
          description: (
            <>
              Add a certificate for completion.{' '}
              <Button hierarchy="link" className="ui-disabled" aria-disabled="true">
                Read
              </Button>{' '}
              how certification works.
            </>
          ),
        },
        {
          key: 'completionValidity',
          title: 'Expiry date',
          // The where-it-shows note sits in the description, so it reads before the setting is on.
          description: `Completions expire a set time after the learner completes the course. Applies to past and new completions, and shows in Learning Records${
            values.certificate ? ', Course Progress, and certificates.' : ' and Course Progress.'
          }`,
          expand: (
            <div className="cs-card-expand">
              <div className="cs-validity-row">
                <InputInteger
                  className="cs-validity-int"
                  label="Completion valid for"
                  value={validityAmount}
                  onChange={setValidityAmount}
                  min={1}
                  max={VALIDITY_MAX[validityUnit]}
                  validation={validityInvalid ? 'error' : 'none'}
                />
                <Dropdown
                  options={UNIT_OPTIONS}
                  value={validityUnit}
                  onChange={(v) => setValidityUnit(v as ValidityUnit)}
                  className="cs-validity-unit"
                />
              </div>
              {validityInvalid && (
                <p className="cs-validity-error" role="alert">
                  Enter a whole number from 1 to {VALIDITY_MAX[validityUnit]}
                </p>
              )}
            </div>
          ),
        },
      ],
    },
    {
      heading: 'Video playback',
      items: [
        {
          key: 'lessonsInOrder',
          title: 'Course must be completed in order',
          description: 'Users must complete each course item before unlocking the next one.',
        },
        {
          key: 'fastForward',
          title: 'Allow Fast Forwarding',
          description: 'Turn on fast forward so learners can skip ahead in videos.',
        },
        {
          key: 'backgroundPlayback',
          title: 'Enable video playback in background',
          description: 'Allow learners to keep videos playing while viewing other tabs.',
        },
      ],
    },
  ]
  // Award CPD shows only while the tenant has CPD hours on (Account & Settings > CPD).
  const sections: SettingSection[] = allSections.map((s) => ({
    ...s,
    items: s.items.filter((i) => cpdEnabled || i.key !== 'awardCpd'),
  }))

  function sectionDirty(section: SettingSection) {
    const boolChanged = section.items.some((item) => values[item.key] !== savedValues[item.key])
    // Pass score, re-attempts and auto-reset are nested inside Pass Score, not top-level
    // items, so they're tracked explicitly.
    const hasPassScore = section.items.some((item) => item.key === 'enablePassScore')
    const nestedChanged =
      hasPassScore &&
      (values.autoReset !== savedValues.autoReset ||
        values.allowReattempts !== savedValues.allowReattempts ||
        passScore !== savedPassScore ||
        (values.allowReattempts && quizAttempts !== savedQuizAttempts) ||
        (values.autoReset && (maxAttempts !== savedMaxAttempts || newAttemptDueDays !== savedDueDays)))
    const hasValidity = section.items.some((item) => item.key === 'completionValidity')
    const validityChanged = hasValidity && validityMonths !== savedValidityMonths
    const cpdChanged = section.items.some((item) => item.key === 'awardCpd') && cpdValue !== savedCpdHours
    return boolChanged || nestedChanged || validityChanged || cpdChanged
  }

  /** Saves one section; returns true when it showed its own toast. */
  function saveSection(section: SettingSection): boolean {
    const hasPassScore = section.items.some((item) => item.key === 'enablePassScore')
    const autoResetChanged =
      hasPassScore &&
      (values.autoReset !== savedValues.autoReset ||
        (values.autoReset && (maxAttempts !== savedMaxAttempts || newAttemptDueDays !== savedDueDays)))

    setSavedValues((prev) => {
      const next = { ...prev }
      section.items.forEach((item) => {
        next[item.key] = values[item.key]
      })
      if (hasPassScore) {
        next.autoReset = values.autoReset
        next.allowReattempts = values.allowReattempts
      }
      return next
    })
    if (hasPassScore) {
      // DES-382: the course header reads the saved Pass Score.
      setCourseRule(courseTitle, { passScore: values.enablePassScore ? passScore : null })
      setSavedPassScore(passScore)
      setSavedQuizAttempts(quizAttempts)
      setSavedMaxAttempts(maxAttempts)
      setSavedDueDays(newAttemptDueDays)
    }

    if (section.items.some((item) => item.key === 'completionValidity')) {
      setSavedValidity({ amount: validityAmount, unit: validityUnit })
      setCourseRule(courseTitle, { validityMonths, certificate: values.certificate })
      if (validityMonths !== savedValidityMonths) {
        toast.show(
          'success',
          validityMonths == null ? 'Completion validity removed' : `Completion validity set to ${formatValidity(validityMonths)}`,
        )
      }
    }

    // DES-364: CPD hours apply to completions from today; earned hours never change.
    let cpdToasted = false
    if (section.items.some((item) => item.key === 'awardCpd') && cpdValue !== savedCpdHours) {
      setCourseRule(courseTitle, { cpdHours: cpdValue })
      setSavedCpdHours(cpdValue)
      toast.show('success', cpdValue == null ? 'CPD hours removed from this course' : `CPD hours set to ${formatCpdHours(cpdValue)}`)
      cpdToasted = true
    }

    if (autoResetChanged) {
      if (values.autoReset) {
        const attempts = `${maxAttempts} re-attempt${maxAttempts === 1 ? '' : 's'}`
        const days = `${newAttemptDueDays} day${newAttemptDueDays === 1 ? '' : 's'} per attempt`
        toast.show('success', `Auto-reset enabled: ${attempts}, ${days}`)
      } else {
        toast.show('success', 'Auto-reset disabled')
      }
      return true
    }
    return cpdToasted || (validityMonths !== savedValidityMonths && section.items.some((item) => item.key === 'completionValidity'))
  }

  // One Update Settings for the whole page (as production): enabled while anything is unsaved.
  const categoriesChanged = categories.join() !== savedCategories.join()
  const dirty = sections.some(sectionDirty) || categoriesChanged

  /** `message`: the Update Pass Score popup's toast, in place of the plain confirmation. */
  function saveAll(message?: string) {
    // A section's own toast (validity, auto-reset) says more; otherwise a plain confirmation.
    const toasted = sections.filter(sectionDirty).map(saveSection).some(Boolean)
    setSavedCategories(categories)
    if (message) toast.show('success', message)
    else if (!toasted) toast.show('success', 'Course settings updated')
  }

  // As production: a Pass Score change (value, or Pass Score on or off) on a course with
  // enrolments asks first, so the admin can download the current results.
  const [passScoreModalOpen, setPassScoreModalOpen] = useState(false)
  const passScoreChanged =
    values.enablePassScore !== savedValues.enablePassScore || (values.enablePassScore && passScore !== savedPassScore)
  const fromScore = savedValues.enablePassScore ? savedPassScore : null
  const toScore = values.enablePassScore ? passScore : null

  /* DES-382: the popup opens at once and checks whose result changes. Update Settings
     waits for the result (D1). The working line shows after 1 second; after 10 seconds,
     or if the check fails, the popup is today's popup and the save works (D2, D12).
     Demo scenarios: ?impact= (src/data/passScoreImpact.ts). */
  type CheckState = { status: 'checking' } | { status: 'done'; impact: PassScoreImpact } | { status: 'failed' }
  const [searchParams] = useSearchParams()
  const [check, setCheck] = useState<CheckState>({ status: 'checking' })
  const [checkSlow, setCheckSlow] = useState(false)
  const checkRun = useRef(0)

  function startCheck() {
    const run = ++checkRun.current
    const current = () => run === checkRun.current
    const settle = (next: CheckState) => setCheck((c) => (current() && c.status === 'checking' ? next : c))
    setCheckSlow(false)
    /* The popup opens with its result in place (Bruno, 2026-12-22). Only the slow,
       timeout and fails demos wait, to show the working and failed lines. */
    const scenario = toScenario(searchParams.get('impact'))
    if (scenario !== 'slow' && scenario !== 'timeout' && scenario !== 'fails') {
      setCheck({ status: 'done', impact: impactFor(fromScore, toScore, scenario, values.autoReset) })
      return
    }
    setCheck({ status: 'checking' })
    const slowTimer = setTimeout(() => current() && setCheckSlow(true), CHECK_SLOW_AFTER_MS)
    const limitTimer = setTimeout(() => settle({ status: 'failed' }), CHECK_LIMIT_MS)
    checkPassScoreImpact(fromScore, toScore, scenario, values.autoReset)
      .then(
        (impact) => settle({ status: 'done', impact }),
        () => settle({ status: 'failed' }),
      )
      .finally(() => {
        clearTimeout(slowTimer)
        clearTimeout(limitTimer)
      })
  }

  function requestSave() {
    if (passScoreChanged && enrolmentCount > 0) {
      startCheck()
      setPassScoreModalOpen(true)
    } else saveAll()
  }

  /** Cancel: the popup closes; the field keeps the new value and nothing is saved. */
  function closePassScoreModal() {
    checkRun.current++
    setPassScoreModalOpen(false)
  }

  function confirmPassScoreSave() {
    const notified = check.status === 'done' ? check.impact.notifiedCount : 0
    closePassScoreModal()
    saveAll(savedToast(notified))
  }

  const impact = check.status === 'done' ? check.impact : null
  const affected = !!impact && impact.groups.length > 0
  /* Bad news goes in a Warning, learners who pass go in a Success. When both apply, two
     alerts show and the notification line sits under them, as it counts both groups. */
  const lossGroups = impact ? impact.groups.filter((g) => g.group !== 'passed') : []
  const passGroups = impact ? impact.groups.filter((g) => g.group === 'passed') : []
  const mixed = lossGroups.length > 0 && passGroups.length > 0
  /* Certificate in the copy: learners lose the one the saved settings gave them, and get
     one only if the settings in this save award it. */
  /* No learner list in the popup (Bruno, 2026-12-22): the report marks whose result
     changes, so the popup stays short at any number of learners. */
  const downloadReport = () => onDownloadReport?.(impact?.rows)

  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

  return (
    <section className="cs">
      {/* Sticky: stays at the top of the page while the settings scroll under it. */}
      <div className="cs-header">
        <div className="cs-header-row">
          <h2 className="cs-title">Course settings</h2>
          <div className="cs-header-actions">
            <Button
              hierarchy="tertiary"
              icon={<Clock size={20} color="currentColor" variant="Linear" />}
              onClick={openSettingsHistory}
            >
              Settings History
            </Button>
            <Button disabled={!dirty || validityInvalid || cpdInvalid} onClick={requestSave}>
              Update Settings
            </Button>
          </div>
        </div>
        <div className="cs-header-divider" />
      </div>
      {sections.map((section) => (
        <div className="cs-section" key={section.heading}>
          <h3 className="cs-section-heading">{section.heading}</h3>
          {/* One card per setting, as production */}
          {section.items.map((item) => (
            <div className="cs-card cs-setting" key={item.key}>
              <Checkbox checked={values[item.key]} onChange={() => toggle(item.key)} />
              <div className="cs-card-body">
                <span className="cs-card-title">{item.title}</span>
                <p className="cs-card-desc">{item.description}</p>
                {item.expand && <Collapse open={values[item.key]}>{item.expand}</Collapse>}
              </div>
            </div>
          ))}
        </div>
      ))}
      <ConfirmModal
        open={passScoreModalOpen}
        onClose={closePassScoreModal}
        ariaLabel="Update Pass Score"
        className="cs-pass-modal"
        closable
      >
        <SectionHeader
          title="Update Pass Score"
          description={
            <>
              Updating Pass Score will also change the results of learners who already completed the course.{' '}
              <Button hierarchy="link" onClick={downloadReport}>
                Download
              </Button>{' '}
              the report to see which learners this affects.
            </>
          }
        />
        {/* The check result. Each state opens in place (Collapse), so the popup does not jump.
            Spacing sits inside each block, so closed blocks take no room. */}
        <div className="cs-pass-status" aria-live="polite">
          <Collapse open={check.status === 'checking' && checkSlow}>
            <div className="cs-pass-block">
              <Alert type="Informative" icon message="We check which learners this change affects." />
            </div>
          </Collapse>
          <Collapse open={check.status === 'failed'}>
            <div className="cs-pass-block">
              <Alert type="Informative" icon message="We could not check which learners this change affects." />
            </div>
          </Collapse>
          <Collapse open={!!impact && !affected}>
            <div className="cs-pass-block">
              <Alert type="Informative" icon message="No learner's result changes." />
            </div>
          </Collapse>
          <Collapse open={affected}>
            {impact && affected && (
              <div className="cs-pass-block cs-pass-impact">
                {lossGroups.length > 0 && (
                  <Alert
                    type="Warning"
                    icon
                    className="cs-pass-alert"
                    message={
                      <>
                        {lossGroups.map((g) => (
                          <span key={g.group} className="cs-pass-line cs-pass-line--group">
                            {groupLine(g.group, g.count, savedValues.certificate)}
                          </span>
                        ))}
                        {!mixed && (
                          <span className="cs-pass-line cs-pass-notified">{notifiedLine(impact.notifiedCount)}</span>
                        )}
                      </>
                    }
                  />
                )}
                {passGroups.length > 0 && (
                  <Alert
                    type="Success"
                    icon
                    className="cs-pass-alert"
                    message={
                      <>
                        {passGroups.map((g) => (
                          <span key={g.group} className="cs-pass-line cs-pass-line--group">
                            {groupLine(g.group, g.count, values.certificate)}
                          </span>
                        ))}
                        {!mixed && (
                          <span className="cs-pass-line cs-pass-notified">{notifiedLine(impact.notifiedCount)}</span>
                        )}
                      </>
                    }
                  />
                )}
                {mixed && <p className="cs-pass-notified-below">{notifiedLine(impact.notifiedCount)}</p>}
              </div>
            )}
          </Collapse>
        </div>
        <ResourceCard type="excel" typeLabel="CSV" title={`Enrolment report - ${courseTitle} - ${today}`} onOpen={downloadReport} />
        <div className="confirm-modal-actions">
          <Button hierarchy="tertiary" onClick={closePassScoreModal}>
            Cancel
          </Button>
          <Button disabled={check.status === 'checking'} onClick={confirmPassScoreSave}>
            Update Settings
          </Button>
        </div>
      </ConfirmModal>
      <ToastContainer toasts={toast.toasts} />
    </section>
  )
}

export default CourseSettings
