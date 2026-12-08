import { useEffect, useState, type CSSProperties } from 'react'
import SideDrawer from '@/components/SideDrawer/SideDrawer'
import Button from '@/components/Button/Button'
import InputField from '@/components/InputField/InputField'
import { updateEvent, type EventItem } from '@/data/events'
import ThemeField from './ThemeField'
import { themeWash } from './EventBits'
import { autoGrow, autoGrowRef } from '@/pages/your-courses/components/InteractiveDrawer/autoGrow'
import { useThumbnailAccents } from '@/hooks/thumbnailAccents'

interface Props {
  open: boolean
  event: EventItem
  onClose: () => void
  onSaved: () => void
}

/** Edit Details: title, description and theme only; sessions are edited on their cards (Figma 10113:207282). */
function EditEventDrawer({ open, event, onClose, onSaved }: Props) {
  const [title, setTitle] = useState(event.title)
  const [description, setDescription] = useState(event.description)
  const [theme, setTheme] = useState(event.themeImage)

  useEffect(() => {
    if (!open) return
    setTitle(event.title)
    setDescription(event.description)
    setTheme(event.themeImage)
  }, [open, event])

  const save = () => {
    if (!title.trim()) return
    updateEvent(event.id, { title: title.trim(), description: description.trim(), themeImage: theme })
    onSaved()
  }

  // Same wash as the session cards, from the theme being edited (8%).
  const accents = useThumbnailAccents(theme)
  const wash = accents ? ({ '--eva-drawer-wash': themeWash(accents, '140deg', 0.08) } as CSSProperties) : undefined

  return (
    // display: contents: the wrapper only passes the wash variable down to the drawer.
    <div className="eva-drawer-tint" style={wash}>
    <SideDrawer
      className="eva-edit-drawer"
      open={open}
      onClose={onClose}
      title={event.delivery === 'online' ? 'Edit online event' : 'Edit in-person event'}
      subtitle={event.kind === 'course' ? 'Course event' : 'Standalone event'}
      footer={
        <Button disabled={!title.trim()} onClick={save}>
          Update Event
        </Button>
      }
    >
      <div className="eva-drawer-form">
        <InputField label="Event title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <label className="input-field">
          <span className="input-field__label">Description</span>
          <textarea
            className="eva-textarea eva-textarea--auto"
            rows={1}
            ref={autoGrowRef}
            onInput={(e) => autoGrow(e.currentTarget)}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add a description to your event"
          />
        </label>
        <ThemeField value={theme} onChange={setTheme} />
      </div>
    </SideDrawer>
    </div>
  )
}

export default EditEventDrawer
