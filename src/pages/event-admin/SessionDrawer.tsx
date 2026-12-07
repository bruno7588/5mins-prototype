import { useEffect, useMemo, useState } from 'react'
import SideDrawer from '@/components/SideDrawer/SideDrawer'
import Button from '@/components/Button/Button'
import { addSession, isoDay, overlaps, sortedSessions, updateSession, type EventItem, type EventSession } from '@/data/events'
import SessionFields, { draftFromSession, emptySessionDraft, type SessionDraft } from './SessionFields'

interface Props {
  open: boolean
  event: EventItem
  /** The session to edit; null adds a new one. */
  session: EventSession | null
  onClose: () => void
  onSaved: (message: string) => void
}

/** Add or edit one session (Figma 10113:204957, 10113:205304). */
function SessionDrawer({ open, event, session, onClose, onSaved }: Props) {
  const editing = !!session
  const [draft, setDraft] = useState<SessionDraft>(emptySessionDraft)

  // A new session starts as a copy of the last one (Figma pre-fills from the previous session).
  useEffect(() => {
    if (!open) return
    if (session) setDraft(draftFromSession(session))
    else {
      const ordered = sortedSessions(event)
      const last = ordered[ordered.length - 1]
      if (!last) setDraft(emptySessionDraft())
      else {
        // Same time and place, the day after, so the copy does not open on an overlap.
        const next = new Date(`${last.date}T00:00:00`)
        next.setDate(next.getDate() + 1)
        setDraft({ ...draftFromSession(last), date: isoDay(next) })
      }
    }
  }, [open, session, event])

  const clash = useMemo(() => {
    const probe: EventSession = { ...draft, id: session?.id ?? 'probe', name: '' }
    return event.sessions.find((s) => s.id !== probe.id && overlaps(s, probe))
  }, [draft, event.sessions, session])

  const online = event.delivery === 'online'
  const ready = !!draft.date && draft.duration > 0 && (online || (draft.location ?? '').trim() !== '') && !clash
  const nextName = `Session ${event.sessions.length + 1}`

  const save = () => {
    if (!ready) return
    const clean = { ...draft, location: draft.location?.trim(), instructor: draft.instructor?.trim() || undefined }
    if (session) {
      updateSession(event.id, session.id, clean)
      onSaved(`${session.name} updated`)
    } else {
      const created = addSession(event.id, clean)
      onSaved(`${created.name} successfully created`)
    }
  }

  return (
    <SideDrawer
      open={open}
      onClose={onClose}
      title={editing ? 'Edit session' : 'Add session'}
      subtitle={editing ? `You're editing ${session!.name} only. Event details remain unchanged.` : undefined}
      footer={
        <Button disabled={!ready} onClick={save}>
          {editing ? 'Update Session' : 'Add Session'}
        </Button>
      }
    >
      <div className="eva-drawer-form">
        {!editing && <h4 className="eva-drawer-sub">{nextName}</h4>}
        <SessionFields
          value={draft}
          onChange={setDraft}
          online={online}
          startError={clash ? `This overlaps with ${clash.name}` : undefined}
        />
      </div>
    </SideDrawer>
  )
}

export default SessionDrawer
