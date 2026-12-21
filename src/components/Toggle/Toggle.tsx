import { InputHTMLAttributes, forwardRef, useId } from 'react'
import './Toggle.css'

type ToggleProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> & {
  label?: React.ReactNode
  labelPosition?: 'left' | 'right'
  size?: 'md' | 'sm'
}

const Toggle = forwardRef<HTMLInputElement, ToggleProps>(
  ({ label, labelPosition = 'right', size = 'md', checked, disabled, id, className, onChange, onClick, ...props }, ref) => {
    const reactId = useId()
    const controlId = id ?? `toggle-${reactId}`
    const wrapperClass = [
      'toggle',
      size === 'sm' ? 'toggle--sm' : '',
      checked ? 'toggle--on' : '',
      disabled ? 'toggle--disabled' : '',
    ]
      .filter(Boolean)
      .join(' ')

    const control = (
      <span className={wrapperClass}>
        <input
          ref={ref}
          type="checkbox"
          role="switch"
          id={controlId}
          className="toggle__input"
          checked={checked}
          aria-checked={checked ? 'true' : 'false'}
          {...props}
          /* Disabled uses aria-disabled, not the native attribute: the toggle stays in the
             tab order, so a keyboard user can reach it and read the tooltip that says why.
             A click or Space press changes nothing. */
          aria-disabled={disabled || undefined}
          onClick={(e) => {
            if (disabled) e.preventDefault()
            onClick?.(e)
          }}
          onChange={(e) => {
            if (!disabled) onChange?.(e)
          }}
        />
        <span className="toggle__track" aria-hidden="true" />
        <span className="toggle__thumb" aria-hidden="true" />
      </span>
    )

    if (!label) return control

    return (
      <label
        htmlFor={controlId}
        className={`toggle-row toggle-row--${labelPosition} ${className ?? ''}`.trim()}
      >
        {labelPosition === 'left' && <span className="toggle-row__label">{label}</span>}
        {control}
        {labelPosition === 'right' && <span className="toggle-row__label">{label}</span>}
      </label>
    )
  },
)

Toggle.displayName = 'Toggle'

export default Toggle
