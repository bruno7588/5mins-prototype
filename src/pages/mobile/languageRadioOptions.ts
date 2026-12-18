import { ENGLISH, type ContentLanguage } from '@/data/contentLanguage'
import type { RadioListOption } from './RadioList'

/** The native name first, the English name below it ("Original" for English). */
export const languageRadioOptions = (languages: ContentLanguage[]): RadioListOption[] =>
  languages.map((l) => ({
    value: l.code,
    title: l.native,
    lang: l.code,
    support: l.code === ENGLISH.code ? 'Original' : l.english,
  }))
