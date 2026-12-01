import { useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft2, ArrowRight2, Award, Book1, Clock, Layer, TaskSquare } from 'iconsax-react'
import Button from '@/components/Button/Button'
import { rgba, useThumbnailAccents } from '@/hooks/thumbnailAccents'
import { programFacts, programLink, type VariantProps } from './shared'

/** Banner: one program at a time, full width, in the shape of the learner program banner. */
function VariantBanner({ programs }: VariantProps) {
  const navigate = useNavigate()
  const [index, setIndex] = useState(0)
  const p = programs[index]
  const f = programFacts(p)
  const accents = useThumbnailAccents(p.image)
  const tint = accents
    ? ({
        '--pcv-accent': rgba(accents.primary, 1),
        '--pcv-tint': `linear-gradient(112.73deg, ${rgba(accents.primary, 0.24)} 0%, ${rgba(accents.secondary, 0.24)} 100%)`,
      } as CSSProperties)
    : undefined
  const go = (dir: number) => setIndex((i) => (i + dir + programs.length) % programs.length)
  const icon = { size: 16, color: 'var(--text-secondary)', variant: 'Linear' as const }
  return (
    <article className="pcv-banner" style={tint} aria-roledescription="carousel" aria-label="5Mins programs">
      <div className="pcv-banner__thumb">
        <div
          className="pcv-banner__image"
          style={{ backgroundImage: p.image ? `url(${p.image})` : p.thumbnailGradient }}
          aria-hidden="true"
        />
        <span className="pcv-banner__tag">
          <Layer size={16} color="var(--text-primary)" variant="Linear" />
          Program
        </span>
      </div>
      <div className="pcv-banner__body">
        <ul className="pcv-meta pcv-meta--secondary" aria-label="Program summary">
          <li className="pcv-meta__item"><Book1 {...icon} />{f.courses}</li>
          <li className="pcv-meta__item"><TaskSquare {...icon} />{f.activities}</li>
          <li className="pcv-meta__item"><Clock {...icon} />{f.duration}</li>
          {f.certificate && <li className="pcv-meta__item"><Award {...icon} />Certificate</li>}
        </ul>
        <div className="pcv-banner__text" aria-live="polite">
          <h4 className="pcv-banner__title">{p.title}</h4>
          <p className="pcv-banner__desc">{p.description}</p>
        </div>
        <div className="pcv-banner__footer">
          <Button onClick={() => navigate(programLink(p))}>View Program</Button>
          <span className="pcv-banner__count">
            {index + 1} of {programs.length}
          </span>
          <div className="pcv-banner__nav">
            <button type="button" className="pcv-banner__navbtn" aria-label="Previous program" onClick={() => go(-1)}>
              <ArrowLeft2 size={16} color="var(--text-primary)" variant="Linear" />
            </button>
            <button type="button" className="pcv-banner__navbtn" aria-label="Next program" onClick={() => go(1)}>
              <ArrowRight2 size={16} color="var(--text-primary)" variant="Linear" />
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}

export default VariantBanner
