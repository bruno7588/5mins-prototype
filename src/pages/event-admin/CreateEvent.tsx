import { useMemo, useState, type CSSProperties } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import CloseButton from '@/components/CloseButton/CloseButton'
import InputInline from '@/components/InputInline/InputInline'
import InputField from '@/components/InputField/InputField'
import Radio from '@/components/Radio/Radio'
import Alert from '@/components/Alert/Alert'
import Button from '@/components/Button/Button'
import Tooltip from '@/components/Tooltip/Tooltip'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Trash } from 'iconsax-react'
import {
  DEFAULT_EVENT_THEME,
  createEvent,
  duplicateEvent,
  makeId,
  overlaps,
  useEventsState,
  type EventKind,
  type EventSession,
} from '@/data/events'
import SessionFields, { draftFromSession, emptySessionDraft, providerGap, sessionValues, type SessionDraft } from './SessionFields'
import ThemeField from './ThemeField'
import { useThumbnailAccents } from '@/hooks/thumbnailAccents'
import { themeWash } from './EventBits'
import './EventAdmin.css'

const TYPE_OPTIONS: { key: EventKind; title: string; description: string }[] = [
  {
    key: 'standalone',
    title: 'Standalone event',
    description: 'Independent training session, where you can invite specific users to attend',
  },
  {
    key: 'course',
    title: 'Course event',
    description: 'Linked to a course. Learners are added automatically through course enrolment.',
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
  const [theme, setTheme] = useState(draft?.themeImage ?? DEFAULT_EVENT_THEME)
  // Page wash from the theme image: its darkest to its lightest main colour, at 8% (Figma 10113:219619).
  const accents = useThumbnailAccents(theme)

  const many = sessions.length > 1
  const label = (i: number) => `Session ${i + 1}`
  const setSession = (i: number, value: SessionDraft) => setSessions((list) => list.map((s, j) => (j === i ? { ...s, value } : s)))
  const removeSession = (i: number) => setSessions((list) => list.filter((_, j) => j !== i))

  // Each session that clashes with an earlier one, as in the session drawer.
  const clashes = useMemo(() => {
    const probe = (v: SessionDraft, i: number) => ({ ...v, id: String(i), name: label(i) }) as EventSession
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
      const provider = providerGap(value)
      if (provider === 'missing') return `Select a provider${where}.`
      if (provider === 'archived') return `Select another provider${where}.`
      if (clashes[i] >= 0) return `${label(i)} overlaps with ${label(clashes[i])}.`
    }
    return null
  })()
  const ready = gap === null

  const create = () => {
    if (!ready) return
    const id = createEvent({
      title: title.trim(),
      description: description.trim(),
      delivery: online ? 'online' : 'in_person',
      kind: online ? 'standalone' : kind,
      themeImage: theme,
      passcode: online && passcode.trim() ? passcode.trim() : undefined,
      courseIds: draft && kind === 'course' ? draft.courseIds : undefined,
      sessions: sessions.map(({ value }, i) => ({ ...sessionValues(value, online), id: makeId('s'), name: label(i) })),
    })
    navigate(`/manage/events/${id}`, { replace: true })
  }

  return (
    <div className="eva-create" style={accents ? ({ '--eva-create-wash': themeWash(accents, '112.73deg') } as CSSProperties) : undefined}>
      <div className="eva-create__close">
        <CloseButton variant="fullscreen" ariaLabel="Close" onClick={() => navigate('/manage/events')} />
      </div>
      <div className="eva-create__column">
        {draft && (
          <Alert type="Callout" icon title={`Copied from ${draft.copiedFrom.title}`} message="Select a date and a start time for each session." />
        )}
        <InputInline
          size="L"
          title={title}
          onTitleChange={setTitle}
          titlePlaceholder="Add an event name"
          titleAriaLabel="Event name"
          description={description}
          onDescriptionChange={setDescription}
          descriptionPlaceholder="Add a description to your event"
          descriptionAriaLabel="Event description"
        />

        <section className="eva-create__section" aria-labelledby="eva-session-h">
          <h3 id="eva-session-h" className="eva-section-title">
            Session details
          </h3>
          {draft ? (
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
                    startError={clashes[i] >= 0 ? `This overlaps with ${label(clashes[i])}` : undefined}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          ) : (
            <SessionFields value={sessions[0].value} onChange={(v) => setSession(0, v)} online={online} />
          )}
          {online && (
            <InputField
              label="Passcode (optional)"
              placeholder="Add code..."
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
            />
          )}
        </section>

        {!online && (
          <section className="eva-create__section" aria-labelledby="eva-type-h">
            <h3 id="eva-type-h" className="eva-section-title">
              Event type
            </h3>
            <div className="eva-type-grid" role="radiogroup" aria-labelledby="eva-type-h">
              {TYPE_OPTIONS.map((o) => (
                <label key={o.key} className={`eva-type-card${kind === o.key ? ' eva-type-card--selected' : ''}`}>
                  <Radio name="event-type" checked={kind === o.key} onChange={() => setKind(o.key)} />
                  <span className="eva-type-card__text">
                    <span className="eva-type-card__title">{o.title}</span>
                    <span className="eva-type-card__desc">{o.description}</span>
                  </span>
                </label>
              ))}
            </div>
          </section>
        )}

        <ThemeField value={theme} onChange={setTheme} />

        {!online && kind === 'course' && (
          <Alert
            type="Alert"
            message="This is a course event. Learners will be automatically enrolled when they join courses that include this event."
          />
        )}

        <Tooltip icon={false} text={gap ?? ''} position="Top" disabled={ready} className="eva-create__cta">
          <Button disabled={!ready} onClick={create}>
            {kind === 'course' && !online ? 'Create Course Event' : 'Create Event'}
          </Button>
        </Tooltip>
      </div>
    </div>
  )
}

export default CreateEvent
