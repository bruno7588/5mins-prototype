import { useSyncExternalStore } from 'react'

/* DES-383: content languages.

   A tenant can have content languages (lesson subtitles and course questions in
   languages other than English). Each learner has one content language, which only
   the learner sets: in onboarding (when the tenant asks for it) or from the account
   menu. An Admin can preview a course in each content language.

   Same store pattern as homeSections.ts. The two tenant switches and the learner's
   language are kept in localStorage. The course preview and the translations made in
   it are kept in memory only, so a reload starts the demo again. */

export interface ContentLanguage {
  code: string
  /** The name in the language itself, shown first in each list. */
  native: string
  /** The English name, shown as support text. */
  english: string
}

export const ENGLISH: ContentLanguage = { code: 'en', native: 'English', english: 'English' }

/** The demo tenant's content languages, A to Z by English name. Eight, like the client who asked
    for the feature: mostly European languages. */
export const TENANT_LANGUAGES: ContentLanguage[] = [
  { code: 'fr', native: 'Français', english: 'French' },
  { code: 'de', native: 'Deutsch', english: 'German' },
  { code: 'hi', native: 'हिन्दी', english: 'Hindi' },
  { code: 'it', native: 'Italiano', english: 'Italian' },
  { code: 'pl', native: 'Polski', english: 'Polish' },
  { code: 'pt', native: 'Português', english: 'Portuguese' },
  { code: 'ro', native: 'Română', english: 'Romanian' },
  { code: 'es', native: 'Español', english: 'Spanish' },
]

/* Every enabled language is translated before anyone can choose it, so a change of
   language is instant. A change can still fail (a network error, for example). In the
   demo, the first change to Polski in an Admin preview fails, to show that case. */
const DEMO_FAILS_ONCE = 'pl'
let demoFailed = false

export const languageByCode = (code: string): ContentLanguage =>
  code === ENGLISH.code ? ENGLISH : (TENANT_LANGUAGES.find((l) => l.code === code) ?? ENGLISH)

/* ── Tenant switches and the learner's language ── */

export interface ContentLanguageState {
  /** The tenant has content languages turned on. */
  enabled: boolean
  /** "Ask learners for their language during onboarding" (Backoffice). */
  askInOnboarding: boolean
  /** The signed-in learner's language. A person with no language counts as English. */
  learnerLanguage: string
}

export const defaultContentLanguageState = (): ContentLanguageState => ({
  enabled: true,
  askInOnboarding: true,
  learnerLanguage: ENGLISH.code,
})

/** Whatever was stored, made safe: an unknown language counts as English. */
export function normaliseContentLanguageState(stored: unknown): ContentLanguageState {
  const base = defaultContentLanguageState()
  if (typeof stored !== 'object' || stored === null) return base
  const s = stored as Partial<ContentLanguageState>
  return {
    enabled: s.enabled === true,
    askInOnboarding: s.askInOnboarding === true,
    learnerLanguage:
      typeof s.learnerLanguage === 'string' && TENANT_LANGUAGES.some((l) => l.code === s.learnerLanguage)
        ? s.learnerLanguage
        : ENGLISH.code,
  }
}

const STORAGE_KEY = '5mins-content-language-v2'
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

function load(): ContentLanguageState {
  try {
    return normaliseContentLanguageState(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'))
  } catch {
    /* storage unavailable or corrupt: the defaults */
    return defaultContentLanguageState()
  }
}

let current = load()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const getContentLanguageState = () => current

function update(patch: Partial<ContentLanguageState>) {
  current = normaliseContentLanguageState({ ...current, ...patch })
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current))
  } catch {
    /* storage unavailable: the change lasts for this visit */
  }
  emit()
}

export const setContentLanguagesEnabled = (enabled: boolean) => update({ enabled })
export const setAskLanguageInOnboarding = (askInOnboarding: boolean) => update({ askInOnboarding })
export const setLearnerLanguage = (code: string) => update({ learnerLanguage: code })

export const useContentLanguageState = () => useSyncExternalStore(subscribe, getContentLanguageState)

/** The options in each picker: English first, then the tenant's languages. English
    only when the tenant has no content languages. */
export const languageOptions = (state: ContentLanguageState = current): ContentLanguage[] =>
  state.enabled ? [ENGLISH, ...TENANT_LANGUAGES] : [ENGLISH]

/** The language a learner's content shows in. English when the tenant has no content languages. */
export const learnerLanguage = (state: ContentLanguageState = current): ContentLanguage =>
  state.enabled ? languageByCode(state.learnerLanguage) : ENGLISH

/** The onboarding step shows only when both tenant switches are on. */
export const asksLanguageInOnboarding = (state: ContentLanguageState = current) => state.enabled && state.askInOnboarding

/* ── Admin course preview ──
   The preview language belongs to the preview, not to the Admin: a change here never
   changes `learnerLanguage`. The state is shared by the course page banner and the
   player, so the dropdown and any warning stay on screen when a lesson opens. */

export interface PreviewState {
  courseId: string | null
  /** The language the subtitles and questions show in. */
  language: string
  /** The last change failed: the language asked for. The preview fell back to English. */
  failed: { target: string } | null
}

const idlePreview = (courseId: string | null = null): PreviewState => ({
  courseId,
  language: ENGLISH.code,
  failed: null,
})

let preview = idlePreview()
const previewListeners = new Set<() => void>()
const emitPreview = () => previewListeners.forEach((l) => l())

function subscribePreview(listener: () => void) {
  previewListeners.add(listener)
  return () => {
    previewListeners.delete(listener)
  }
}

export const getPreview = () => preview
export const usePreview = () => useSyncExternalStore(subscribePreview, getPreview)

/** Start a preview of a course. The same course keeps its language (course page to player and back). */
export function openPreview(courseId: string) {
  if (preview.courseId === courseId) return
  preview = idlePreview(courseId)
  emitPreview()
}

export function closePreview() {
  preview = idlePreview()
  emitPreview()
}

/** The Admin selects a preview language. The change is instant. If it fails, the
    preview falls back to English and keeps the failure, so a warning can show. */
export function selectPreviewLanguage(code: string) {
  if (!preview.courseId) return
  if (code === DEMO_FAILS_ONCE && !demoFailed) {
    // Fails once only, so Try Again works.
    demoFailed = true
    preview = { ...preview, language: ENGLISH.code, failed: { target: code } }
  } else {
    preview = { ...preview, language: code, failed: null }
  }
  emitPreview()
}

export function dismissPreviewFailure() {
  if (!preview.failed) return
  preview = { ...preview, failed: null }
  emitPreview()
}

/* ── Demo content ──
   The prototype has no real translations. A caption line and a marker on question
   text are enough to show which language a screen is in. */

const CAPTIONS: Record<string, string> = {
  en: 'In this lesson, you will learn the key steps.',
  fr: 'Dans cette leçon, vous apprendrez les étapes clés.',
  de: 'In dieser Lektion lernen Sie die wichtigsten Schritte.',
  hi: 'इस पाठ में, आप मुख्य चरण सीखेंगे।',
  it: 'In questa lezione imparerai i passaggi principali.',
  pl: 'W tej lekcji poznasz najważniejsze kroki.',
  pt: 'Nesta lição, vai aprender os passos principais.',
  ro: 'În această lecție, veți învăța pașii principali.',
  es: 'En esta lección, aprenderá los pasos clave.',
}

/** The demo subtitle line for a language. */
export const captionFor = (code: string) => CAPTIONS[code] ?? CAPTIONS.en

const QUESTION_LEADS: Record<string, string> = {
  fr: 'Question en français',
  de: 'Frage auf Deutsch',
  hi: 'हिन्दी में प्रश्न',
  it: 'Domanda in italiano',
  pl: 'Pytanie po polsku',
  pt: 'Pergunta em português',
  ro: 'Întrebare în limba română',
  es: 'Pregunta en español',
}

/** The demo line shown above a question that is in a language other than English. Null for English. */
export const questionLanguageLead = (code: string): string | null => QUESTION_LEADS[code] ?? null
