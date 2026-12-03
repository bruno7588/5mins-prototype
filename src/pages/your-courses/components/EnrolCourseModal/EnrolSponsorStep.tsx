import InputField from '@/components/InputField/InputField'

/* Enrol people, Review: the optional sponsor fields, opened from the summary row by
   Add Sponsor or Edit and closed by Save. A role needs a name. */

export interface Sponsor {
  name: string
  role: string
}

/** The line learners see, or '' when there is no sponsor (a sponsor needs a name). */
export function sponsorLine(s: Sponsor): string {
  const name = s.name.trim()
  if (!name) return ''
  const role = s.role.trim()
  return `Sponsored by ${name}${role ? `, ${role}` : ''}`
}

/** A role with no name can't be saved: the name field shows this error and Save is disabled. */
export const sponsorNameMissing = (s: Sponsor) => !s.name.trim() && s.role.trim() !== ''

interface Props {
  sponsor: Sponsor
  onChange: (s: Sponsor) => void
}

function EnrolSponsorStep({ sponsor, onChange }: Props) {
  return (
    <div className="ecm-sponsor">
      <InputField
        label="Name the person who will be sponsoring the course"
        placeholder="Sponsor name"
        value={sponsor.name}
        validation={sponsorNameMissing(sponsor) ? 'error' : 'none'}
        helperText={sponsorNameMissing(sponsor) ? "Add the sponsor's name" : undefined}
        onChange={(e) => onChange({ ...sponsor, name: e.target.value })}
      />
      <InputField
        label="What is their role at the company?"
        placeholder="CEO/CXO/VP"
        value={sponsor.role}
        onChange={(e) => onChange({ ...sponsor, role: e.target.value })}
      />
    </div>
  )
}

export default EnrolSponsorStep
