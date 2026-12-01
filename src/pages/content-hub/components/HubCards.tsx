import type { ReactNode } from 'react'
import Tooltip from '@/components/Tooltip/Tooltip'
import functionGlow from '@/assets/content-hub/function-glow.svg'
import './HubCards.css'

/**
 * Function card (Figma 5Mins Courses 3649:70426, "Card/ Functions"): 40px icon over
 * a soft glow, name and course count. Static here: function pages are not part of
 * this prototype, so the card carries no hover or pointer.
 */
export function FunctionCard({ icon, name, courseCount }: { icon: ReactNode; name: string; courseCount: number }) {
  return (
    <article className="hub-function-card">
      <img className="hub-function-card__glow" src={functionGlow} alt="" aria-hidden="true" />
      <span className="hub-function-card__icon" aria-hidden="true">
        {icon}
      </span>
      <div className="hub-function-card__info">
        <h4 className="hub-function-card__name">{name}</h4>
        <p className="hub-function-card__count">{courseCount} courses</p>
      </div>
    </article>
  )
}

/**
 * Skill type card (Figma 5Mins Courses 3649:70180 / 70262 / 70344): the image over a
 * blurred copy of itself, a dark scrim, then the name with an info tooltip and count.
 */
export function SkillTypeCard({
  name,
  courseCount,
  image,
  blurImage,
  hint,
}: {
  name: string
  courseCount: number
  image: string
  blurImage: string
  hint: string
}) {
  return (
    <article className="hub-skill-card">
      <span className="hub-skill-card__blur" style={{ backgroundImage: `url(${blurImage})` }} aria-hidden="true" />
      <span className="hub-skill-card__image" style={{ backgroundImage: `url(${image})` }} aria-hidden="true" />
      <div className="hub-skill-card__info">
        <div className="hub-skill-card__name-row">
          <h4 className="hub-skill-card__name">{name}</h4>
          <Tooltip text={hint} position="Top" iconColor="var(--neutral-25)" />
        </div>
        <p className="hub-skill-card__count">{courseCount} courses</p>
      </div>
    </article>
  )
}
