import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import SideDrawer from '@/components/SideDrawer/SideDrawer'
import Button from '@/components/Button/Button'
import { addSession, overlaps, updateSession, type EventItem, type EventSession } from '@/data/events'
import { useThumbnailAccents } from '@/hooks/thumbnailAccents'
import { themeWash } from './EventBits'
import SessionFields, { addSessionDraft, draftFromSession, emptySessionDraft, instructorGap, providerGap, sessionValues, type SessionDraft } from './SessionFields'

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

  // Add Session starts at today and the next half hour in the user's time zone, with
  // 30 mins, with location and instructor empty (Bruno, 2026-12-09).
  useEffect(() => {
    if (!open) return
    setDraft(session ? draftFromSession(session) : addSessionDraft())
  }, [open, session])

  const clash = useMemo(() => {
    const probe: EventSession = { ...draft, id: session?.id ?? 'probe', name: '' }
    return event.sessions.find((s) => s.id !== probe.id && overlaps(s, probe))
  }, [draft, event.sessions, session])

  const online = event.delivery === 'online'
  const ready = !!draft.date && draft.duration > 0 && (online || (draft.location ?? '').trim() !== '') && !clash && !providerGap(draft, session?.providerId) && !instructorGap(draft)

  const save = () => {
    if (!ready) return
    const clean = sessionValues(draft, online)
    if (session) {
      updateSession(event.id, session.id, clean)
      onSaved(`${session.name} updated`)
    } else {
      const created = addSession(event.id, clean)
      onSaved(`${created.name} successfully created`)
    }
  }

  // Same theme wash as the Edit Details drawer (8%), from the event's theme image.
  const accents = useThumbnailAccents(event.themeImage)
  const wash = accents ? ({ '--eva-drawer-wash': themeWash(accents, '140deg', 0.08) } as CSSProperties) : undefined

  return (
    // display: contents: the wrapper only passes the wash variable down to the drawer.
    <div className="eva-drawer-tint" style={wash}>
    <SideDrawer
      className="eva-edit-drawer"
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
        <SessionFields
          value={draft}
          onChange={setDraft}
          online={online}
          savedProviderId={session?.providerId}
          startError={clash ? `This overlaps with ${clash.name}` : undefined}
        />
      </div>
    </SideDrawer>
    </div>
  )
}

export default SessionDrawer
