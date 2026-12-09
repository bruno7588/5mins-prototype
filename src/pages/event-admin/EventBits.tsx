import type { CSSProperties, ReactNode } from 'react'
import { Clock, Location, People, SmsNotification, Video } from 'iconsax-react'
import {
  MEETING_TOOL_LABEL,
  sessionTile,
  sessionTimeRange,
  type EventItem,
  type EventSession,
  type MeetingTool,
} from '@/data/events'
import Badge from '@/components/Badge/Badge'
import { rgba, useThumbnailAccents, type Rgb, type ThumbnailAccents } from '@/hooks/thumbnailAccents'

const luminance = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b

/** Wash from a theme image: its darker main colour to its lighter one, at 8% by default (Figma 10113:219619); session cards use 16%. */
export function themeWash({ primary, secondary }: ThumbnailAccents, angle: string, alpha = 0.08): string {
  const [dark, light] = luminance(primary) <= luminance(secondary) ? [primary, secondary] : [secondary, primary]
  return `linear-gradient(${angle}, ${rgba(dark, alpha)} 0%, ${rgba(light, alpha)} 100%)`
}

/** The month-and-day tile on a session card, on the event's theme image. */
export function DateTile({ session, image }: { session: EventSession; image: string }) {
  const { month, day } = sessionTile(session)
  return (
    <span className="eva-date-tile" style={{ backgroundImage: `url(${image})` }} aria-hidden="true">
      <span className="eva-date-tile__month">{month}</span>
      <span className="eva-date-tile__day">{day}</span>
    </span>
  )
}

/** "In-Person Event" / "Online Event" with its dots or video icon. */
export function EventTypeLabel({ event }: { event: EventItem }) {
  const Icon = event.delivery === 'online' ? Video : Location
  return (
    <span className="eva-type-label">
      <Icon size={16} color="var(--text-secondary)" variant="Linear" />
      {event.delivery === 'online' ? 'Online Event' : 'In-Person Event'}
    </span>
  )
}

interface SessionCardProps {
  event: EventItem
  session: EventSession
  learners: number
  meetingTool: MeetingTool | null
  /** Buttons in the card header (edit, delete, register…). */
  actions?: ReactNode
  /** A line under the header, e.g. a helper sentence. */
  className?: string
}

/** One session: name and instructor, then date tile, time, place and learner count (Figma 10113:204685). */
export function SessionCard({ event, session, learners, meetingTool, actions, className = '' }: SessionCardProps) {
  const online = event.delivery === 'online'
  const where = online ? (meetingTool ? MEETING_TOOL_LABEL[meetingTool] : 'Online') : session.location
  const accents = useThumbnailAccents(event.themeImage)
  const tint = accents
    ? ({ '--eva-session-wash': themeWash(accents, '140deg', 0.12), '--eva-session-line': themeWash(accents, '320deg', 0.16) } as CSSProperties)
    : undefined
  return (
    <article className={`eva-session-card ${className}`.trim()} style={tint} aria-label={session.name}>
      <header className="eva-session-card__header">
        <div className="eva-session-card__heading">
          <h3 className="eva-session-card__name">{session.name}</h3>
          {/* The card shows the name and whether an invite went out, never the email (DES-377). */}
          {session.instructor && (
            <span className="eva-session-card__instructor-row">
              <span className="eva-session-card__instructor">Instructor {session.instructor}</span>
              {session.inviteSentTo && <Badge type="success" customIcon={<SmsNotification size={16} variant="Linear" color="currentColor" />} label="Invite sent" />}
            </span>
          )}
        </div>
        {actions && <div className="eva-session-card__actions">{actions}</div>}
      </header>
      <hr className="eva-session-card__divider" />
      <div className="eva-session-card__body">
        <DateTile session={session} image={event.themeImage} />
        <div className="eva-session-card__meta">
          <span className="eva-meta">
            <Clock size={20} color="var(--text-primary)" variant="Linear" />
            {sessionTimeRange(session)}
          </span>
          <div className="eva-session-card__row">
            {where && (
              <span className="eva-meta">
                {online ? (
                  <Video size={20} color="var(--text-primary)" variant="Linear" />
                ) : (
                  <Location size={20} color="var(--text-primary)" variant="Linear" />
                )}
                {online ? where : `Where: ${where}`}
              </span>
            )}
            <span className="eva-meta">
              <People size={20} color="var(--text-primary)" variant="Linear" />
              {learners} {learners === 1 ? 'learner' : 'learners'}
            </span>
          </div>
        </div>
      </div>
    </article>
  )
}
