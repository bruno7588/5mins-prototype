import { durationLabel, programCounts, type ProgramDraft } from '../../programs/programStore'

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

export const programLink = (p: ProgramDraft) => `/content-hub/programs/${p.id}`

export function programFacts(p: ProgramDraft) {
  const counts = programCounts(p)
  return {
    courses: plural(counts.courses, 'course'),
    activities: plural(counts.activities, 'activity', 'activities'),
    duration: durationLabel(counts.minutes),
    outcomes: p.outcomes ?? [],
    certificate: p.certificate.enabled,
  }
}

export interface VariantProps {
  programs: ProgramDraft[]
}
