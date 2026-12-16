import { type ReactNode } from 'react'
import { TickCircle, InfoCircle, Danger, TaskSquare, Edit } from 'iconsax-react'
import './Badge.css'

type BadgeType =
  | 'success'
  | 'warning'
  | 'error'
  | 'in-progress'
  | 'informative'
  | 'selected'
  | 'scheduled'
  | 'quiz'
  | 'new'

const DEFAULT_LABELS: Record<BadgeType, string> = {
  success: 'Success',
  warning: 'Warning',
  error: 'Error',
  'in-progress': 'In Progress',
  informative: 'Information',
  selected: 'Selected',
  scheduled: 'Scheduled',
  quiz: 'Quiz Required',
  new: 'New',
}

const ICON_MAP: Partial<Record<BadgeType, ReactNode>> = {
  success: <TickCircle size={16} variant="Linear" color="currentColor" />,
  warning: <InfoCircle size={16} variant="Linear" color="currentColor" />,
  error: <Danger size={16} variant="Linear" color="currentColor" />,
  'in-progress': <TaskSquare size={16} variant="Linear" color="currentColor" />,
  informative: <InfoCircle size={16} variant="Linear" color="currentColor" />,
  selected: <Edit size={16} variant="Linear" color="currentColor" />,
}

interface BadgeProps {
  type?: BadgeType
  icon?: boolean
  customIcon?: ReactNode
  /** A node, not just a string: a label can pair two weights, as the scope
      badge does with its "Hotel name · 3 of 5". */
  label?: ReactNode
  className?: string
  /** Figma iconRight: a trailing 16px close icon. The handler is what renders it,
      because a dismiss the badge cannot act on is a decoy. */
  onDismiss?: () => void
  dismissLabel?: string
}

function Badge({
  type = 'success',
  icon = false,
  customIcon,
  label,
  className = '',
  onDismiss,
  dismissLabel,
}: BadgeProps) {
  const showIcon = (icon || customIcon) && type !== 'new'
  const text = label ?? DEFAULT_LABELS[type]

  const classes = [
    'badge',
    `badge--${type}`,
    /* Figma draws the dismissible badge at the S gap, so the ✕ is not read as
       part of the word next to it. */
    onDismiss && 'badge--dismissible',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <span className={classes} role="status">
      {showIcon && <span className="badge__icon">{customIcon ?? ICON_MAP[type]}</span>}
      {text}
      {onDismiss && (
        <button
          type="button"
          className="badge__dismiss"
          onClick={onDismiss}
          aria-label={dismissLabel ?? (typeof text === 'string' ? `Remove ${text}` : 'Remove')}
        >
          {/* io5 IoCloseOutline, as drawn in the Library (1px stroke in a 16px box). */}
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path
              d="M11.5 11.5L4.5 4.5M11.5 4.5L4.5 11.5"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}
    </span>
  )
}

export default Badge
