import InputField from '@/components/InputField/InputField'

/* Enrol people, Review: the optional sponsor fields, opened in place from the summary
   row ("Add a Sponsor" or Edit). Kept as typed; Done folds them back to one line. */

export interface Sponsor {
  name: string
  role: string
}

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
