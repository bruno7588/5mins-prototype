import { ButtonHTMLAttributes, ReactNode } from 'react'
import { ArrowDown2 } from 'iconsax-react'
import './Button.css'

/** Library "Hierarchy": action priority and look. Primary = filled, Secondary = outlined,
 *  Tertiary = neutral outlined. `text-2` (neutral Text) is code-only so far. */
export type ButtonHierarchy = 'primary' | 'secondary' | 'tertiary' | 'text' | 'text-2' | 'link'
/** Library "Intent": what the action does. Independent of Hierarchy. */
export type ButtonIntent = 'default' | 'danger' | 'warning' | 'success' | 'ai'
export type ButtonSize = 'sm' | 'md' | 'lg'

interface ButtonBaseProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  size?: ButtonSize
  /** Leading icon — rendered BEFORE the label. Pass an Iconsax icon sized 16/20/24 with color="currentColor". */
  icon?: ReactNode
  /** Library "Chevron": a trailing ArrowDown2 for a button that opens a menu. Intent
   *  Default with Primary / Secondary / Tertiary only. On Tertiary it rests in
   *  --text-secondary and takes the label colour on hover and press. */
  chevron?: boolean
  /** Trailing icon — AFTER the label, for a disclosure glyph other than the chevron
   *  (My Team courses button, Figma 10837:17669). Prefer `chevron` for menus. */
  trailingIcon?: ReactNode
  loading?: boolean
  /** Word to show beside the spinner while `loading` — "Generating", "Saving".
   *
   *  Without it the button takes the DS Loading state: the label is replaced by a
   *  centred spinner and the width is preserved. With it the spinner moves into the
   *  leading-icon slot and the button says what it is doing, at the cost of that
   *  preserved width — the button sizes to whichever word it is showing. Use it where
   *  the wait is long enough that a bare spinner leaves the reader guessing. */
  loadingLabel?: string
  children?: ReactNode
}

/** AI exists only as Primary and Secondary (no AI text or link in the DS). */
type ButtonProps = ButtonBaseProps &
  (
    | { hierarchy?: ButtonHierarchy; intent?: Exclude<ButtonIntent, 'ai'> }
    | { hierarchy?: 'primary' | 'secondary'; intent: 'ai' }
  )

/**
 * Button — implements docs/design-system/buttons.md.
 * Namespaced `ds-btn` to avoid colliding with the legacy global `.btn-*` utility
 * classes in tokens.css. New work should prefer this component.
 */
function Button({
  hierarchy = 'primary',
  intent = 'default',
  size = 'md',
  icon,
  chevron = false,
  trailingIcon,
  loading = false,
  loadingLabel,
  disabled,
  children,
  className = '',
  type = 'button',
  'aria-label': ariaLabel,
  ...props
}: ButtonProps) {
  /* Two shapes of loading: the DS one that swaps the label for a centred spinner, and
     the labelled one that keeps a word and moves the spinner to the icon slot. */
  const labelled = loading && loadingLabel !== undefined
  const label = labelled ? loadingLabel : children
  const trailing = chevron ? <ArrowDown2 size={size === 'sm' ? 16 : size === 'lg' ? 24 : 20} color="currentColor" variant="Linear" /> : trailingIcon

  const classes = [
    'ds-btn',
    `ds-btn--${size}`,
    `ds-btn--${appearance(intent, hierarchy)}`,
    ((icon && children) || labelled) && 'ds-btn--has-icon',
    trailing && children && 'ds-btn--has-trailing',
    loading && (labelled ? 'ds-btn--loading-labelled' : 'ds-btn--loading'),
    className,
  ]
    .filter(Boolean)
    .join(' ')

  /* The DS Loading state hides the label to make room for the spinner, and the label is
     what names the button — without this it is announced as an unnamed disabled button
     for as long as the work runs. Only when the caller has not named it themselves, and
     only when the label is a string there is a name to recover from. */
  const name =
    ariaLabel ?? (loading && !labelled && typeof children === 'string' ? children : undefined)

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-label={name}
      {...props}
    >
      {labelled ? (
        <span className="ds-btn__icon">
          <span className="ds-btn__spinner ds-btn__spinner--inline" aria-hidden="true" />
        </span>
      ) : (
        icon && <span className="ds-btn__icon">{icon}</span>
      )}
      <span className="ds-btn__label">{label}</span>
      {trailing && <span className={`ds-btn__icon${chevron ? ' ds-btn__chevron' : ''}`}>{trailing}</span>}
      {loading && !labelled && <span className="ds-btn__spinner" aria-hidden="true" />}
    </button>
  )
}

/* Hierarchy → the CSS appearance class names (kept from the earlier Variant names so
   hand-built triggers that borrow `ds-btn--outlined-2` etc. keep working). */
const HIERARCHY_CLASS: Record<ButtonHierarchy, string> = {
  primary: 'filled',
  secondary: 'outlined',
  tertiary: 'outlined-2',
  text: 'text',
  'text-2': 'text-2',
  link: 'link',
}

/** Maps (intent, hierarchy) to the single appearance class that styles the button. */
function appearance(intent: ButtonIntent, hierarchy: ButtonHierarchy): string {
  const base = HIERARCHY_CLASS[hierarchy]
  if (intent === 'default') return base
  // Intent families only mirror primary / secondary / text.
  if (hierarchy === 'primary') return intent
  if (hierarchy === 'secondary' || hierarchy === 'tertiary') return `${intent}-outlined`
  return `${intent}-text` // text + link both use the text treatment
}

export default Button
