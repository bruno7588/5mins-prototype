import { useId } from 'react'
import Radio from '@/components/Radio/Radio'
import { ENGLISH, type ContentLanguage } from '@/data/contentLanguage'
import './LanguageRadioList.css'

interface LanguageRadioListProps {
  options: ContentLanguage[]
  /** The selected language code. */
  value: string
  onChange: (code: string) => void
  /** Accessible name for the group. */
  ariaLabel: string
  className?: string
}

/* DES-383: the language list in onboarding and in the Content language modal.
   Each language shows its own name first, then the English name on the same line,
   as in Account & Settings ("Français - French", "English - Original"). W3C: write a
   language name in its own language and script.
   Prefix: lang-list */
function LanguageRadioList({ options, value, onChange, ariaLabel, className }: LanguageRadioListProps) {
  const name = useId()
  return (
    <div className={`lang-list${className ? ` ${className}` : ''}`} role="radiogroup" aria-label={ariaLabel}>
      {options.map((language) => (
        <label key={language.code} className="lang-list__row">
          <Radio
            name={name}
            value={language.code}
            checked={value === language.code}
            onChange={() => onChange(language.code)}
          />
          <span className="lang-list__text">
            {/* The native name is in its own language, so screen readers pronounce it correctly. */}
            <span className="lang-list__native" lang={language.code}>{language.native}</span>
            <span className="lang-list__english" aria-hidden="true">
              -
            </span>
            <span className="lang-list__english">{language.code === ENGLISH.code ? 'Original' : language.english}</span>
          </span>
        </label>
      ))}
    </div>
  )
}

export default LanguageRadioList
