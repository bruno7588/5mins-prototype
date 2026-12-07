import { Link } from 'react-router-dom'
import { MedalStar } from 'iconsax-react'
import Badge from '@/components/Badge/Badge'
import {
  durationLabel,
  getFiveMinsEnrolment,
  isNewProgram,
  programCounts,
  type ProgramDraft,
} from '../../programs/programStore'
import './ProgramCard.css'

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/**
 * DES-374 program card for the 5Mins Content Hub. The whole card is the link to the
 * program page. Based on the Library Card/Marketplace (Desktop), with a label and badge row added.
 */
function ProgramCard({ program }: { program: ProgramDraft }) {
  const counts = programCounts(program)
  const enrolled = !!getFiveMinsEnrolment(program.id)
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
            <span className="hub-program-card__label">Program</span>
            <span className="hub-program-card__title">{program.title}</span>
            <span className="hub-program-card__desc">{program.description}</span>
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
      {/* Badges sit outside the link text so the link's name stays the program title. */}
      {enrolled && (
        <div className="hub-program-card__badges">
          <Badge type="success" label="In Your Programs" />
        </div>
      )}
    </article>
  )
}

export default ProgramCard
