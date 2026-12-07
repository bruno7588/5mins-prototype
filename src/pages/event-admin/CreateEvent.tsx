import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import CloseButton from '@/components/CloseButton/CloseButton'
import InputInline from '@/components/InputInline/InputInline'
import InputField from '@/components/InputField/InputField'
import Radio from '@/components/Radio/Radio'
import Alert from '@/components/Alert/Alert'
import Button from '@/components/Button/Button'
import { DEFAULT_EVENT_THEME, createEvent, makeId, type EventKind } from '@/data/events'
import SessionFields, { emptySessionDraft, type SessionDraft } from './SessionFields'
import ThemeField from './ThemeField'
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
  const online = params.get('type') === 'online'

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [session, setSession] = useState<SessionDraft>(emptySessionDraft)
  // Opened from a course's Add Events drawer: start as a course event.
  const [kind, setKind] = useState<EventKind>(params.get('kind') === 'course' ? 'course' : 'standalone')
  const [passcode, setPasscode] = useState('')
  const [theme, setTheme] = useState(DEFAULT_EVENT_THEME)

  const ready =
    title.trim() !== '' && !!session.date && !!session.start && session.duration > 0 && (online || (session.location ?? '').trim() !== '')

  const create = () => {
    if (!ready) return
    const id = createEvent({
      title: title.trim(),
      description: description.trim(),
      delivery: online ? 'online' : 'in_person',
      kind: online ? 'standalone' : kind,
      themeImage: theme,
      passcode: online && passcode.trim() ? passcode.trim() : undefined,
      sessions: [
        {
          ...session,
          id: makeId('s'),
          name: 'Session 1',
          location: online ? undefined : session.location?.trim(),
          instructor: online ? undefined : session.instructor?.trim() || undefined,
        },
      ],
    })
    navigate(`/manage/events/${id}`, { replace: true })
  }

  return (
    <div className="eva-create">
      <div className="eva-create__close">
        <CloseButton variant="fullscreen" ariaLabel="Close" onClick={() => navigate('/manage/events')} />
      </div>
      <div className="eva-create__column">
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
          <SessionFields value={session} onChange={setSession} online={online} />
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

        <Button className="eva-create__cta" disabled={!ready} onClick={create}>
          {kind === 'course' && !online ? 'Create Course Event' : 'Create Event'}
        </Button>
      </div>
    </div>
  )
}

export default CreateEvent
