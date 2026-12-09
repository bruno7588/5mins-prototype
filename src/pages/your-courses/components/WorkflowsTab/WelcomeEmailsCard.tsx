import { useState } from 'react'
import { Edit2 } from 'iconsax-react'
import Button from '@/components/Button/Button'
import Badge from '@/components/Badge/Badge'
import Collapse from '@/components/Collapse/Collapse'
import Toggle from '@/components/Toggle/Toggle'
import ToastContainer, { useToast } from '@/components/Toast/Toast'
import EmailEditorModal, { type EmailEditorTarget } from './email/EmailEditorModal'
import {
  INVITE_DEFAULT,
  INVITE_REMINDER_DAYS,
  ORG_NAME,
  WELCOME_DEFAULT,
  inviteReminderDefault,
  type EmailText,
  type InviteReminderDay,
} from './email/emailContent'

export interface JoinEmail extends EmailText {
  custom: boolean
  /** Invite reminders only: false when the admin turned this reminder off. */
  on?: boolean
}

export type JoinEmailKey = 'invite' | 'inviteReminder3' | 'inviteReminder5' | 'inviteReminder7' | 'welcome'
export type JoinEmails = Record<JoinEmailKey, JoinEmail>

const reminderKey = (day: InviteReminderDay) => `inviteReminder${day}` as JoinEmailKey

/** Text each email starts from, and returns to on Reset. Each invite reminder has its
    own 5Mins text (DES-380). */
export const JOIN_DEFAULTS: Record<JoinEmailKey, EmailText> = {
  invite: INVITE_DEFAULT,
  inviteReminder3: inviteReminderDefault(3),
  inviteReminder5: inviteReminderDefault(5),
  inviteReminder7: inviteReminderDefault(7),
  welcome: WELCOME_DEFAULT,
}

interface EmailRow {
  key: JoinEmailKey
  title: string
  sub: string
  name: string
  /** Invite reminders only: the fixed day. These rows have an on/off switch, like course reminders. */
  day?: InviteReminderDay
  editor: Omit<EmailEditorTarget, 'initial' | 'customised' | 'days'>
}

const reminderRow = (day: InviteReminderDay): EmailRow => {
  const sent = `Sent ${day} days after the invite if the account isn't active yet`
  return {
    key: reminderKey(day),
    title: `${day}-day invite reminder`,
    sub: sent,
    name: `${day}-day invite reminder`,
    day,
    editor: {
      type: 'inviteReminder',
      title: `Edit ${day}-day invite reminder`,
      name: `${day}-day invite reminder`,
      when: `If the account isn't active ${day} days after the invite, this reminder is sent. You can't change the day.`,
      canReset: true,
      saveLabel: 'Save',
    },
  }
}

/* In the order people get them: invitation, the 3, 5 and 7-day reminders, welcome. */
const EMAILS: EmailRow[] = [
  {
    key: 'invite',
    title: 'Invitation email',
    sub: 'Sent when someone is invited',
    name: 'invitation email',
    editor: {
      type: 'invite',
      title: 'Edit invitation email',
      name: 'invitation email',
      when: `Sent when someone is invited to ${ORG_NAME}, and again if an admin resends the invite.`,
      canReset: true,
      saveLabel: 'Save',
    },
  },
  ...INVITE_REMINDER_DAYS.map(reminderRow),
  {
    key: 'welcome',
    title: 'Welcome email',
    sub: 'Sent when someone activates their account',
    name: 'welcome email',
    editor: {
      type: 'welcome',
      title: 'Edit welcome email',
      name: 'welcome email',
      when: 'Your email goes to everyone who joins, including managers and people without the app.',
      canReset: true,
      saveLabel: 'Save',
    },
  },
]

const sentence = (s: string) => s[0].toUpperCase() + s.slice(1)

interface Props {
  emails: JoinEmails
  onChange: (key: JoinEmailKey, email: JoinEmail) => void
}

/* Welcome emails (DES-348 1.1, 2.1; DES-380): the emails people get when they're
   invited and once they've joined. Each invite reminder has its own text and an on/off
   switch, like course reminders; the days are fixed. The invitation and welcome emails
   have no switch. */
function WelcomeEmailsCard({ emails, onChange }: Props) {
  const [editing, setEditing] = useState<JoinEmailKey | null>(null)
  const { toasts, show: showToast } = useToast()
  const current = EMAILS.find((e) => e.key === editing)
  const allRemindersOff = INVITE_REMINDER_DAYS.every((d) => emails[reminderKey(d)].on === false)

  const toggleReminder = (key: JoinEmailKey) => {
    const on = emails[key].on !== false
    onChange(key, { ...emails[key], on: !on })
    showToast('success', on ? 'Reminder paused' : 'Reminder resumed')
  }

  return (
    <article className="workflow-card">
      <header className="workflow-card__header">
        <div className="workflow-card__headline">
          <h3 className="workflow-card__title">Welcome emails</h3>
          <p className="workflow-card__desc">Edit the emails people get when they're invited and once they've joined.</p>
        </div>
      </header>

      {/* Three groups: the invitation, the invite reminders under a label with their
          rule (like "Your reminders" in course reminders), then the welcome email. */}
      <ul className="workflow-card__rules">
        {[
          EMAILS.filter((e) => e.key === 'invite'),
          EMAILS.filter((e) => e.day),
          EMAILS.filter((e) => e.key === 'welcome'),
        ].map((group) => (
        <li key={group[0].key} className="course-reminders-group">
          {group[0].day && (
            <div className="course-reminders-group__header">
              <span className="course-reminders-group__title">Sent only if the account is still inactive</span>
            </div>
          )}
          <div className="course-reminders-group__body">
            {group.map((e) => {
              const paused = !!e.day && emails[e.key].on === false
              return (
                <div key={e.key} className={`course-reminders-row${paused ? ' course-reminders-row--paused' : ''}`}>
                  {e.day ? (
                    // Invite reminders read like the course reminder rows.
                    <>
                      <span className="course-reminders-row__text">Invite reminder</span>
                      <Badge type="informative" label={`${e.day} days`} className="course-reminders-row__badge" />
                      <span className="course-reminders-row__text">
                        after the invitation email
                        {emails[e.key].custom && <span className="course-reminders-row__edited"> (edited)</span>}
                      </span>
                    </>
                  ) : (
                    <div className="welcome-row__text">
                      <span className="course-reminders-row__text">
                        {e.title}
                        {emails[e.key].custom && <span className="course-reminders-row__edited"> (edited)</span>}
                      </span>
                      <span className="welcome-row__sub">{e.sub}</span>
                    </div>
                  )}
                  <span className="course-reminders-row__actions">
                    <Button
                      hierarchy="text-2"
                      icon={<Edit2 size={20} color="currentColor" variant="Linear" />}
                      onClick={() => setEditing(e.key)}
                      aria-label={`Edit ${e.name}`}
                    >
                      Edit
                    </Button>
                    {e.day && (
                      <Toggle
                        checked={!paused}
                        onChange={() => toggleReminder(e.key)}
                        aria-label={paused ? `Resume ${e.name}` : `Pause ${e.name}`}
                      />
                    )}
                  </span>
                </div>
              )
            })}
          </div>
        </li>
        ))}
      </ul>

      <Collapse open={allRemindersOff}>
        <p className="welcome-emails__all-off">No invite reminders are sent. Invited people get only the invitation email.</p>
      </Collapse>

      {current && (
        <EmailEditorModal
          key={current.key}
          target={{
            ...current.editor,
            days: 7,
            initial: { subject: emails[current.key].subject, body: emails[current.key].body },
            customised: emails[current.key].custom,
          }}
          onClose={() => setEditing(null)}
          onSave={(text) => {
            onChange(current.key, { ...emails[current.key], ...text, custom: true })
            showToast('success', `${sentence(current.name)} updated`)
            setEditing(null)
          }}
          onReset={() => {
            onChange(current.key, { ...emails[current.key], ...JOIN_DEFAULTS[current.key], custom: false })
            showToast('success', `${sentence(current.name)} reset to default`)
            setEditing(null)
          }}
        />
      )}

      <ToastContainer toasts={toasts} />
    </article>
  )
}

export default WelcomeEmailsCard
