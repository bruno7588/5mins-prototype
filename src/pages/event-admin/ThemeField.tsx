import { useState } from 'react'
import Button from '@/components/Button/Button'
import AddImageModal from '@/pages/add-content/components/AddImageModal/AddImageModal'

interface Props {
  value: string
  onChange: (src: string) => void
}

/** Theme row: help text, the current image and a change button (Figma 10113:202388). */
function ThemeField({ value, onChange }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <div className="eva-theme">
      <div className="eva-theme__text">
        <span className="eva-theme__label">Theme</span>
        <span className="eva-theme__help">
          Upload an image, generate one with AI or choose a stock image.
        </span>
        <Button hierarchy="tertiary" className="eva-theme__change" onClick={() => setOpen(true)}>
          Change Image
        </Button>
      </div>
      <div className="eva-theme__preview" style={{ backgroundImage: `url(${value})` }} role="img" aria-label="Theme image" />
      {/* Same image modal as the course and program pages: Upload Image, Generate with AI and Stock images. */}
      <AddImageModal
        open={open}
        onClose={() => setOpen(false)}
        onSelect={(src) => {
          onChange(src)
          setOpen(false)
        }}
        showSuggest={false}
      />
    </div>
  )
}

export default ThemeField
