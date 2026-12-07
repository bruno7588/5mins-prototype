import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft } from 'iconsax-react'
import SideDrawer from '@/components/SideDrawer/SideDrawer'
import Button from '@/components/Button/Button'
import Radio from '@/components/Radio/Radio'
import Dropdown from '@/components/Dropdown/Dropdown'
import Avatar from '@/components/Avatar/Avatar'
import AvatarGroup from '@/components/AvatarGroup/AvatarGroup'
import { ARRIVE, arriveTransition } from '@/components/AIWorkingCard/arrive'
import PeoplePicker from '@/pages/your-courses/components/PeoplePicker/PeoplePicker'
import {
  eventInvites,
  eventPerson,
  inviteEmailTemplate,
  inviteLearners,
  sessionShortLabel,
  sortedSessions,
  useEventsState,
  type EventItem,
} from '@/data/events'

interface Props {
  open: boolean
  event: EventItem
  onClose: () => void
  onInvited: (count: number) => void
}

type Assign = 'choose' | 'specific'

/**
 * Invite people to your event (production update, Figma 10113:335689): pick people,
 * choose how they get a session, then check the invitation email.
 */
function InviteLearnersDrawer({ open, event, onClose, onInvited }: Props) {
  const state = useEventsState()
  const reduce = useReducedMotion()
  const [step, setStep] = useState<'people' | 'message'>('people')
  const [draftIds, setDraftIds] = useState<string[]>([])
  const [assign, setAssign] = useState<Assign>('choose')
  const [sessionId, setSessionId] = useState('')
  const [message, setMessage] = useState('')
  // A fresh picker each time the drawer opens.
  const [round, setRound] = useState(0)

  const sessions = sortedSessions(event)
  const multi = sessions.length > 1
  const invitedIds = useMemo(() => eventInvites(state, event.id).map((i) => i.personId), [state, event.id])

  useEffect(() => {
    if (!open) return
    setStep('people')
    setDraftIds([])
    setAssign('choose')
    setSessionId('')
    setRound((r) => r + 1)
  }, [open])

  const chosenSession = sessions.find((s) => s.id === sessionId)
  const needsSession = multi && assign === 'specific' && !sessionId
  const count = draftIds.length
  const plural = (n: number) => `${n} ${n === 1 ? 'Learner' : 'Learners'}`

  const toMessage = () => {
    setMessage(inviteEmailTemplate(event, multi && assign === 'specific' ? chosenSession : undefined))
    setStep('message')
  }

  const send = () => {
    // One session: everyone sits on it. Several: the chosen one, or none (learners pick).
    const target = multi ? (assign === 'specific' ? sessionId : null) : sessions[0]?.id ?? null
    const added = inviteLearners(event.id, draftIds, target)
    onInvited(added)
  }

  const shown = draftIds.slice(0, 3)

  const header = (
    <div className="eva-drawer-head">
      {step === 'message' && (
        <button type="button" className="eva-icon-btn" aria-label="Back to people" onClick={() => setStep('people')}>
          <ArrowLeft size={24} color="var(--text-primary)" variant="Linear" />
        </button>
      )}
      <h3 className="eva-drawer-head__title">Invite people to your event</h3>
    </div>
  )

  return (
    <SideDrawer
      size="wide"
      open={open}
      onClose={onClose}
      header={header}
      ariaLabel="Invite people to your event"
      footer={
        step === 'people' ? (
          <Button disabled={count === 0 || needsSession} onClick={toMessage}>
            {count === 0 ? 'Select Learners' : `Select ${plural(count)}`}
          </Button>
        ) : (
          <Button onClick={send}>Invite {plural(count)}</Button>
        )
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        {step === 'people' ? (
          <motion.div key="people" className="eva-invite" {...ARRIVE(reduce)} exit={{ opacity: 0 }} transition={arriveTransition(reduce)}>
            <PeoplePicker
              key={round}
              courseIds={[]}
              courseNames={{}}
              modes={['people', 'managers', 'teams', 'cohorts']}
              modeLabels={{ people: 'All People', managers: 'Team Managers' }}
              invitedIds={invitedIds}
              committedIds={draftIds}
              onCommit={() => undefined}
              onDraftChange={(_, ids) => setDraftIds(ids)}
              commitInFooter
            />

            {/* One session: no choice to make (Figma annotation: hide session assignment). */}
            {multi && (
              <fieldset className="eva-assign">
                <legend className="eva-assign__legend">Session assignment</legend>
                <Radio
                  name="session-assign"
                  label="Let learners choose their session"
                  checked={assign === 'choose'}
                  onChange={() => setAssign('choose')}
                />
                <Radio
                  name="session-assign"
                  label="Assign to a specific session"
                  checked={assign === 'specific'}
                  onChange={() => setAssign('specific')}
                />
                {assign === 'specific' && (
                  <div className="eva-assign__pick">
                    <Dropdown
                      options={sessions.map((s) => ({ value: s.id, label: s.name, description: sessionShortLabel(s) }))}
                      value={sessionId}
                      placeholder="Choose a session"
                      onChange={setSessionId}
                      helperText={sessionId ? undefined : 'Select a session to continue'}
                    />
                  </div>
                )}
              </fieldset>
            )}
          </motion.div>
        ) : (
          <motion.div key="message" className="eva-invite" {...ARRIVE(reduce)} exit={{ opacity: 0 }} transition={arriveTransition(reduce)}>
            <div className="eva-invite__banner" style={{ backgroundImage: `url(${event.themeImage})` }} aria-hidden="true" />
            <div className="eva-invite__count">
              <strong>
                {count} {count === 1 ? 'learner' : 'learners'} invited
              </strong>
              <AvatarGroup size={24} remaining={count - shown.length}>
                {shown.map((id) => (
                  <Avatar key={id} name={eventPerson(id).name} size={24} />
                ))}
              </AvatarGroup>
            </div>
            <label className="input-field">
              <span className="input-field__label">Email message</span>
              <textarea className="eva-textarea" rows={7} value={message} onChange={(e) => setMessage(e.target.value)} />
            </label>
          </motion.div>
        )}
      </AnimatePresence>
    </SideDrawer>
  )
}

export default InviteLearnersDrawer
