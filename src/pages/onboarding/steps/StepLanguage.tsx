import LanguageRadioList from '@/components/LanguageRadioList/LanguageRadioList'
import { languageOptions, useContentLanguageState } from '@/data/contentLanguage'
import type { StepProps } from '../types'

/** "Your language" (DES-383): shown after "Your role" when the tenant asks for it.
 *  English is first and selected, because a person with no language counts as English. */
export default function StepLanguage({ data, update }: StepProps) {
  const state = useContentLanguageState()
  return (
    <div className="onboarding__field">
      <LanguageRadioList
        options={languageOptions(state)}
        value={data.language}
        onChange={(language) => update({ language })}
        ariaLabel="Your language"
      />
    </div>
  )
}
