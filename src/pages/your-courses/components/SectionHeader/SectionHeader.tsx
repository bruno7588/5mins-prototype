import type { ReactNode } from 'react'
import './SectionHeader.css'

interface SectionHeaderProps {
  title: ReactNode
  /** id on the title, for a dialog's aria-labelledby. */
  titleId?: string
  /** Rich content allowed: some headers carry an inline status colour. */
  description?: ReactNode
  ctas?: ReactNode
  /** Optional control before the title — a back button on a multi-step drawer. */
  leading?: ReactNode
  /** Rule under the headline; on by default. Workflows editor and preview hide it. */
  divider?: boolean
}

function SectionHeader({ title, titleId, description, ctas, leading, divider = true }: SectionHeaderProps) {
  return (
    <header className="section-header">
      <div className="section-header__headline">
        {leading}
        <div className="section-header__title-group">
          <h3 id={titleId} className="section-header__title">{title}</h3>
          {description && (
            <p className="section-header__description">{description}</p>
          )}
        </div>
        {ctas && <div className="section-header__ctas">{ctas}</div>}
      </div>
      {/* Rule under the headline (headers.md → Section Header) — separates the
          drawer's title block from the form below it. */}
      {divider && <div className="section-header__divider" aria-hidden="true" />}
    </header>
  )
}

export default SectionHeader
