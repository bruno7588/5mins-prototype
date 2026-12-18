import Dropdown from '@/components/Dropdown/Dropdown'
import { ENGLISH, languageOptions, useContentLanguageState } from '@/data/contentLanguage'
import type { StepProps } from '../types'

/** "Content language" (DES-383): shown after "Your role" when the tenant asks for it.
 *  A dropdown, as on the other onboarding steps. English is selected, because a person
 *  with no language counts as English. Each option shows the native name, with the
 *  English name after it on the same line ("Original" for English). */
export default function StepLanguage({ data, update }: StepProps) {
  const state = useContentLanguageState()
  const options = languageOptions(state).map((l) => ({
    value: l.code,
    label: l.native,
    description: l.code === ENGLISH.code ? 'Original' : l.english,
  }))
  return (
    <div className="onboarding__field">
      <Dropdown
        menuClassName="onboarding-menu dropdown-menu--inline-desc"
        label="Language"
        options={options}
        value={data.language}
        onChange={(language) => update({ language })}
      />
    </div>
  )
}
