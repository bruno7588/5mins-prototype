import { useEffect, useState } from 'react'
import Button from '@/components/Button/Button'
import ConfirmModal from '@/components/ConfirmModal/ConfirmModal'
import InputField from '@/components/InputField/InputField'
import SectionHeader from '@/pages/your-courses/components/SectionHeader/SectionHeader'
import { duplicateProvider, newId, saveProvider, type ExternalProvider } from '@/data/externalTraining'

interface Props {
  open: boolean
  /** null = Add Provider. */
  provider: ExternalProvider | null
  onClose: () => void
  onSaved: (provider: ExternalProvider, isNew: boolean) => void
  /** Add mode: start with this name, e.g. the text typed in a provider search. */
  initialName?: string
}

/* Add / Edit Provider (PRD 1.6): a small closable modal with one field. */
function ProviderModal({ open, provider, onClose, onSaved, initialName = '' }: Props) {
  const [name, setName] = useState('')
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    if (open) {
      setName(provider?.name ?? initialName)
      setSubmitted(false)
    }
  }, [open, provider, initialName])

  const dupe = name.trim() ? duplicateProvider(name, provider?.id) : undefined
  const error = !name.trim() ? 'Add a provider name' : dupe ? `There's already a provider called ${dupe.name}.` : ''

  const save = () => {
    setSubmitted(true)
    if (error) return
    const next: ExternalProvider = { id: provider?.id ?? newId('p'), name: name.trim(), archived: provider?.archived ?? false }
    saveProvider(next)
    onSaved(next, !provider)
  }

  return (
    <ConfirmModal open={open} onClose={onClose} closable className="aet-modal" ariaLabel={provider ? 'Edit provider' : 'Add provider'}>
      <SectionHeader title={provider ? 'Edit provider' : 'Add provider'} />
      {/* The modal focuses its first control (the X) unless one is marked data-autofocus;
          InputField doesn't pass that through, so mark its input here. */}
      <form
        ref={(el) => el?.querySelector('input')?.setAttribute('data-autofocus', '')}
        className="aet-modal__form"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <InputField
          label="Provider name"
          placeholder="For example, St John Ambulance"
          value={name}
          onChange={(e) => setName(e.target.value)}
          // A duplicate name shows at once. Save stays disabled while the name is empty or a
          // duplicate, so an error never sits next to an enabled Save (Bruno, 2026-12-15).
          validation={(submitted || dupe) && error ? 'error' : 'none'}
          helperText={(submitted || dupe) && error ? error : undefined}
        />
        <div className="aet-modal__actions">
          <Button hierarchy="tertiary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!name.trim() || !!dupe}>{provider ? 'Save Changes' : 'Save Provider'}</Button>
        </div>
      </form>
    </ConfirmModal>
  )
}

export default ProviderModal
