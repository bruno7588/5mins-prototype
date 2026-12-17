import Radio from '@/components/Radio/Radio'
import './RadioList.css'

export interface RadioListOption {
  value: string
  title: string
  /** A second line below the title, e.g. the English name of a language. */
  support?: string
  /** The language of the title, so a screen reader says a native name correctly. */
  lang?: string
}

interface RadioListProps {
  /** The group's accessible name. */
  label: string
  /** Shared by the radios, so the arrow keys move in the group. */
  name: string
  options: RadioListOption[]
  value: string | null
  onChange: (value: string) => void
}

/* A single-choice list for the app: one card row for each option, with the shared
   Radio. The row is a <label>, so a tap anywhere on it selects the option.
   Prefix: m-radiolist- */
function RadioList({ label, name, options, value, onChange }: RadioListProps) {
  return (
    <div className="m-radiolist" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <label key={option.value} className="m-radiolist__row">
          <Radio
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <span className="m-radiolist__text">
            <span className="m-radiolist__title" lang={option.lang}>{option.title}</span>
            {option.support ? <span className="m-radiolist__support">{option.support}</span> : null}
          </span>
        </label>
      ))}
    </div>
  )
}

export default RadioList
