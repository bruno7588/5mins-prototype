import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import CloseButton from '@/components/CloseButton/CloseButton'
import InputInline from '@/components/InputInline/InputInline'
import InputField from '@/components/InputField/InputField'
import Radio from '@/components/Radio/Radio'
import Button from '@/components/Button/Button'
import Tooltip from '@/components/Tooltip/Tooltip'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Global, Lock, Trash } from 'iconsax-react'
import Dropdown from '@/components/Dropdown/Dropdown'
import Collapse from '@/components/Collapse/Collapse'
import {
  DEFAULT_EVENT_THEME,
  createEvent,
  duplicateEvent,
  makeId,
  overlaps,
  useEventsState,
  type EventAvailability,
  type EventKind,
  type EventSession,
} from '@/data/events'
import SessionFields, { draftFromSession, emptySessionDraft, instructorGap, providerGap, sessionValues, type SessionDraft } from './SessionFields'
import ThemeField from './ThemeField'
import { useThumbnailAccents } from '@/hooks/thumbnailAccents'
import { themeWash } from './EventBits'
import './EventAdmin.css'

const TYPE_OPTIONS: { key: EventKind; title: string; description: string }[] = [
  {
    key: 'standalone',
    title: 'Standalone event',
    description: 'Independent training session. Can be public or invite-only.',
  },
  {
    key: 'course',
    title: 'Course event',
    // Admins expected to pick a course here; the course builder is where the event joins a course (Divjot, 2026-12-10).
    description: 'Linked to a course. Add the event when you create or edit the course. Learners on the course join the event automatically.',
  },
]

const AVAILABILITY_OPTIONS = [
  {
    value: 'public',
    label: 'Public',
    description: 'All users in your organisation can discover and register for this event.',
    icon: <Global size={20} color="currentColor" variant="Linear" />,
  },
  {
    value: 'invite',
    label: 'Invite only',
    description: 'Only invited users can see this event on their workspace.',
    icon: <Lock size={20} color="currentColor" variant="Linear" />,
  },
]

/** Create In-Person / Online Event: a full-screen form (Figma 10113:201845, online 10113:217549). */
function CreateEvent() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const reduceMotion = useReducedMotion()
  const { events } = useEventsState()
  // Duplicate mode (DES-379): ?from=<event id> opens the form with that event copied.
  const fromId = params.get('from')
  const source = fromId ? events.find((e) => e.id === fromId && e.status === 'active') : undefined
  const [draft] = useState(() => (source ? duplicateEvent(source) : null))
  // Online or in person comes from the copied event, else from the page address.
  const online = draft ? draft.delivery === 'online' : params.get('type') === 'online'

  const [title, setTitle] = useState(draft?.title ?? '')
  const [description, setDescription] = useState(draft?.description ?? '')
  const [sessions, setSessions] = useState<{ key: string; value: SessionDraft }[]>(() =>
    (draft ? draft.sessions.map(draftFromSession) : [emptySessionDraft()]).map((value) => ({ key: makeId('k'), value })),
  )
  // Opened from a course's Add Events drawer: start as a course event.
  const [kind, setKind] = useState<EventKind>(draft?.kind ?? (params.get('kind') === 'course' ? 'course' : 'standalone'))
  const [passcode, setPasscode] = useState(draft?.passcode ?? '')
  const [availability, setAvailability] = useState<EventAvailability>(draft?.availability ?? 'invite')
  const [theme, setTheme] = useState(draft?.themeImage ?? DEFAULT_EVENT_THEME)
  // Page wash from the theme image: its darkest to its lightest main colour, at 8% (Figma 10113:219619).
  const accents = useThumbnailAccents(theme)

  const many = sessions.length > 1
  // One session: "Session details". Two or more: numbered, so each heading is different.
  const label = (i: number) => (many ? `Session ${i + 1}` : 'Session details')
  const setSession = (i: number, value: SessionDraft) => setSessions((list) => list.map((s, j) => (j === i ? { ...s, value } : s)))
  const removeSession = (i: number) => setSessions((list) => list.filter((_, j) => j !== i))

  // Each session that clashes with an earlier one, as in the session drawer.
  const clashes = useMemo(() => {
    const probe = (v: SessionDraft, i: number) => ({ ...v, id: String(i), name: `Session ${i + 1}` }) as EventSession
    return sessions.map(({ value }, i) =>
      value.date && value.start
        ? sessions.findIndex((o, j) => j < i && o.value.date && o.value.start && overlaps(probe(o.value, j), probe(value, i)))
        : -1,
    )
  }, [sessions])

  // The first thing still missing: shown in a tooltip on the disabled Create button.
  const gap = (() => {
    if (title.trim() === '') return 'Add an event name.'
    for (const [i, { value }] of sessions.entries()) {
      const where = many ? ` for ${label(i)}` : ''
      if (!value.date) return `Select a date${where}.`
      if (!value.start) return `Select a start time${where}.`
      if (!(value.duration > 0)) return `Add a duration${where}.`
      if (!online && (value.location ?? '').trim() === '') return `Add a location${where}.`
      const instructor = instructorGap(value)
      if (instructor === 'name') return `Add the instructor's name${where}.`
      if (instructor === 'email') return `Correct the instructor email${where}.`
      const provider = providerGap(value)
      if (provider === 'missing') return `Select a provider${where}.`
      if (provider === 'archived') return `Select another provider${where}.`
      if (clashes[i] >= 0) return `${label(i)} overlaps with ${label(clashes[i])}.`
    }
    return null
  })()
  const ready = gap === null

  /* Standalone events only. */
  const availabilityField = (
    <Dropdown
      label="Event availability"
      className="eva-availability"
      options={AVAILABILITY_OPTIONS}
      value={availability}
      onChange={(v) => setAvailability(v as EventAvailability)}
      iconLeft={AVAILABILITY_OPTIONS.find((o) => o.value === availability)?.icon}
      helperText="Choose who can see and register for this event."
    />
  )

  // A new event opens with the cursor in the event name (a duplicate already has one).
  const titleRef = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (!draft) titleRef.current?.focus()
  }, [draft])

  // One event per click: a double-click must not create two (test F3).
  const [creating, setCreating] = useState(false)
  const created = useRef(false)
  const create = () => {
    if (!ready || created.current) return
    created.current = true
    setCreating(true)
    const id = createEvent({
      title: title.trim(),
      description: description.trim(),
      delivery: online ? 'online' : 'in_person',
      kind,
      themeImage: theme,
      passcode: online && passcode.trim() ? passcode.trim() : undefined,
      availability: kind === 'standalone' ? availability : undefined,
      courseIds: draft && kind === 'course' ? draft.courseIds : undefined,
      sessions: sessions.map(({ value }, i) => ({ ...sessionValues(value, online), id: makeId('s'), name: `Session ${i + 1}` })),
    })
    navigate(`/manage/events/${id}`, { replace: true, state: { toast: 'New event created' } })
  }

  return (
    <div className="eva-create" style={accents ? ({ '--eva-create-wash': themeWash(accents, '112.73deg') } as CSSProperties) : undefined}>
      <div className="eva-create__close">
        <CloseButton variant="fullscreen" ariaLabel="Close" onClick={() => navigate(source ? `/manage/events/${source.id}` : '/manage/events')} />
      </div>
      <div className="eva-create__column">
        <InputInline
          size="H2"
          titleRef={titleRef}
          title={title}
          onTitleChange={setTitle}
          titlePlaceholder="Add an event name"
          titleAriaLabel="Event name"
          description={description}
          onDescriptionChange={setDescription}
          descriptionPlaceholder="Add a description to your event"
          descriptionAriaLabel="Event description"
        />

        {/* Create and duplicate: each session is a card with its own "Session N" title. */}
        <section className="eva-create__section" aria-label="Session details">
          <AnimatePresence mode="popLayout" initial={false}>
            {sessions.map(({ key, value }, i) => (
              <motion.div
                key={key}
                layout={!reduceMotion}
                className="eva-create__session"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: reduceMotion ? 1 : 0.98 }}
                transition={reduceMotion ? { duration: 0 } : { duration: 0.2, ease: [0.42, 0, 0.58, 1] }}
              >
                <div className="eva-create__session-head">
                  <h4 className="eva-create__session-title">{label(i)}</h4>
                  {many && (
                    <Tooltip icon={false} text="Delete session" position="Top">
                      <button
                        type="button"
                        className="eva-icon-btn eva-icon-btn--danger"
                        aria-label={`Delete ${label(i)}`}
                        onClick={() => removeSession(i)}
                      >
                        <Trash size={20} color="currentColor" variant="Linear" />
                      </button>
                    </Tooltip>
                  )}
                </div>
                <SessionFields
                  value={value}
                  onChange={(v) => setSession(i, v)}
                  online={online}
                  /* Duplicate: the date and start the admin must pick show in the error state. */
                  dateError={draft && !value.date ? 'Select a date.' : undefined}
                  startError={
                    clashes[i] >= 0
                      ? `This overlaps with ${label(clashes[i])}`
                      : draft && !value.start
                        ? 'Select a start time.'
                        : undefined
                  }
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </section>

        {/* Online events: the passcode is for the whole event, so it has its own card. */}
        {online && (
          <div className="eva-create__panel">
            <InputField
              className="eva-passcode"
              label={<>Passcode <span className="eva-optional">(optional)</span></>}
              placeholder="Add code..."
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
            />
          </div>
        )}

        {/* In person and online events both have an event type. */}
        <section className="eva-create__section eva-create__panel" aria-labelledby="eva-type-h">
          <h3 id="eva-type-h" className="eva-section-title">
            Event type
          </h3>
          <div className="eva-type-grid" role="radiogroup" aria-labelledby="eva-type-h">
            {TYPE_OPTIONS.map((o) => (
              <label key={o.key} className="eva-type-card">
                <Radio name="event-type" checked={kind === o.key} onChange={() => setKind(o.key)} />
                <span className="eva-type-card__text">
                  <span className="eva-type-card__title">{o.title}</span>
                  <span className="eva-type-card__desc">{o.description}</span>
                </span>
              </label>
            ))}
          </div>
          {/* Expands and collapses (Collapse) when the event type changes, never a jump cut. */}
          <Collapse open={kind === 'standalone'} duration={0.1} className="eva-availability-collapse">
            <div className="eva-availability-collapse__inner">{availabilityField}</div>
          </Collapse>
        </section>

        <ThemeField value={theme} onChange={setTheme} />

        <Tooltip icon={false} text={gap ?? ''} position="Top" disabled={ready} className="eva-create__cta">
          <Button size="lg" disabled={!ready} loading={creating} onClick={create}>
            {kind === 'course' ? 'Create Course Event' : 'Create Event'}
          </Button>
        </Tooltip>
      </div>
    </div>
  )
}

export default CreateEvent
