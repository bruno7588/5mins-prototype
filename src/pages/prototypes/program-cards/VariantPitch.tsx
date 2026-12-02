import { useNavigate } from 'react-router-dom'
import { Award, Book1, Clock, TaskSquare, TickCircle } from 'iconsax-react'
import Button from '@/components/Button/Button'
import Carousel from '@/components/Carousel/Carousel'
import { programFacts, programLink, type VariantProps } from './shared'

/** Pitch: no image. The promise and the first outcomes sell the program; the actions are on the card. */
function VariantPitch({ programs }: VariantProps) {
  const navigate = useNavigate()
  return (
    <Carousel trackClassName="hub-track" ariaLabel="5Mins programs">
      {programs.map((p) => {
        const f = programFacts(p)
        const icon = { size: 16, color: 'var(--text-tertiary)', variant: 'Linear' as const }
        return (
          <article key={p.id} className="pcv-pitch">
            <div className="pcv-pitch__head">
              <h4 className="pcv-pitch__title">{p.title}</h4>
              <p className="pcv-pitch__desc">{p.description}</p>
            </div>
            <ul className="pcv-meta" aria-label="Program summary">
              <li className="pcv-meta__item"><Book1 {...icon} />{f.courses}</li>
              <li className="pcv-meta__item"><TaskSquare {...icon} />{f.activities}</li>
              <li className="pcv-meta__item"><Clock {...icon} />{f.duration}</li>
              {f.certificate && <li className="pcv-meta__item"><Award {...icon} />Certificate</li>}
            </ul>
            <div className="pcv-pitch__outcomes">
              <p className="pcv-pitch__outcomes-label">Your team will be able to</p>
              <ul className="pcv-pitch__outcome-list">
                {f.outcomes.slice(0, 2).map((o) => (
                  <li key={o.id} className="pcv-pitch__outcome">
                    <TickCircle size={16} color="var(--text-secondary)" variant="Linear" />
                    <span>{o.title}</span>
                  </li>
                ))}
              </ul>
              {f.outcomes.length > 2 && <p className="pcv-pitch__more">and {f.outcomes.length - 2} more</p>}
            </div>
            <div className="pcv-pitch__ctas">
              <Button onClick={() => navigate(programLink(p))}>Enrol People</Button>
              <Button hierarchy="tertiary" onClick={() => navigate(programLink(p))}>
                View Program
              </Button>
            </div>
          </article>
        )
      })}
    </Carousel>
  )
}

export default VariantPitch
