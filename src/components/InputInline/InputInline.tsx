import { useId, useImperativeHandle, useLayoutEffect, useRef, type Ref } from 'react'
import './InputInline.css'

interface InputInlineProps {
  /** Named after the title style. H1: Bold 32 over Regular 16 (page headlines).
      H2: Bold 24 over Regular 14 (create event). H3: Bold 20 over Regular 14
      (drawers, modals, cards). */
  size?: 'H1' | 'H2' | 'H3'
  title: string
  onTitleChange: (value: string) => void
  titlePlaceholder?: string
  /** Names the field for assistive tech; there is no visible label by design. */
  titleAriaLabel: string
  onTitleBlur?: () => void
  titleRef?: Ref<HTMLTextAreaElement>
  /** For a dialog that takes its name from the title (`aria-labelledby`). */
  titleId?: string
  /** Pass `onDescriptionChange` to show the optional description line. */
  description?: string
  onDescriptionChange?: (value: string) => void
  descriptionPlaceholder?: string
  descriptionAriaLabel?: string
  /** Error message; turns the title --text-error and shows the message under it. */
  error?: string
  className?: string
}

/* Grows the title and the description with their text: they wrap rather than scroll. */
const fit = (el: HTMLTextAreaElement | null) => {
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

/* Input inline - input.md, Figma 10330:4736. A borderless title (and optional
   description) edited in place: the type scale is the affordance, so there is no box,
   no hover and no focus ring; Active is the caret alone. */
function InputInline({
  size = 'H1', title, onTitleChange, titlePlaceholder = 'Add Title', titleAriaLabel,
  onTitleBlur, titleRef, titleId, description = '', onDescriptionChange,
  descriptionPlaceholder = 'Add a description', descriptionAriaLabel, error, className,
}: InputInlineProps) {
  const errorId = useId()
  const descRef = useRef<HTMLTextAreaElement>(null)
  const titleEl = useRef<HTMLTextAreaElement>(null)
  useImperativeHandle(titleRef, () => titleEl.current as HTMLTextAreaElement)

  useLayoutEffect(() => {
    fit(descRef.current)
  }, [description])

  useLayoutEffect(() => {
    fit(titleEl.current)
  }, [title])

  /* Fit again when the width changes or the web font loads: a height measured before
     either leaves the field taller (or shorter) than its text. */
  useLayoutEffect(() => {
    const refit = () => { fit(titleEl.current); fit(descRef.current) }
    const ro = new ResizeObserver(refit)
    if (titleEl.current) ro.observe(titleEl.current)
    if (descRef.current) ro.observe(descRef.current)
    document.fonts?.ready.then(refit)
    return () => ro.disconnect()
  }, [])

  const classes = ['input-inline', `input-inline--${size.toLowerCase()}`, className]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes}>
      {/* A one-line title that wraps, so a long title shows in full. Enter adds no
          new line, and a pasted line break becomes a space. */}
      <textarea
        ref={titleEl}
        id={titleId}
        className={`input-inline__title${error ? ' input-inline__title--error' : ''}`}
        rows={1}
        value={title}
        placeholder={titlePlaceholder}
        onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }}
        onChange={(e) => onTitleChange(e.target.value.replace(/\s*\n\s*/g, ' '))}
        onBlur={onTitleBlur}
        aria-label={titleAriaLabel}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      {/* Between the title and the description, as in Figma: the message belongs
          to the title it explains. */}
      {error && (
        <span className="input-inline__error" id={errorId} role="alert">
          {error}
        </span>
      )}
      {onDescriptionChange && (
        <textarea
          ref={descRef}
          className="input-inline__desc"
          rows={1}
          value={description}
          placeholder={descriptionPlaceholder}
          onInput={(e) => fit(e.currentTarget)}
          onChange={(e) => onDescriptionChange(e.target.value)}
          aria-label={descriptionAriaLabel}
        />
      )}
    </div>
  )
}

export default InputInline
