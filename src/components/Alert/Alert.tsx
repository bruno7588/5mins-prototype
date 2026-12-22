import { useId, useState, type ReactNode } from 'react'
import { ArrowUp2, Danger, TickCircle } from 'iconsax-react'
import InfoIcon from '../icons/InfoIcon'
import Button from '../Button/Button'
import Collapse from '../Collapse/Collapse'
import bellIllustration from '@/assets/emoji/bell.svg'
import pinIllustration from '@/assets/emoji/pin.svg'
import pinTallIllustration from '@/assets/emoji/pin-tall.svg'
import './Alert.css'

export type AlertType = 'Informative' | 'Warning' | 'Success'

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

/* Alert - Figma Library Alert 3658:32304, docs/design-system/alerts-toast.md.

   Type Informative / Warning / Success: every type has the same layouts (Library).
   Figma Illustration -> `illustration`: the pin on Informative, the bell on Warning; Success
   has none (Informative can swap the pin for its own illustration through customIcon).
   Figma Icon -> `icon`: the info glyph on Informative, Danger (Bold) on Warning, TickCircle
   (Bold) on Success; customIcon swaps the glyph.
   With the icon and supporting text, the title row opens and closes the body (Library
   ArrowUp2), and the action sits under the text. */
function Alert({
  type = 'Informative',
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
  const isWarning = type === 'Warning'
  const isSuccess = type === 'Success'
  const isInformative = type === 'Informative'
  const hasBullets = isInformative && bullets && bullets.length > 0
  const hasTitleAndMessage = !!title && !!message
  const hasBody = hasTitleAndMessage || (isInformative && (!!title || hasBullets))
  const showIcon = icon || !!customIcon
  const showIllustration = !showIcon && illustration && !isSuccess
  /* The Library Icon=true variants with supporting text carry the arrow, on every type. */
  const collapsible = icon && hasBody && !!title && (hasTitleAndMessage || !!hasBullets)
  const [open, setOpen] = useState(true)
  const bodyId = useId()

  /* The action: a Text button in the type intent (Library). */
  const action = button && (
    <Button
      hierarchy="text"
      intent={isWarning ? 'warning' : isSuccess ? 'success' : 'default'}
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
    showIllustration && isWarning && 'alert--with-illustration',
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
          (isWarning ? (
            <Danger size={20} variant="Bold" color="currentColor" className="alert__icon" />
          ) : isSuccess ? (
            <TickCircle size={20} variant="Bold" color="currentColor" className="alert__icon" />
          ) : (
            <InfoIcon size={20} color="currentColor" className="alert__icon" />
          )))}
      {showIllustration && (
        <img
          src={isWarning ? bellIllustration : hasBody ? pinTallIllustration : pinIllustration}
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
