import { useId, useState } from 'react'
import { Add, Clock, Global } from 'iconsax-react'
import Collapse from '@/components/Collapse/Collapse'
import DatePickerField from '@/components/DatePickerField/DatePickerField'
import Dropdown from '@/components/Dropdown/Dropdown'
import InputField from '@/components/InputField/InputField'
import InputInteger from '@/components/InputInteger/InputInteger'
import Radio from '@/components/Radio/Radio'
import { isoDay, type DurationUnit, type EventSession } from '@/data/events'
import { providerById, useExternalTraining } from '@/data/externalTraining'
import { DEFAULT_TIME_ZONE, TIME_ZONES, userTimeZone } from '@/data/timezones'
import ProviderModal from '@/pages/account/components/ExternalTraining/ProviderModal'

const TIME_ZONE_OPTIONS = TIME_ZONES.map((tz) => ({ value: tz, label: tz }))

const DELIVERED_BY_OPTIONS = [
  { key: 'internal', external: false, title: 'Internal', description: 'Run by your own team.' },
  {
    key: 'external',
    external: true,
    title: 'External provider',
    description: 'Run by an outside training provider, on site or off site.',
  },
]

/** `external` is form state only: External provider selected, with or without a provider yet.
    `inviteSentTo` is set by the store when it sends the invite, never by the form. */
export type SessionDraft = Omit<EventSession, 'id' | 'name' | 'inviteSentTo'> & { external?: boolean }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Instructor (DES-377): an email needs a name, and must look like an address. Format check only. */
export function instructorGap(d: SessionDraft): 'name' | 'email' | null {
  const email = d.instructorEmail?.trim() ?? ''
  if (!email) return null
  if (!(d.instructor ?? '').trim()) return 'name'
  return EMAIL_RE.test(email) ? null : 'email'
}

/** Delivered by (DES-379): what still stops this session from saving, if anything. */
export function providerGap(d: SessionDraft, savedProviderId?: string): 'missing' | 'archived' | null {
  if (!d.external) return null
  if (!d.providerId) return 'missing'
  // An existing session keeps its archived provider; only a new choice must be active.
  if (d.providerId === savedProviderId) return null
  return providerById(d.providerId)?.archived ? 'archived' : null
}

/** The draft as a saved session: trimmed text, and a provider only when External is selected. */
export function sessionValues({ external, providerId, ...rest }: SessionDraft, online: boolean): Omit<EventSession, 'id' | 'name'> {
  return {
    ...rest,
    location: online ? undefined : rest.location?.trim(),
    // In person and online sessions both have an instructor (DES-377).
    instructor: rest.instructor?.trim() || undefined,
    instructorEmail: rest.instructorEmail?.trim() || undefined,
    providerId: external && providerId ? providerId : undefined,
  }
}

export const emptySessionDraft = (): SessionDraft => ({
  date: isoDay(new Date()),
  start: '12:00',
  duration: 60,
  unit: 'mins',
  timezone: DEFAULT_TIME_ZONE,
  location: '',
  instructor: '',
  instructorEmail: '',
  external: false,
})

/** Add Session: today at the next half hour, in the user's time zone, for 30 mins.
    Location and instructor start empty. */
export const addSessionDraft = (): SessionDraft => {
  const now = new Date()
  const mins = Math.ceil((now.getHours() * 60 + now.getMinutes()) / 30) * 30
  // Past 23:30 the next half hour is tomorrow at 00:00.
  const day = new Date(now)
  if (mins >= 24 * 60) day.setDate(day.getDate() + 1)
  const m = mins % (24 * 60)
  return {
    ...emptySessionDraft(),
    date: isoDay(day),
    start: `${pad(Math.floor(m / 60))}:${pad(m % 60)}`,
    duration: 30,
    timezone: userTimeZone(),
  }
}

export const draftFromSession = ({
  id: _id,
  name: _name,
  inviteSentTo: _sent,
  ...rest
}: Omit<EventSession, 'id' | 'name'> & { id?: string; name?: string }): SessionDraft => ({
  ...rest,
  location: rest.location ?? '',
  instructor: rest.instructor ?? '',
  instructorEmail: rest.instructorEmail ?? '',
  external: !!rest.providerId,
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
  /** Online sessions have no location. */
  online?: boolean
  /** Error under Start, e.g. "This overlaps with Session 1". */
  startError?: string
  /** Error under Date, e.g. "Select a date." on a duplicate. */
  dateError?: string
  /** Editing a saved session: its provider stays valid even if it is archived now. */
  savedProviderId?: string
}

/** Date, start, duration, time zone, location, instructor and Delivered by for one session. */
function SessionFields({ value, onChange, online = false, startError, dateError, savedProviderId }: Props) {
  const set = <K extends keyof SessionDraft>(key: K, v: SessionDraft[K]) => onChange({ ...value, [key]: v })
  const radioName = useId()
  const { providers } = useExternalTraining()
  const [providerModal, setProviderModal] = useState(false)
  // Add Provider starts with the text typed in the provider search.
  const [providerQuery, setProviderQuery] = useState('')
  // Instructor errors show once the email field loses focus (AC 3, 4).
  const [emailTouched, setEmailTouched] = useState(false)
  const instructor = emailTouched ? instructorGap(value) : null
  // Archived providers are not offered for a new choice (DEV-4740). A saved session keeps
  // its archived provider, shown as an option so the field still reads its name.
  const current = value.providerId ? providerById(value.providerId) : undefined
  const keepArchived = !!current?.archived && current.id === savedProviderId
  const providerOptions = providers
    .filter((p) => !p.archived || (keepArchived && p.id === current?.id))
    .map((p) => ({ value: p.id, label: p.name, suffix: p.archived ? '(archived)' : undefined }))
  return (
    <div className="eva-session-grid">
      <div className="input-field">
        <span className="input-field__label">Date</span>
        <DatePickerField
          value={value.date}
          onChange={(iso) => set('date', iso)}
          ariaLabel="Date"
          minDate={isoDay(new Date())}
          error={dateError}
        />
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
          <InputInteger value={value.duration || null} onChange={(n) => set('duration', n)} min={1} max={999} ariaLabel="Duration" />
          <Dropdown options={UNIT_OPTIONS} value={value.unit} onChange={(v) => set('unit', v as DurationUnit)} className="eva-duration__unit" />
        </div>
      </div>
      <Dropdown
        label="Time zone"
        options={TIME_ZONE_OPTIONS}
        value={value.timezone}
        onChange={(tz) => set('timezone', tz)}
        searchable
        searchPlaceholder="Search time zones"
        emptyText={(q) => `No time zones match "${q}"`}
        iconLeft={<Global size={20} color="currentColor" variant="Linear" />}
      />
      {!online && (
        <InputField
          className="eva-session-grid__full"
          label="Location"
          placeholder="Specify the location"
          value={value.location ?? ''}
          onChange={(e) => set('location', e.target.value)}
        />
      )}
      {/* DES-377: name and email side by side, in person and online. */}
      <InputField
        // The name is necessary once an email is entered, so it stops saying "(optional)".
        label={(value.instructorEmail ?? '').trim() ? 'Instructor name' : <>Instructor name <span className="eva-optional">(optional)</span></>}
        placeholder="Add the instructor's name"
        value={value.instructor ?? ''}
        onChange={(e) => set('instructor', e.target.value)}
        validation={instructor === 'name' ? 'error' : 'none'}
        helperText={instructor === 'name' ? "Add the instructor's name to send the invite." : undefined}
      />
      <InputField
        type="email"
        label={<>Instructor email <span className="eva-optional">(optional)</span></>}
        placeholder="Add the instructor's email"
        value={value.instructorEmail ?? ''}
        onChange={(e) => set('instructorEmail', e.target.value)}
        onBlur={() => setEmailTouched(true)}
        validation={instructor === 'email' ? 'error' : 'none'}
        helperText={
          instructor === 'email'
            ? 'Enter an email address like name@company.com.'
            : 'The instructor gets an invite and all updates. They do not count as an attendee.'
        }
      />
      {/* Same UI and behaviour as Event type: two option cards, and the extra field
          expands below with Collapse when External provider is selected. */}
      <div className="input-field eva-delivered-by">
        <span className="input-field__label" id={`${radioName}-label`}>
          Delivered by
        </span>
        <div className="eva-type-grid" role="radiogroup" aria-labelledby={`${radioName}-label`}>
          {DELIVERED_BY_OPTIONS.map((o) => (
            <label key={o.key} className="eva-type-card">
              <Radio
                name={radioName}
                checked={!!value.external === o.external}
                onChange={() => onChange({ ...value, external: o.external })}
              />
              <span className="eva-type-card__text">
                <span className="eva-type-card__title">{o.title}</span>
                <span className="eva-type-card__desc">{o.description}</span>
              </span>
            </label>
          ))}
        </div>
      </div>
      <Collapse open={!!value.external} duration={0.1} className="eva-provider-collapse">
        <div className="eva-provider-collapse__inner">
            <Dropdown
              className="eva-provider"
              label="Provider"
              placeholder="Select a provider"
              searchable
              searchPlaceholder="Search approved providers"
              emptyText={(q) => `No approved providers match "${q}"`}
              options={providerOptions}
              value={current && (!current.archived || keepArchived) ? current.id : ''}
              onChange={(id) => set('providerId', id)}
              error={current?.archived && !keepArchived ? `${current.name} is archived. Select another provider.` : undefined}
              footerLink={{
                label: 'Add Provider',
                icon: <Add size={20} color="currentColor" variant="Linear" />,
                onClick: (q) => {
                  setProviderQuery(q.trim())
                  setProviderModal(true)
                },
              }}
            />
        </div>
      </Collapse>
      <ProviderModal
        open={providerModal}
        provider={null}
        initialName={providerQuery}
        onClose={() => setProviderModal(false)}
        onSaved={(p) => {
          setProviderModal(false)
          set('providerId', p.id)
        }}
      />
    </div>
  )
}

export default SessionFields
