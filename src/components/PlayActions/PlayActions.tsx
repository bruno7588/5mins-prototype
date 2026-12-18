import { Backward10Seconds, Forward10Seconds, PauseCircle, PlayCircle, Refresh2 } from 'iconsax-react'
import './PlayActions.css'

/** The Library "Play actions" set (Figma Library 2358:21387): State=Play, Pause, Play again. */
export type PlayActionsState = 'play' | 'pause' | 'play-again'

interface PlayActionsProps {
  state: PlayActionsState
  /** Play or pause, from the centre button. */
  onToggle: () => void
  /** Back 10 seconds (-10) or forward 10 seconds (+10). */
  onSkip: (seconds: number) => void
  /** Start again from the beginning, from the Play again button. */
  onReplay: () => void
  className?: string
}

const ICON = 'var(--neutral-0)'

export default function PlayActions({ state, onToggle, onSkip, onReplay, className }: PlayActionsProps) {
  return (
    <div className={`play-actions play-actions--${state}${className ? ` ${className}` : ''}`}>
      {state === 'play-again' ? (
        <button type="button" className="play-actions__btn" aria-label="Play again" onClick={onReplay}>
          <Refresh2 size={48} color={ICON} variant="Bold" />
        </button>
      ) : (
        <>
          <button type="button" className="play-actions__btn" aria-label="Back 10 seconds" onClick={() => onSkip(-10)}>
            <Backward10Seconds size={32} color={ICON} variant="Bold" />
          </button>
          <button
            type="button"
            className="play-actions__btn"
            aria-label={state === 'play' ? 'Play' : 'Pause'}
            onClick={onToggle}
          >
            {state === 'play' ? (
              <PlayCircle size={48} color={ICON} variant="Bold" />
            ) : (
              <PauseCircle size={48} color={ICON} variant="Bold" />
            )}
          </button>
          <button type="button" className="play-actions__btn" aria-label="Forward 10 seconds" onClick={() => onSkip(10)}>
            <Forward10Seconds size={32} color={ICON} variant="Bold" />
          </button>
        </>
      )}
    </div>
  )
}
