import { useId, useState, type ReactNode } from 'react'
import { ArrowUp2, Danger } from 'iconsax-react'
import InfoIcon from '../icons/InfoIcon'
import Button from '../Button/Button'
import Collapse from '../Collapse/Collapse'
import bellIllustration from '@/assets/emoji/bell.svg'
import pinIllustration from '@/assets/emoji/pin.svg'
import pinTallIllustration from '@/assets/emoji/pin-tall.svg'
import './Alert.css'

export type AlertType = 'Callout' | 'Alert'

interface AlertProps {
  type?: AlertType
  icon?: boolean
  customIcon?: ReactNode
  illustration?: boolean
  title?: string
  /** Text, or a node when part of it needs weight (e.g. a Semibold name). */
  message?: ReactNode
  bullets?: string[]
  button?: boolean
  buttonLabel?: string
  onButtonClick?: () => void
  onClose?: () => void
  className?: string
}

/* Alert / Callout - Figma Library Alert 3658:32304, docs/design-system/alerts-toast.md.

   Figma Illustration -> `illustration`: the Library bell on an Alert, the Library pin on a
   Callout (a Callout can swap the pin for its own illustration through customIcon).
   Figma Icon -> `icon`: the info glyph on a Callout, the Danger (Bold) warning glyph on an
   Alert; customIcon swaps the glyph.
   A Callout with the info icon and supporting text opens and closes from its title row
   (Library ArrowUp2), and its action sits under the text. */
function Alert({
  type = 'Callout',
  icon = false,
  customIcon,
  illustration = false,
  title,
  message,
  bullets,
  button = false,
  buttonLabel,
  onButtonClick,
  onClose,
  className = '',
}: AlertProps) {
  const isAlert = type === 'Alert'
  const hasBullets = !isAlert && bullets && bullets.length > 0
  const hasTitleAndMessage = !!title && !!message
  const hasBody = hasTitleAndMessage || (!isAlert && (!!title || hasBullets))
  const showIcon = icon || !!customIcon
  const showIllustration = !showIcon && illustration
  /* Only the Library's Icon=true Callout with supporting text carries the arrow. */
  const collapsible = !isAlert && icon && hasBody && !!title && (hasTitleAndMessage || !!hasBullets)
  const [open, setOpen] = useState(true)
  const bodyId = useId()

  /* The action: a Text button on the Callout, a Primary Warning button on the Alert (Library). */
  const action = button && (
    <Button
      hierarchy={isAlert ? 'primary' : 'text'}
      intent={isAlert ? 'warning' : 'default'}
      className="alert__action"
      onClick={onButtonClick}
    >
      {buttonLabel}
    </Button>
  )

  const supporting = (
    <>
      {hasTitleAndMessage && <p className="alert__message">{message}</p>}
      {hasBullets && (
        <ul className="alert__bullets">
          {bullets!.map((b, i) => (
            <li key={i}>{b}</li>
          ))}
        </ul>
      )}
    </>
  )

  const classes = [
    'alert',
    `alert--${type.toLowerCase()}`,
    hasBody && 'alert--with-body',
    showIcon && 'alert--with-icon',
    showIllustration && isAlert && 'alert--with-illustration',
    collapsible && 'alert--collapsible',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes}>
      {/* Default glyph is the platform's own info icon (Tooltip, PoolHeader, the
          situational drawer's guidance callout) rather than Iconsax's. */}
      {showIcon &&
        (customIcon ??
          (isAlert ? (
            <Danger size={20} variant="Bold" color="currentColor" className="alert__icon" />
          ) : (
            <InfoIcon size={20} color="currentColor" className="alert__icon" />
          )))}
      {showIllustration && (
        <img
          src={isAlert ? bellIllustration : hasBody ? pinTallIllustration : pinIllustration}
          alt=""
          width={20}
          height={20}
          className="alert__illustration"
        />
      )}

      {collapsible ? (
        <div className="alert__body alert__body--collapsible">
          <button
            type="button"
            className="alert__headline"
            aria-expanded={open}
            aria-controls={bodyId}
            onClick={() => setOpen((o) => !o)}
          >
            <span className="alert__title">{title}</span>
            <ArrowUp2 size={16} variant="Linear" color="currentColor" className="alert__chevron" aria-hidden="true" />
          </button>
          <Collapse open={open}>
            <div id={bodyId} className="alert__collapse-body">
              {supporting}
              {action}
            </div>
          </Collapse>
        </div>
      ) : hasBody ? (
        <div className="alert__body">
          {title && <p className="alert__title">{title}</p>}
          {supporting}
        </div>
      ) : (
        message && <p className="alert__message">{message}</p>
      )}

      {/* The action sits on the far right, 24px from the text (Library). */}
      {!collapsible && action}

      {onClose && (
        <button type="button" className="alert__close" onClick={onClose} aria-label="Dismiss">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M15 5L5 15M5 5l10 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}
    </div>
  )
}

export default Alert
