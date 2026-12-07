import { useState } from 'react'
import { GalleryEdit } from 'iconsax-react'
import Tooltip from '@/components/Tooltip/Tooltip'
import AddImageModal from '@/pages/add-content/components/AddImageModal/AddImageModal'
import { EVENT_THEME_GALLERY } from '@/data/events'

interface Props {
  value: string
  onChange: (src: string) => void
}

/** Theme row: help text, the current image and a change button (Figma 10113:202388). */
function ThemeField({ value, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const selectedId = String(EVENT_THEME_GALLERY.indexOf(value))
  return (
    <div className="eva-theme">
      <div className="eva-theme__text">
        <span className="eva-theme__label">Theme</span>
        <span className="eva-theme__help">
          Choose an image from our gallery or upload JPG or PNG files, smaller than 9MB at a minimum resolution of 400x212px
        </span>
      </div>
      <div className="eva-theme__preview" style={{ backgroundImage: `url(${value})` }}>
        <Tooltip icon={false} text="Choose image" position="Top" className="eva-theme__edit">
          <button type="button" className="eva-icon-btn" aria-label="Choose image" onClick={() => setOpen(true)}>
            <GalleryEdit size={20} color="var(--text-primary)" variant="Linear" />
          </button>
        </Tooltip>
      </div>
      <AddImageModal
        open={open}
        onClose={() => setOpen(false)}
        title="Choose a theme"
        tabs={['defaults', 'upload']}
        initialTab="defaults"
        defaultImages={EVENT_THEME_GALLERY.map((src, i) => ({ id: String(i), src }))}
        selectedDefaultId={selectedId}
        onSaveDefault={(id) => onChange(EVENT_THEME_GALLERY[Number(id)])}
        upload={{
          accept: 'image/png,image/jpeg',
          helpText: 'Upload JPG or PNG files, smaller than 9MB at a minimum resolution of 400x212px',
        }}
        onSelect={(src) => onChange(src)}
      />
    </div>
  )
}

export default ThemeField
