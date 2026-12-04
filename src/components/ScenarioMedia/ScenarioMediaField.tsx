import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Add, Gallery, Video, VolumeHigh } from 'iconsax-react'
import Button from '@/components/Button/Button'
import ConfirmModal from '@/components/ConfirmModal/ConfirmModal'
import RowActionsMenu, { type RowMenuItem } from '@/components/RowActionsMenu/RowActionsMenu'
import Tooltip from '@/components/Tooltip/Tooltip'
import { FileUploader } from '@/components/FileUploader/FileUploader'
import AddImageModal from '@/pages/add-content/components/AddImageModal/AddImageModal'
import SectionHeader from '@/pages/your-courses/components/SectionHeader/SectionHeader'
import {
  SCENARIO_MEDIA_RULES,
  scenarioMediaError,
  type ScenarioMediaData,
  type ScenarioMediaKind,
} from '@/data/scenarioMedia'
import ScenarioMedia from './ScenarioMedia'
import ImageOverlay from './ImageOverlay'
import AttachedAudioPlayer from './AttachedAudioPlayer'
import VideoPreview from '@/components/VideoPreview/VideoPreview'
import './ScenarioMediaField.css'

interface Props {
  media?: ScenarioMediaData
  onChange: (media: ScenarioMediaData | undefined) => void
}

const UPLOAD_FAILED = 'Upload failed. Check your connection and try again.'
/* The prototype has no server, so the upload is acted out. */
const UPLOAD_MS = 1600

const acceptOf = (kind: ScenarioMediaKind) => SCENARIO_MEDIA_RULES[kind].extensions.map((ext) => `.${ext}`).join(',')

/* The attached media and the Attach Media button swap in place inside one field, so
   this is standard UI motion, not a screen swap (motion.md): the old one fades out in
   120ms ease-in, the new one fades in over 200ms ease-out, 320ms in all. It was the
   420ms AI arrival each way (840ms), which read as slow. Opacity only: nothing travels. */
const swap = (reduce: boolean | null) => ({
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: reduce ? 0 : 0.2, ease: 'easeOut' as const } },
  exit: { opacity: 0, transition: { duration: reduce ? 0 : 0.12, ease: 'easeIn' as const } },
})

const MENU: RowMenuItem[] = [
  {
    key: 'video',
    label: 'Video',
    description: 'Upload a video file',
    icon: <Video size={20} color="var(--text-primary)" variant="Linear" />,
  },
  {
    key: 'image',
    label: 'Image',
    description: 'Upload, generate with AI or pick stock footage',
    icon: <Gallery size={20} color="var(--text-primary)" variant="Linear" />,
  },
  {
    key: 'audio',
    label: 'Audio',
    description: 'Upload an audio file',
    icon: <VolumeHigh size={20} color="var(--text-primary)" variant="Linear" />,
  },
]

/**
 * A file picked in the Add video or Add audio modal: checked against that kind's limits,
 * then "uploaded" with a progress ring, the way the Your Content uploaders show it.
 */
function useUpload(kind: UploadKind) {
  const [file, setFile] = useState<File | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const timer = useRef<number | null>(null)

  const stop = () => {
    if (timer.current !== null) window.clearInterval(timer.current)
    timer.current = null
  }
  useEffect(() => stop, [])

  const reset = () => {
    stop()
    setFile(null)
    setProgress(null)
    setError(null)
  }

  const pick = (next: File) => {
    const problem = scenarioMediaError(next, kind)
    if (problem) {
      setError(problem)
      return
    }
    setError(null)
    setFile(next)
    setProgress(0)
    const began = performance.now()
    stop()
    timer.current = window.setInterval(() => {
      const pct = Math.min(100, Math.round(((performance.now() - began) / UPLOAD_MS) * 100))
      if (pct < 100) {
        setProgress(pct)
        return
      }
      stop()
      setProgress(null)
    }, 80)
  }

  const ready = !!file && progress === null
  /* Where the uploaded file plays from, for the preview and for what gets saved. */
  const src = useMemo(() => (file && ready ? URL.createObjectURL(file) : null), [file, ready])

  return { file, src, uploading: progress !== null, progress: progress ?? 0, error, pick, reset, ready }
}

type UploadKind = 'video' | 'audio'

/* The drop zone shows the same icon as the kind's item in the Add Media list (Bruno, 2026-12-04). */
const DROP_ICON = { size: 40, color: 'var(--text-secondary)', variant: 'Linear' } as const

const UPLOAD_COPY: Record<UploadKind, { title: string; action: string; help: string; icon: ReactNode }> = {
  video: {
    title: 'Add video',
    action: 'Add Video',
    help: 'Drag and drop a video here or click to upload (MP4, MOV, WebM or M4V up to 500MB)',
    icon: <Video {...DROP_ICON} />,
  },
  audio: {
    title: 'Add audio',
    action: 'Add Audio',
    help: 'Drag and drop an audio file here or click to upload (MP3, M4A, WAV, AAC or OGG up to 50MB)',
    icon: <VolumeHigh {...DROP_ICON} />,
  },
}

/** Add video and Add audio (upload), in the DS Modal (overlays.md). Audio uses the modal
 *  too, so it gets the uploader's uploading and error states (Bruno, 2026-12-04). */
function MediaModal({
  kind,
  open,
  onClose,
  onSave,
}: {
  kind: UploadKind
  open: boolean
  onClose: () => void
  onSave: (media: ScenarioMediaData) => void
}) {
  const upload = useUpload(kind)
  const copy = UPLOAD_COPY[kind]
  const canSave = upload.ready

  const close = () => {
    upload.reset()
    onClose()
  }

  const save = () => {
    if (upload.file && upload.src) {
      onSave({ kind, src: upload.src, name: upload.file.name, size: upload.file.size })
    } else return
    close()
  }

  return (
    <ConfirmModal open={open} onClose={close} ariaLabel={copy.title} className="scfield-modal" closable>
      {/* DS Modal (overlays.md): 720px, a section header with title and divider, a
          content area, then a centred Cancel and primary pair. No supporting text: the
          drop zone already says what to do (Bruno, 2026-11-24). */}
      <div className="scfield-modal__header">
        <SectionHeader title={copy.title} />
      </div>
      <div className="scfield-modal__body">
        {upload.ready && upload.file && upload.src ? (
          /* Uploaded: the clip itself, playable with the learner's controls, so the admin
             can check it is the right one before adding it. */
          kind === 'audio' ? (
            /* Audio: the attached field's player and file name, centred in the fixed
               body height so the modal does not jump between states. */
            <div className="scfield__filled scfield-modal__audio">
              <div className="scfield__audio">
                <AttachedAudioPlayer src={upload.src} />
                <span className="scfield__audioname">{upload.file.name}</span>
              </div>
            </div>
          ) : (
            <div className="scfield__filled">
              <ScenarioMedia media={{ kind, src: upload.src, name: upload.file.name }} />
            </div>
          )
        ) : (
          <FileUploader
            size="L"
            state={upload.uploading ? 'Uploading' : upload.error ? 'Error' : upload.file ? 'Filled' : undefined}
            progress={upload.progress}
            fileName={upload.file?.name}
            errorMessage={upload.error ?? UPLOAD_FAILED}
            accept={acceptOf(kind)}
            onFileSelect={upload.pick}
            onChangeFile={upload.reset}
            helpText={copy.help}
            icon={copy.icon}
          />
        )}
      </div>
      <div className="confirm-modal-actions confirm-modal-actions--center">
        <Button hierarchy="tertiary" onClick={close}>
          Cancel
        </Button>
        <Button onClick={save} disabled={!canSave}>
          {copy.action}
        </Button>
      </div>
    </ConfirmModal>
  )
}

/**
 * Scenario media field (DES-371): the one video, image or audio clip a situational test
 * carries on its brief.
 *
 * Empty, it is the Attach Media button the questions used; it opens a list of the three
 * kinds, and each opens a modal: Add video (upload), Add image (upload, generate with AI, stock
 * footage) and Add audio (upload). Filled, an uploaded video plays in the
 * 200 x 292 preview, an image shows as a thumbnail and audio as a pill
 * player, each with Remove.
 */
function ScenarioMediaField({ media, onChange }: Props) {
  const reduce = useReducedMotion()
  const [adding, setAdding] = useState<ScenarioMediaKind | null>(null)
  const [zoomed, setZoomed] = useState(false)

  const choose = (key: string) => setAdding(key as ScenarioMediaKind)

  return (
    <div className="scfield">
      <AnimatePresence mode="wait" initial={false}>
        {media ? (
          <motion.div
            key="filled"
            className="scfield__filled"
            {...swap(reduce)}
          >
            {/* Whatever is attached, Change File sits under it (Bruno, 2026-11-24): the
                audio pill, or the video or image preview (one size for both, the remove
                X on it). No file name: the preview already says which file it is. */}
            <div className="scfield__attached">
              {media.kind === 'audio' ? (
                /* Audio has no picture, so its file name is what says which clip this is. */
                <div className="scfield__audio">
                  <AttachedAudioPlayer src={media.src} onRemove={() => onChange(undefined)} />
                  <span className="scfield__audioname">{media.name}</span>
                </div>
              ) : media.kind === 'video' ? (
                  <div className="scfield-video">
                    <VideoPreview src={media.src} name={media.name} fullScreen />
                  <Tooltip icon={false} text="Remove media" className="scfield-thumb__remove-tooltip">
                    <button type="button" className="scfield-thumb__remove" aria-label="Remove media" onClick={() => onChange(undefined)}>
                      <Add size={20} color="var(--neutral-0)" style={{ transform: 'rotate(45deg)' }} />
                    </button>
                  </Tooltip>
                  </div>
                ) : (
                  <div className="scfield-thumb">
                    {/* The image is the way to its full size view: a zoom-in cursor, click
                        to open it in the overlay learners get. */}
                      <button
                        type="button"
                        className="scfield-thumb__zoom"
                        aria-label="View image full screen"
                        onClick={() => setZoomed(true)}
                      >
                        <img src={media.src} alt={media.name} />
                      </button>
                  <Tooltip icon={false} text="Remove media" className="scfield-thumb__remove-tooltip">
                    <button type="button" className="scfield-thumb__remove" aria-label="Remove media" onClick={() => onChange(undefined)}>
                      <Add size={20} color="var(--neutral-0)" style={{ transform: 'rotate(45deg)' }} />
                    </button>
                  </Tooltip>
                  </div>
                )}
                {/* Opens the same list of media types as Attach Media, so the admin can
                    swap the file or switch to another kind. */}
                <RowActionsMenu
                  items={MENU}
                  onSelect={choose}
                  triggerClassName="ds-btn ds-btn--md ds-btn--outlined-2"
                  triggerContent={<span className="ds-btn__label">Change Media</span>}
                  ariaLabel="Change media"
                  caret={false}
                  align="start"
                />
              </div>
          </motion.div>
        ) : (
          <motion.div key="empty" {...swap(reduce)}>
            <RowActionsMenu
              items={MENU}
              onSelect={choose}
              triggerClassName="scfield__add"
              triggerContent={
                <>
                  <Add size={20} color="currentColor" variant="Linear" />
                  <span className="scfield__addlabel">Add Media</span>
                </>
              }
              ariaLabel="Add media"
              caret={false}
              align="center"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {zoomed && media?.kind === 'image' ? (
        <ImageOverlay src={media.src} alt={media.name} onClose={() => setZoomed(false)} />
      ) : null}
      <MediaModal kind="video" open={adding === 'video'} onClose={() => setAdding(null)} onSave={onChange} />
      <MediaModal kind="audio" open={adding === 'audio'} onClose={() => setAdding(null)} onSave={onChange} />
      <AddImageModal
        open={adding === 'image'}
        onClose={() => setAdding(null)}
        title="Add image"
        showSuggest={false}
        upload={{
          accept: acceptOf('image'),
          validate: async (file) => scenarioMediaError(file, 'image'),
          showProgress: true,
          icon: <Gallery {...DROP_ICON} />,
        }}
        onSelect={(src) => {
          onChange({ kind: 'image', src, name: 'Scenario image' })
          setAdding(null)
        }}
      />
    </div>
  )
}

export default ScenarioMediaField
