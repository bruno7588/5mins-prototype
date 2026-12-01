import { Link } from 'react-router-dom'
import { Book1 } from 'iconsax-react'
import Carousel from '@/components/Carousel/Carousel'
import { programFacts, programLink, type VariantProps } from './shared'

/** Tile: image-led and compact. The whole card is the link; the certificate is a tag on the image. */
function VariantTile({ programs }: VariantProps) {
  return (
    <Carousel trackClassName="hub-track" ariaLabel="5Mins programs">
      {programs.map((p) => {
        const f = programFacts(p)
        return (
          <article key={p.id} className="pcv-tile">
            <Link className="pcv-tile__link" to={programLink(p)}>
              <span
                className="pcv-tile__thumb"
                style={{ backgroundImage: p.image ? `url(${p.image})` : p.thumbnailGradient }}
                aria-hidden="true"
              />
              <span className="pcv-tile__body">
                <span className="pcv-tile__eyebrow">5Mins program</span>
                <span className="pcv-tile__title">{p.title}</span>
                <span className="pcv-tile__desc">{p.description}</span>
                <span className="pcv-tile__meta">
                  <Book1 size={16} color="var(--text-tertiary)" variant="Linear" />
                  {f.courses} · {f.activities}
                </span>
              </span>
            </Link>
            {f.certificate && <span className="pcv-tile__tag">Certificate</span>}
          </article>
        )
      })}
    </Carousel>
  )
}

export default VariantTile
