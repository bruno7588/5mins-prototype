import { Clock, Global } from 'iconsax-react'
import DatePickerField from '@/components/DatePickerField/DatePickerField'
import Dropdown from '@/components/Dropdown/Dropdown'
import InputField from '@/components/InputField/InputField'
import InputInteger from '@/components/InputInteger/InputInteger'
import { isoDay, type DurationUnit, type EventSession } from '@/data/events'

export type SessionDraft = Omit<EventSession, 'id' | 'name'>

export const emptySessionDraft = (): SessionDraft => ({
  date: isoDay(new Date()),
  start: '12:00',
  duration: 60,
  unit: 'mins',
  timezone: 'GMT',
  location: '',
  instructor: '',
})

export const draftFromSession = ({ id: _id, name: _name, ...rest }: EventSession): SessionDraft => ({
  ...rest,
  location: rest.location ?? '',
  instructor: rest.instructor ?? '',
})

const pad = (n: number) => String(n).padStart(2, '0')
/** Start times every 30 minutes (Figma 10113:202039). */
const START_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const v = `${pad(Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`
  return { value: v, label: v }
})
const UNIT_OPTIONS: { value: DurationUnit; label: string }[] = [
  { value: 'mins', label: 'mins' },
  { value: 'hours', label: 'hours' },
  { value: 'days', label: 'days' },
]

interface Props {
  value: SessionDraft
  onChange: (next: SessionDraft) => void
  /** Online sessions have no location or instructor. */
  online?: boolean
  /** Error under Start, e.g. "This overlaps with Session 1". */
  startError?: string
}

/** Date, start, duration, time zone, location and instructor for one session. */
function SessionFields({ value, onChange, online = false, startError }: Props) {
  const set = <K extends keyof SessionDraft>(key: K, v: SessionDraft[K]) => onChange({ ...value, [key]: v })
  return (
    <div className="eva-session-grid">
      <div className="input-field">
        <span className="input-field__label">Date</span>
        <DatePickerField value={value.date} onChange={(iso) => set('date', iso)} ariaLabel="Date" minDate={isoDay(new Date())} />
      </div>
      <Dropdown
        label="Start"
        options={START_OPTIONS}
        value={value.start}
        onChange={(v) => set('start', v)}
        iconLeft={<Clock size={20} color="currentColor" variant="Linear" />}
        error={startError}
      />
      <div className="input-field">
        <span className="input-field__label">Duration</span>
        <div className="eva-duration">
          <InputInteger value={value.duration} onChange={(n) => set('duration', n)} min={1} max={999} ariaLabel="Duration" />
          <Dropdown options={UNIT_OPTIONS} value={value.unit} onChange={(v) => set('unit', v as DurationUnit)} className="eva-duration__unit" />
        </div>
      </div>
      <Dropdown
        label="Time zone"
        options={[{ value: 'GMT', label: 'UTC GMT +00:00' }]}
        value={value.timezone}
        readOnly
        iconLeft={<Global size={20} color="currentColor" variant="Linear" />}
      />
      {!online && (
        <>
          <InputField
            label="Location"
            placeholder="Specify the location"
            value={value.location ?? ''}
            onChange={(e) => set('location', e.target.value)}
          />
          <InputField
            label="Instructor (optional)"
            placeholder="Add the instructor's name"
            value={value.instructor ?? ''}
            onChange={(e) => set('instructor', e.target.value)}
          />
        </>
      )}
    </div>
  )
}

export default SessionFields
