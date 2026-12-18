import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ENGLISH,
  TENANT_LANGUAGES,
  asksLanguageInOnboarding,
  closePreview,
  defaultContentLanguageState,
  getContentLanguageState,
  getPreview,
  languageOptions,
  learnerLanguage,
  normaliseContentLanguageState,
  openPreview,
  selectPreviewLanguage,
  setAskLanguageInOnboarding,
  setContentLanguagesEnabled,
  setLearnerLanguage,
} from './contentLanguage'

describe('content languages (DES-383)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    setContentLanguagesEnabled(false)
    setAskLanguageInOnboarding(false)
    setLearnerLanguage(ENGLISH.code)
    closePreview()
  })
  afterEach(() => vi.useRealTimers())

  it('starts with both tenant settings on and the learner in English', () => {
    expect(defaultContentLanguageState()).toEqual({
      enabled: true,
      askInOnboarding: true,
      learnerLanguage: 'en',
    })
  })

  it('counts a person with no language, or an unknown one, as English', () => {
    expect(normaliseContentLanguageState(null).learnerLanguage).toBe('en')
    expect(normaliseContentLanguageState({ learnerLanguage: 'xx' }).learnerLanguage).toBe('en')
  })

  it('lists English only until the tenant has content languages', () => {
    expect(languageOptions()).toEqual([ENGLISH])
    setContentLanguagesEnabled(true)
    expect(languageOptions()).toEqual([ENGLISH, ...TENANT_LANGUAGES])
  })

  it('asks in onboarding only when both switches are on', () => {
    setAskLanguageInOnboarding(true)
    expect(asksLanguageInOnboarding()).toBe(false)
    setContentLanguagesEnabled(true)
    expect(asksLanguageInOnboarding()).toBe(true)
  })

  it('shows English content while the tenant switch is off, and keeps the choice', () => {
    setContentLanguagesEnabled(true)
    setLearnerLanguage('fr')
    expect(learnerLanguage().code).toBe('fr')
    setContentLanguagesEnabled(false)
    expect(learnerLanguage().code).toBe('en')
    expect(getContentLanguageState().learnerLanguage).toBe('fr')
  })

  it('changes the preview language at once, and never changes the learner language', () => {
    openPreview('c1')
    selectPreviewLanguage('fr')
    expect(getPreview()).toMatchObject({ language: 'fr', failed: null })
    expect(getContentLanguageState().learnerLanguage).toBe('en')
  })

  it('falls back to English when a change fails, then changes on a retry', () => {
    openPreview('c3')
    selectPreviewLanguage('fr')
    // The demo: the first change to Polski fails.
    selectPreviewLanguage('pl')
    expect(getPreview()).toMatchObject({ language: 'en', failed: { target: 'pl' } })
    selectPreviewLanguage('pl')
    expect(getPreview()).toMatchObject({ language: 'pl', failed: null })
  })

  it('keeps the preview language for the same course and resets it for another', () => {
    openPreview('c4')
    selectPreviewLanguage('es')
    openPreview('c4')
    expect(getPreview().language).toBe('es')
    openPreview('c5')
    expect(getPreview().language).toBe('en')
  })
})
