import { Link } from 'react-router-dom'
import { MedalStar } from 'iconsax-react'
import TruncatedText from '@/components/TruncatedText/TruncatedText'
import Badge from '@/components/Badge/Badge'
import {
  durationLabel,
  getFiveMinsEnrolment,
  isNewProgram,
  programCounts,
  programLifecycle,
  type ProgramDraft,
} from '../../programs/programStore'
import ProgramStatusBadge from '../../programs/components/ProgramStatusBadge/ProgramStatusBadge'
import './ProgramCard.css'

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/**
 * DES-374 program card for the 5Mins Content Hub. The whole card is the link to the
 * program page. Based on the Library Card/Marketplace (Desktop), with a label and badge row added.
 */
function ProgramCard({ program }: { program: ProgramDraft }) {
  const counts = programCounts(program)
  const enrolment = getFiveMinsEnrolment(program.id)
  const isNew = isNewProgram(program)
  return (
    <article className="hub-program-card">
      <Link className="hub-program-card__link" to={`/content-hub/programs/${program.id}`}>
        <span className="hub-program-card__media" aria-hidden="true">
          <span
            className="hub-program-card__thumb"
            style={{ backgroundImage: program.image ? `url(${program.image})` : program.thumbnailGradient }}
          />
        </span>
        <span className="hub-program-card__body">
          <span className="hub-program-card__text">
            <span className="hub-program-card__label">
              Program
              {/* Enrolled: the same status badge as the Your Programs list, 8px after the label.
                  Out of the flow, so a card is the same height with or without it. */}
              {enrolment && (
                <span className="hub-program-card__status">
                  <ProgramStatusBadge status={programLifecycle(enrolment)} />
                </span>
              )}
            </span>
            <span className="hub-program-card__title"><TruncatedText lines={2}>{program.title}</TruncatedText></span>
            <span className="hub-program-card__desc"><TruncatedText lines={2}>{program.description}</TruncatedText></span>
          </span>
          <span className="hub-program-card__meta">
            {plural(counts.courses, 'course')} · {plural(counts.activities, 'activity', 'activities')} ·{' '}
            {durationLabel(counts.minutes)}
          </span>
        </span>
      </Link>
      {isNew && <Badge className="hub-program-card__new" type="new" />}
      {program.certificate.enabled && (
        <Badge
          className="hub-program-card__cert"
          type="informative"
          customIcon={<MedalStar size={16} variant="Linear" color="currentColor" />}
          label="Certificate"
        />
      )}
    </article>
  )
}

export default ProgramCard
