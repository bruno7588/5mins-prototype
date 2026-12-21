import { useRef, useState, type ComponentType } from 'react'
import { TickCircle, InfoCircle, Danger } from 'iconsax-react'
import './Toast.css'

export type ToastType = 'success' | 'error' | 'warning' | 'info'

/** Anything drawn in the icon slot: an Iconsax icon, or ToastSpinner. */
export type ToastIcon = ComponentType<{ size?: number | string; color?: string; variant?: 'Linear' }>

/** A ring that turns for as long as the toast shows, for work under way ("Downloading…").
    Same 24px slot as the type icons; it takes the toast's near-white currentColor. */
export function ToastSpinner({ size = 24 }: { size?: number | string }) {
  return <span className="toast__spinner" style={{ width: size, height: size }} aria-hidden="true" />
}

export interface ToastItem {
  id: number
  type: ToastType
  message: string
  /** Replaces the type icon, e.g. ToastSpinner on a "Downloading..." toast. */
  icon?: ToastIcon
}

interface ToastEntry extends ToastItem {
  fading: boolean
}

/* Warning and Error share the triangle, per the Figma node. Info is Iconsax's
   InfoCircle — the node uses io5's outline info icon, and Iconsax is the project's
   only icon set. */
const ICON_MAP: Record<ToastType, typeof TickCircle> = {
  success: TickCircle,
  error: Danger,
  warning: Danger,
  info: InfoCircle,
}

/* 5s, per alerts-toast.md. Reading time is roughly 1s to notice the pill plus
   ~300ms per word (200wpm); our longest toasts quote a full course title, so
   the previous 2.5s left them on screen for less time than they take to read. */
const AUTO_DISMISS_MS = 5000
const FADE_DURATION_MS = 400 // --spring-duration in tokens.css

/* --- Single toast pill --- */

function ToastPill({
  type, message, fading, icon, customIcon,
}: {
  type: ToastType
  message: string
  fading: boolean
  icon: boolean
  customIcon?: ToastIcon
}) {
  const Icon = customIcon ?? ICON_MAP[type]
  return (
    <div
      className={`toast toast--${type}${fading ? ' toast--fading' : ''}`}
      role={type === 'warning' || type === 'error' ? 'alert' : 'status'}
    >
      {icon && <Icon size={24} color="currentColor" variant="Linear" />}
      <span>{message}</span>
    </div>
  )
}

/* --- Toast container (manages stack + auto-dismiss) --- */

let globalIdCounter = 0

export function useToast() {
  const [toasts, setToasts] = useState<ToastEntry[]>([])
  const timersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map())

  /* `replace` shows this toast alone: it takes the place of any toast still on
     screen, so quick repeated actions do not stack toasts. */
  function show(type: ToastType, message: string, icon?: ToastIcon, options?: { replace?: boolean }) {
    const id = ++globalIdCounter
    const entry = { id, type, message, icon, fading: false }
    setToasts(prev => (options?.replace ? [entry] : [...prev, entry]))

    const fadeTimer = setTimeout(() => {
      setToasts(prev => prev.map(t => t.id === id ? { ...t, fading: true } : t))

      const removeTimer = setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id))
        timersRef.current.delete(id)
      }, FADE_DURATION_MS)

      timersRef.current.set(id, removeTimer)
    }, AUTO_DISMISS_MS - FADE_DURATION_MS)

    timersRef.current.set(id, fadeTimer)
  }

  /* Timers are left to run out: under StrictMode the dev-only unmount and remount
     cleared them while the toast stayed in state, so a toast shown from a mount
     effect (a hand-over from another page) never went away. A timer firing after a
     real unmount only sets state on a component that is gone, which is a no-op. */

  return { toasts, show }
}

interface ToastContainerProps {
  toasts: ToastEntry[]
  icon?: boolean
  /** Extra class to place the stack somewhere other than bottom centre. */
  className?: string
}

export default function ToastContainer({ toasts, icon = true, className }: ToastContainerProps) {
  if (toasts.length === 0) return null

  return (
    <div className={className ? `toast-container ${className}` : 'toast-container'}>
      {toasts.map(toast => (
        <ToastPill
          key={toast.id}
          type={toast.type}
          message={toast.message}
          fading={toast.fading}
          icon={icon}
          customIcon={toast.icon}
        />
      ))}
    </div>
  )
}
