import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Add, GalleryAdd } from 'iconsax-react'
import PageHeader from '../your-courses/components/PageHeader/PageHeader'
import Button from '../../components/Button/Button'
import Checkbox from '../../components/Checkbox/Checkbox'
import Radio from '../../components/Radio/Radio'
import Alert from '../../components/Alert/Alert'
import InputInteger from '../../components/InputInteger/InputInteger'
import InputInline from '@/components/InputInline/InputInline'
import ToastContainer, { useToast } from '../../components/Toast/Toast'
import {
  DEFAULT_PASS_SCORE,
  certificateRuleText,
  isFiveMinsProgram,
  loadDraftForBuilder,
  makeId,
  removeStepFromDraft,
  saveProgram,
  type ActivityStep,
  type ProgramDraft,
  type ProgramStep,
} from './programStore'
import ActivityEditorDrawer, { type ActivityTarget } from './components/ActivityEditorDrawer/ActivityEditorDrawer'
import { type CatalogCourse } from './coursesCatalog'
import CourseOutline from './components/CourseOutline/CourseOutline'
import CoursePickerDrawer from './components/CoursePickerDrawer/CoursePickerDrawer'
import AddImageModal from '../add-content/components/AddImageModal/AddImageModal'
import defaultBanner from '../../assets/programs/program-banner-default.png'
import emptyCoursesPlus from '../../assets/programs/empty-courses-plus.svg'
import './ProgramBuilder.css'

const TABS = [{ label: 'Details' }, { label: 'Courses' }, { label: 'Settings' }]

function ProgramBuilder() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const { toasts, show } = useToast()

  const [draft, setDraft] = useState<ProgramDraft>(() => loadDraftForBuilder(id))
  // DES-374: a 5Mins program opens here for its schedule only. Content is locked.
  const scheduleOnly = isFiveMinsProgram(draft)
  const [activeTab, setActiveTab] = useState(scheduleOnly ? 'Courses' : 'Details')
  const [activityTarget, setActivityTarget] = useState<ActivityTarget | null>(null)

  // Toast handed over by Duplicate Program: says where the copy was saved.
  const toastShown = useRef(false)
  useEffect(() => {
    const toast = (location.state as { toast?: string } | null)?.toast
    if (!toast || toastShown.current) return
    toastShown.current = true
    show('success', toast)
    navigate('.', { replace: true, state: null })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [pickerOpen, setPickerOpen] = useState(false)
  const [imageModalOpen, setImageModalOpen] = useState(false)

  const patchStep = (stepId: string, patch: Partial<ProgramStep>) =>
    setDraft((d) => ({ ...d, steps: d.steps.map((s) => (s.id === stepId ? ({ ...s, ...patch } as ProgramStep) : s)) }))

  // Course ids already in the program — the picker shows these as "Remove".
  const existingCourseIds = draft.steps.filter((s) => s.type === 'course').map((s) => s.courseId)

  // V1: programs bundle courses only. The picker adds/removes courses live.
  const addCourseFromCatalog = (c: CatalogCourse) =>
    setDraft((d) => ({
      ...d,
      steps: [
        ...d.steps,
        {
          id: makeId('step'),
          type: 'course' as const,
          title: c.title,
          courseId: c.courseId,
          lessonCount: c.lessonCount,
          durationMinutes: c.durationMinutes,
          thumbnail: c.thumb,
          release: { kind: 'on-start' as const },
        },
      ],
    }))

  const removeCourseFromProgram = (courseId: string) =>
    setDraft((d) => ({ ...d, steps: d.steps.filter((s) => !(s.type === 'course' && s.courseId === courseId)) }))

  const removeStep = (stepId: string) => setDraft((d) => removeStepFromDraft(d, stepId))

  // Create or update an activity from its editor. A new one lands at the end.
  const saveActivity = (
    activity: Pick<ActivityStep, 'assessmentType' | 'title' | 'data'>,
    stepId?: string,
  ): string => {
    const newId = stepId ?? makeId('step')
    setDraft((d) =>
      stepId
        ? { ...d, steps: d.steps.map((s) => (s.id === stepId ? ({ ...s, ...activity } as ProgramStep) : s)) }
        : {
            ...d,
            steps: [
              ...d.steps,
              { id: newId, type: 'activity' as const, release: { kind: 'after-days' as const, days: 1 }, ...activity },
            ],
          },
    )
    return newId
  }

  const reorder = (from: number, to: number) =>
    setDraft((d) => {
      if (from === to) return d
      const steps = [...d.steps]
      const [moved] = steps.splice(from, 1)
      steps.splice(to, 0, moved)
      return { ...d, steps }
    })

  const handleSave = () => {
    if (scheduleOnly) {
      // Keeps the 5Mins source: this is the tenant's schedule, not a copy.
      saveProgram(draft)
      navigate(`/programs/${draft.id}/overview`, { state: { toast: 'Schedule saved' } })
      return
    }
    if (!draft.title.trim()) {
      setActiveTab('Details')
      show('error', 'Add a program name before saving.')
      return
    }
    const toSave = { ...draft, status: 'published' as const }
    saveProgram(toSave)
    // Saving is the terminal commit: leave the builder for the program's
    // overview and hand off the confirmation toast to that page.
    navigate(`/programs/${toSave.id}/overview`, {
      state: { toast: id ? 'Program updated' : 'Program created' },
    })
  }

  return (
    <>
      <PageHeader
        title={scheduleOnly ? 'Edit schedule' : id ? 'Edit program' : 'Create program'}
        tabs={scheduleOnly ? [] : TABS}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        primaryAction={
          activeTab === 'Courses' && !scheduleOnly ? (
            <Button
              hierarchy="tertiary"
              icon={<Add size={20} color="currentColor" variant="Linear" />}
              onClick={() => setPickerOpen(true)}
            >
              Add Courses
            </Button>
          ) : undefined
        }
        hideSecondary
        primaryLabel={scheduleOnly ? 'Save Schedule' : id ? 'Update Program' : 'Create Program'}
        primaryIcon={id ? undefined : <Add size={20} color="currentColor" variant="Linear" />}
        onPrimary={() => handleSave()}
        /* Always pressable: saving without a name explains itself (error toast, back to
           Details) instead of sitting disabled with no reason. */
        primaryDisabled={false}
        onClose={() => navigate(scheduleOnly ? `/programs/${draft.id}/overview` : '/programs')}
      />

      <div className={`app-content-area cpd-content-area${pickerOpen ? ' cpd-content-area--with-picker' : ''}`}>
        <main className="main-content">
          {/* ── Details ── */}
          {activeTab === 'Details' && (
            <div className="pb-details">
              <div
                className="pb-banner"
                style={{ backgroundImage: `url(${draft.image || defaultBanner})` }}
              >
                <div className="pb-banner__overlay" aria-hidden="true" />
                <button
                  type="button"
                  className="pb-banner__btn"
                  onClick={() => setImageModalOpen(true)}
                >
                  <GalleryAdd size={20} color="var(--neutral-0)" variant="Linear" />
                  <span className="pb-banner__btn-label">{draft.image ? 'Change Thumbnail' : 'Add Thumbnail'}</span>
                </button>
              </div>

              {/* Inline input (input.md), size L. */}
              <InputInline
                size="H1"
                title={draft.title}
                onTitleChange={(title) => setDraft((d) => ({ ...d, title }))}
                titlePlaceholder="Add program title"
                titleAriaLabel="Program title"
                description={draft.description}
                onDescriptionChange={(description) => setDraft((d) => ({ ...d, description }))}
                descriptionPlaceholder="Add a description to your program"
                descriptionAriaLabel="Program description"
              />

              <div className="pb-details__footer">
                <button type="button" className="pb-next-btn" onClick={() => setActiveTab('Courses')}>
                  Next
                </button>
              </div>
            </div>
          )}

          {/* ── Courses ── */}
          {activeTab === 'Courses' && (
            <div className={`pb-panel ${draft.steps.length === 0 ? 'pb-panel--full' : 'pb-panel--courses'}`}>
              <div className="pb-section">
                {scheduleOnly && (
                  <Alert
                    icon
                    className="pb-locked-note"
                    title={draft.title}
                    message="5Mins keeps this program up to date, so its courses and activities can't be changed. Set when each one opens and when it is due."
                  />
                )}
                {draft.steps.length === 0 ? (
                  <div className="pb-empty">
                    <img className="pb-empty__art" src={emptyCoursesPlus} alt="" aria-hidden="true" />
                    <p className="pb-empty__title">Add courses to your program</p>
                    <button className="pb-empty__cta" onClick={() => setPickerOpen(true)}>
                      <Add size={20} color="currentColor" variant="Linear" />
                      Add Courses
                    </button>
                  </div>
                ) : (
                  <CourseOutline
                    steps={draft.steps}
                    onReorder={reorder}
                    onRemove={removeStep}
                    onPatch={patchStep}
                    onAddCourse={() => setPickerOpen(true)}
                    locked={scheduleOnly}
                    onEditActivity={(step) => setActivityTarget({ mode: 'edit', step })}
                    onAddActivity={(type) => setActivityTarget({ mode: 'new', type })}
                  />
                )}
              </div>
            </div>
          )}

          {/* ── Settings ── */}
          {activeTab === 'Settings' && (
            <div className="pb-panel">
              <div className="pb-settings">
                <h2 className="pb-settings__title">Program completion</h2>
                <div className="pb-setting-card">
                  <Checkbox
                    ariaLabel="Certificate"
                    checked={draft.certificate.enabled}
                    onChange={() =>
                      setDraft((d) => ({ ...d, certificate: { ...d.certificate, enabled: !d.certificate.enabled } }))
                    }
                  />
                  <div className="pb-setting-body">
                    <p className="pb-setting-name">Certificate</p>
                    <p className="pb-setting-desc">
                      Add a certificate for completion.{' '}
                      <span className="pb-setting-link ui-disabled" aria-disabled="true">
                        Read
                      </span>{' '}
                      how certification works.
                    </p>
                    {/* DES-374: what earns the certificate. Shown only while it is on. */}
                    {draft.certificate.enabled && (
                      <div className="pb-cert-rule" role="radiogroup" aria-label="Learners earn the certificate when they">
                        <p className="pb-cert-rule__label">Learners earn the certificate when they</p>
                        <Radio
                          name="pb-cert-rule"
                          label="Complete every course and activity"
                          checked={draft.certificate.rule !== 'pass-score'}
                          onChange={() =>
                            setDraft((d) => ({ ...d, certificate: { ...d.certificate, rule: 'completion' } }))
                          }
                        />
                        <Radio
                          name="pb-cert-rule"
                          label="Complete every course and reach a pass score on each situational test"
                          checked={draft.certificate.rule === 'pass-score'}
                          onChange={() =>
                            setDraft((d) => ({
                              ...d,
                              certificate: {
                                ...d.certificate,
                                rule: 'pass-score',
                                passScore: d.certificate.passScore ?? DEFAULT_PASS_SCORE,
                              },
                            }))
                          }
                        />
                        {draft.certificate.rule === 'pass-score' && (
                          <InputInteger
                            className="pb-cert-rule__score"
                            label="Pass score is"
                            value={draft.certificate.passScore ?? DEFAULT_PASS_SCORE}
                            onChange={(passScore) =>
                              setDraft((d) => ({ ...d, certificate: { ...d.certificate, passScore } }))
                            }
                            min={1}
                            max={100}
                            suffix="%"
                          />
                        )}
                        <p className="pb-cert-rule__summary">{certificateRuleText(draft.certificate)}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      <CoursePickerDrawer
        open={pickerOpen}
        existingCourseIds={existingCourseIds}
        onAdd={addCourseFromCatalog}
        onRemove={removeCourseFromProgram}
        onClose={() => setPickerOpen(false)}
      />

      <ActivityEditorDrawer target={activityTarget} onClose={() => setActivityTarget(null)} onSave={saveActivity} />

      <AddImageModal
        open={imageModalOpen}
        onClose={() => setImageModalOpen(false)}
        onSelect={(url) => {
          setDraft((d) => ({ ...d, image: url }))
          setImageModalOpen(false)
        }}
        showSuggest={false}
      />

      <ToastContainer toasts={toasts} />
    </>
  )
}

export default ProgramBuilder
