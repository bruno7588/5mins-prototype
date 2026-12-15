import { useId, useState, type ReactNode } from 'react'
import { Add, Minus } from 'iconsax-react'
import './InputInteger.css'

interface InputIntegerProps {
  /** Text, or a node for a label with an inline aside such as "(optional)". */
  label?: ReactNode
  /** null shows an empty field (no value yet); plus then starts at min. */
  value: number | null
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  helperText?: ReactNode
  /** Sits after the field and its unit on the same row, e.g. a Save button. */
  trailing?: ReactNode
  validation?: 'none' | 'error' | 'success'
  disabled?: boolean
  className?: string
  ariaLabel?: string
  /** Static unit shown right after the value, inside the control (e.g. "%"). */
  suffix?: string
  /** Unit word shown after the control, outside its border (e.g. "hours"). */
  unit?: string
  /** Called when the admin clears the field. Without it, a cleared field goes back to the value on blur. */
  onClear?: () => void
  /** Shown while the field is empty (value null), in --text-disabled like the resting 0. */
  placeholder?: string
}

/**
 * Integer stepper input — DS "Input field / Integer".
 * A bordered field with a minus control, centred value, and a plus control.
 */
function InputInteger({
  label,
  value,
  onChange,
  min = 0,
  max,
  step = 1,
  helperText,
  trailing,
  validation = 'none',
  disabled = false,
  className,
  ariaLabel,
  suffix,
  unit,
  onClear,
  placeholder,
}: InputIntegerProps) {
  const id = useId()
  // A fractional step (DES-364 CPD hours, 0.25) accepts a decimal point and snaps the
  // − / + result to the step. Whole-number steps behave as before.
  const decimal = !Number.isInteger(step)
  const snap = (n: number) => (decimal ? Math.round(n / step) * step : n)
  const parse = (raw: string) => (decimal ? parseFloat(raw) : parseInt(raw, 10))
  const atMin = value === null || (min != null && value <= min)
  const atMax = value !== null && max != null && value >= max

  // Holds the raw text while the field is focused, so typing/clearing isn't fought by the
  // controlled numeric value. Committed (and clamped) on blur.
  const [draft, setDraft] = useState<string | null>(null)

  function decrement() {
    if (disabled || atMin || value === null) return
    onChange(Math.max(min ?? -Infinity, snap(value - step)))
  }

  function increment() {
    if (disabled || atMax) return
    const next = value === null ? Math.max(min ?? step, step) : snap(value + step)
    onChange(max != null ? Math.min(max, next) : next)
  }

  function handleType(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = decimal
      ? e.target.value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1')
      : e.target.value.replace(/[^0-9]/g, '')
    setDraft(raw)
    if (raw === '') {
      onClear?.()
    } else if (raw !== '.') {
      let n = parse(raw)
      if (max != null && n > max) n = max
      onChange(n)
    }
  }

  function handleBlur() {
    // An empty field with no value stays empty.
    if ((draft === null || draft === '') && value === null) return setDraft(null)
    // With onClear, an emptied field stays empty.
    if (draft === '' && onClear) return setDraft(null)
    let n = draft === null || draft === '' ? value ?? 0 : parse(draft)
    if (Number.isNaN(n)) n = value ?? 0
    if (min != null && n < min) n = min
    if (max != null && n > max) n = max
    if (n !== value) onChange(n)
    setDraft(null)
  }

  return (
    <div
      className={`input-integer${validation !== 'none' ? ` input-integer--${validation}` : ''}${
        disabled ? ' input-integer--disabled' : ''
      }${className ? ` ${className}` : ''}`}
    >
      {label && (
        <label className="input-integer__label" htmlFor={id}>
          {label}
        </label>
      )}
      <div className="input-integer__row">
      <div className="input-integer__control">
        <button
          type="button"
          className="input-integer__step"
          onClick={decrement}
          disabled={disabled || atMin}
          aria-label="Decrease"
          tabIndex={-1}
        >
          <Minus size={20} color="currentColor" variant="Linear" />
        </button>
        <span className="input-integer__field">
          <input
            className={`input-integer__value${(draft ?? (value === null ? '' : String(value))) === '0' ? ' input-integer__value--zero' : ''}`}
            id={id}
            type="text"
            inputMode={decimal ? 'decimal' : 'numeric'}
            value={draft ?? (value === null ? '' : String(value))}
            onChange={handleType}
            onBlur={handleBlur}
            disabled={disabled}
            placeholder={placeholder}
            aria-label={ariaLabel ?? (typeof label === 'string' ? label : undefined)}
            style={suffix || unit ? { width: `${String(draft ?? value ?? '').length || (placeholder ?? '').length}ch`, minWidth: 0 } : undefined}
          />
          {/* A word unit ("12 months") takes a space; a symbol ("80%") sits tight. */}
          {suffix && <span className={`input-integer__suffix${/^[a-z]/i.test(suffix) ? ' input-integer__suffix--word' : ''}`}>{suffix}</span>}
        </span>
        <button
          type="button"
          className="input-integer__step"
          onClick={increment}
          disabled={disabled || atMax}
          aria-label="Increase"
          tabIndex={-1}
        >
          <Add size={20} color="currentColor" variant="Linear" />
        </button>
      </div>
      {unit && <span className="input-integer__unit">{unit}</span>}
      {trailing}
      </div>
      {helperText && (
        <span className={`input-integer__helper${validation === 'error' ? ' input-integer__helper--error' : ''}`}>
          {helperText}
        </span>
      )}
    </div>
  )
}

export default InputInteger
