import { useState } from 'react'
import { Add } from 'iconsax-react'
import Badge from '@/components/Badge/Badge'
import Button from '@/components/Button/Button'
import { CPD_MIN, CPD_STEP, cpdHoursFromDuration, isValidCpdHours, useCpdEnabled } from '@/data/cpd'
import Dropdown from '@/components/Dropdown/Dropdown'
import InputField from '@/components/InputField/InputField'
import InputInteger from '@/components/InputInteger/InputInteger'
import Radio from '@/components/Radio/Radio'
import SideDrawer from '@/components/SideDrawer/SideDrawer'
import {
  duplicateCourse,
  newId,
  durationLabel,
  saveCourse,
  useExternalTraining,
  type DurationUnit,
  type ExternalCourse,
} from '@/data/externalTraining'
import ProviderModal from './ProviderModal'

const UNIT_OPTIONS = [
  { value: 'minutes', label: 'Minutes' },
  { value: 'hours', label: 'Hours' },
  { value: 'days', label: 'Days' },
]

interface Props {
  /** Set false to close; the drawer plays its exit, so keep it mounted. */
  open: boolean
  /** null = Add Course. */
  course: ExternalCourse | null
  /** Pre-fill the name (Add Course to Approved List from the recording drawer). */
  initialName?: string
  onClose: () => void
  onSaved: (name: string, isNew: boolean, course: ExternalCourse) => void
}

/* Add / Edit Course (PRD 1.5). 720px side drawer on the shared SideDrawer. */
function CourseDrawer({ open, course, initialName = '', onClose, onSaved }: Props) {
  const { providers, records } = useExternalTraining()
  const [providerModal, setProviderModal] = useState(false)

  const [name, setName] = useState(course?.name ?? initialName)
  const [providerIds, setProviderIds] = useState<string[]>(course?.providerIds ?? [])
  const [duration, setDuration] = useState(course?.duration.value ?? 0)
  const [unit, setUnit] = useState<DurationUnit>(course?.duration.unit ?? 'hours')
  // A new course starts on No expiry; the admin opts in to an expiry period.
  const [retrains, setRetrains] = useState(course ? course.retrainingMonths != null : false)
  const [months, setMonths] = useState(course?.retrainingMonths ?? 12)
  const [otherNames, setOtherNames] = useState<string[]>(course?.otherNames ?? [])
  // DES-364 CPD hours, opt-in (Bruno, 2026-12-15). The "CPD hours" checkbox enables the
  // field. Hours fill in from the duration and follow a duration change until the
  // admin types in the field.
  // Minutes and hours fill the CPD hours, as on 5Mins courses. Days do not: the admin
  // enters the hours (Bruno, 2026-12-16).
  const fillCpd = (value: number, u: DurationUnit) => cpdHoursFromDuration(value, u) ?? 0
  const cpdEnabled = useCpdEnabled()
  const savedCpd = course?.cpdHours ?? null
  const [awardCpd, setAwardCpd] = useState(savedCpd != null)
  // Like Duration, the field never sits empty: no hours yet reads 0, with − disabled (Bruno, 2026-12-15).
  const [cpdHours, setCpdHours] = useState<number>(
    savedCpd ?? (course ? fillCpd(course.duration.value, course.duration.unit) : 0),
  )
  const [cpdTouched, setCpdTouched] = useState(savedCpd != null)
  const refillCpd = (value: number, u: DurationUnit) => {
    if (!cpdTouched) setCpdHours(fillCpd(value, u))
  }
  const [submitted, setSubmitted] = useState(false)

  const recordCount = course ? records.filter((r) => r.courseId === course.id).length : 0

  const providerOptions = providers
    .filter((p) => !p.archived || providerIds.includes(p.id))
    .map((p) => ({ value: p.id, label: p.name }))

  const dupe = name.trim() && providerIds.length ? duplicateCourse(name, providerIds, course?.id) : undefined
  const dupeProvider = dupe && providers.find((p) => dupe.providerIds.includes(p.id) && providerIds.includes(p.id))
  const errors = {
    name: !name.trim()
      ? 'Add a course name'
      : dupe
        ? `There's already a course called ${dupe.name} with ${dupeProvider?.name}.`
        : '',
    providers: providerIds.length ? '' : 'Add at least one provider',
    duration: duration > 0 ? '' : 'Add a duration',
    cpd: !awardCpd || isValidCpdHours(cpdHours) ? '' : 'Enter a number that is more than 0.',
  }
  const hasErrors = Object.values(errors).some(Boolean)

  const save = () => {
    setSubmitted(true)
    if (hasErrors) return
    const next: ExternalCourse = {
      id: course?.id ?? newId('c'),
      name: name.trim(),
      providerIds,
      duration: { value: duration, unit },
      retrainingMonths: retrains ? months : null,
      otherNames,
      archived: course?.archived ?? false,
      cpdHours: awardCpd ? cpdHours : null,
    }
    saveCourse(next)
    onSaved(next.name, !course, next)
  }

  const s = <T,>(v: T) => (submitted ? v : undefined)

  // Same duration helper as Course settings > Award CPD, on add and edit; only an error replaces it.
  // The edit subtitle already says changes apply to new records only (Bruno, 2026-12-15).
  const cpdHelper =
    (unit === 'days'
      ? cpdHours === 0 ? 'The duration is in days. Enter the CPD hours.' : undefined
      : cpdHoursFromDuration(duration, unit) != null
        ? `Suggested from the course duration (${durationLabel({ value: duration, unit })})${unit === 'minutes' ? ', to the nearest quarter hour' : ''}. You can change the hours.`
        : duration > 0 && cpdHours === 0 ? 'Enter the CPD hours for this course.' : undefined) ||
    undefined

  return (
    <>
      <SideDrawer
        open={open}
        onClose={onClose}
        title={course ? 'Edit course' : 'Add course'}
        subtitle={
          course && recordCount > 0
            ? `Changes apply to new records only. The ${recordCount} existing record${recordCount === 1 ? '' : 's'} keep their expiry dates.`
            : "Courses on the approved list can be recorded on people's profiles and in uploads."
        }
        footer={
          // Disabled until the required fields have a value (name, provider, duration) and while the
          // name is a duplicate, like the provider modal. Award CPD needs hours above 0 (Bruno, 2026-12-15).
          <Button disabled={!name.trim() || !providerIds.length || duration <= 0 || !!dupe || !!errors.cpd} onClick={save}>
            {course ? 'Save Changes' : 'Save Course'}
          </Button>
        }
      >
        <div className="aet-form">
          <InputField
            label="Course name"
            placeholder="For example, First Aid at Work"
            value={name}
            onChange={(e) => setName(e.target.value)}
            validation={s(errors.name) || dupe ? 'error' : 'none'}
            helperText={s(errors.name) || (dupe ? errors.name : undefined)}
          />

          <div className="aet-field">
            <Dropdown
              label="Providers"
              placeholder="Select providers"
              multiple
              searchable
              searchPlaceholder="Search providers"
              options={providerOptions}
              values={providerIds}
              onChangeValues={setProviderIds}
              error={s(errors.providers) || undefined}
              footerLink={{
                label: 'Add Provider',
                icon: <Add size={20} color="currentColor" variant="Linear" />,
                onClick: () => setProviderModal(true),
              }}
            />
            {providerIds.length > 0 && (
              <div className="aet-badges">
                {providerIds.map((id) => {
                  const label = providers.find((p) => p.id === id)?.name ?? ''
                  return (
                    <Badge
                      key={id}
                      type="informative"
                      label={label}
                      onDismiss={() => setProviderIds((ids) => ids.filter((x) => x !== id))}
                      dismissLabel={`Remove ${label}`}
                    />
                  )
                })}
              </div>
            )}
          </div>

          <div className="aet-field">
            <span className="aet-label">Duration</span>
            <div className="aet-row aet-duration-row">
              <InputInteger
                ariaLabel="Duration"
                value={duration}
                onChange={(v) => {
                  setDuration(v)
                  refillCpd(v, unit)
                }}
                min={0}
                validation={s(errors.duration) ? 'error' : 'none'}
                helperText={s(errors.duration) || undefined}
              />
              <Dropdown
                options={UNIT_OPTIONS}
                value={unit}
                onChange={(v) => {
                  setUnit(v as DurationUnit)
                  refillCpd(duration, v as DurationUnit)
                }}
                className="aet-unit"
              />
            </div>
          </div>

          {/* CPD hours show only while the tenant has CPD hours on. Mirror layout (Bruno, 2026-12-15):
              the same radio pair as Valid for, with the hours inline on Award. */}
          {cpdEnabled && (
            <div className="aet-field" role="radiogroup" aria-labelledby="aet-cpd-label">
              <span id="aet-cpd-label" className="aet-label">CPD hours</span>
              <Radio name="aet-cpd" label="No CPD hours" checked={!awardCpd} onChange={() => setAwardCpd(false)} />
              <div className="aet-row aet-row--center">
                <Radio
                  name="aet-cpd"
                  label="Award"
                  checked={awardCpd}
                  onChange={() => {
                    if (!cpdTouched) refillCpd(duration, unit)
                    setAwardCpd(true)
                  }}
                />
                <InputInteger
                  ariaLabel="CPD hours"
                  value={awardCpd ? cpdHours : 0}
                  disabled={!awardCpd}
                  onChange={(v) => {
                    setCpdHours(v)
                    setCpdTouched(true)
                  }}
                  min={CPD_MIN}
                  step={CPD_STEP}
                  unit="hours"
                />
              </div>
              {awardCpd && cpdHelper && <p className="aet-cpd-helper">{cpdHelper}</p>}
            </div>
          )}

          <div className="aet-field" role="radiogroup" aria-labelledby="aet-retraining-label">
            <span id="aet-retraining-label" className="aet-label">Valid for</span>
            <Radio name="aet-retraining" label="No expiry" checked={!retrains} onChange={() => setRetrains(false)} />
            <div className="aet-row aet-row--center">
              <Radio name="aet-retraining" label="Valid for" checked={retrains} onChange={() => setRetrains(true)} />
              <InputInteger
                ariaLabel="Valid for, in months"
                value={months}
                onChange={(v) => {
                  setMonths(v)
                  setRetrains(true)
                }}
                min={1}
                max={240}
                unit="months"
                disabled={!retrains}
              />
            </div>
          </div>

          {otherNames.length > 0 && (
            <div className="aet-field">
              <span className="aet-label">Also matches in uploads</span>
              <p className="aet-text">Names mapped to this course in a CSV upload.</p>
              <div className="aet-badges">
                {otherNames.map((n) => (
                  <Badge
                    key={n}
                    type="informative"
                    icon={false}
                    label={n}
                    onDismiss={() => setOtherNames((all) => all.filter((x) => x !== n))}
                    dismissLabel={`Remove ${n}`}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </SideDrawer>

      <ProviderModal
        open={providerModal}
        provider={null}
        onClose={() => setProviderModal(false)}
        onSaved={(p) => {
          setProviderModal(false)
          setProviderIds((ids) => [...ids, p.id])
        }}
      />
    </>
  )
}

export default CourseDrawer
