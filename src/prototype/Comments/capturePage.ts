import { toCanvas } from 'html-to-image'

const MAX_WIDTH = 1440
const TIMEOUT_MS = 8000
/** Room around a captured element, so Claude sees what sits next to it. */
const CROP_PAD = 48

/* Pictures of the page, redrawn from the DOM by html-to-image (not a real screenshot, so
   the result can differ slightly). Any failure or a slow capture returns undefined and
   the caller goes on without a picture. Prototype chrome (pins, composer, switcher,
   the Design Inspect overlay) is left out. */

/** The visible part of the page as a canvas, at `ratio` device pixels per CSS pixel. */
async function renderViewport(ratio: number): Promise<HTMLCanvasElement | undefined> {
  const shot = toCanvas(document.body, {
    width: window.innerWidth,
    height: window.innerHeight,
    pixelRatio: ratio,
    backgroundColor: getComputedStyle(document.body).backgroundColor,
    // Only the visible part of the page: shift the copy up by the scroll offset.
    style: { transform: `translate(${-window.scrollX}px, ${-window.scrollY}px)`, transformOrigin: 'top left' },
    filter: (node) =>
      !(node instanceof HTMLElement && (node.hasAttribute('data-inspect-ignore') || node.id === 'design-inspect-root')),
  })
  const timeout = new Promise<undefined>((resolve) => window.setTimeout(() => resolve(undefined), TIMEOUT_MS))
  return Promise.race([shot, timeout])
}

/** An amber dot with a white ring, where a comment was placed. */
function drawPin(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const selected = getComputedStyle(document.documentElement).getPropertyValue('--selected').trim()
  ctx.beginPath()
  ctx.arc(x, y, 12, 0, Math.PI * 2)
  ctx.fillStyle = selected
  ctx.fill()
  ctx.lineWidth = 3
  ctx.strokeStyle = 'white'
  ctx.stroke()
}

/** What the commenter is looking at, with a pin where they clicked; sent to Slack with the comment. */
export async function capturePage(pinX: number, pinY: number): Promise<string | undefined> {
  try {
    const w = window.innerWidth
    const h = window.innerHeight
    const page = await renderViewport(1)
    if (!page) return undefined

    const scale = Math.min(1, MAX_WIDTH / w)
    const out = document.createElement('canvas')
    out.width = Math.round(w * scale)
    out.height = Math.round(h * scale)
    const ctx = out.getContext('2d')
    if (!ctx) return undefined
    ctx.drawImage(page, 0, 0, out.width, out.height)
    drawPin(ctx, pinX * scale, pinY * scale)
    return out.toDataURL('image/jpeg', 0.8)
  } catch {
    return undefined
  }
}

/**
 * The element and a margin around it, cropped from the visible page and outlined, for a
 * Design Inspect request: Claude opens it to see what Bruno sees. `pin` (viewport point)
 * adds a comment pin. Undefined when the element is not on screen.
 */
export async function captureElement(el: Element, pin?: { x: number; y: number }): Promise<string | undefined> {
  try {
    const r = el.getBoundingClientRect()
    const left = Math.max(0, r.left - CROP_PAD)
    const top = Math.max(0, r.top - CROP_PAD)
    const right = Math.min(window.innerWidth, r.right + CROP_PAD)
    const bottom = Math.min(window.innerHeight, r.bottom + CROP_PAD)
    if (right - left < 4 || bottom - top < 4) return undefined

    const ratio = Math.min(2, window.devicePixelRatio || 1)
    const page = await renderViewport(ratio)
    if (!page) return undefined

    const w = right - left
    const h = bottom - top
    const scale = Math.min(ratio, MAX_WIDTH / w)
    const out = document.createElement('canvas')
    out.width = Math.round(w * scale)
    out.height = Math.round(h * scale)
    const ctx = out.getContext('2d')
    if (!ctx) return undefined
    ctx.drawImage(page, left * ratio, top * ratio, w * ratio, h * ratio, 0, 0, out.width, out.height)

    // Outline the element itself, so the margin reads as context.
    ctx.lineWidth = 2
    ctx.strokeStyle = '#7c5cff'
    ctx.strokeRect((r.left - left) * scale, (r.top - top) * scale, r.width * scale, r.height * scale)
    if (pin) drawPin(ctx, (pin.x - left) * scale, (pin.y - top) * scale)

    return out.toDataURL('image/jpeg', 0.85)
  } catch {
    return undefined
  }
}
