import type * as React from 'react'
import { Heart, Star } from 'lucide-react'

/*
 * What every Training Camp game shows along the top (the user's mockup and
 * word, 2026-12-03: all games use it): three panels, Health as a segmented bar
 * by a heart, the wave with a dot for each of its turns, and the score by a
 * star, the three as wide as each other (the user, 2026-12-03). A game fills
 * each with its own numbers, and may add a short note to the score, such as
 * its run in a row. On a hot run health burns: its edge flickers like fire,
 * and health filled back up flares as it comes (the user, 2026-12-03).
 */

/**
 * How well the player is doing, for the health's color (the user,
 * 2026-12-02): green while most is left, amber past half gone, red near the end.
 */
export const healthOf = (left: number, of: number) =>
  left / of > 0.5 ? 'good' : left / of > 0.2 ? 'low' : 'critical'

export interface GameHudProps {
  /**
   * Health left of the most there is, one segment each, and what a point of
   * it is; whether it burns; and how many times it has been filled back up.
   */
  readonly health: {
    readonly left: number
    readonly of: number
    readonly unit: string
    readonly burning?: boolean
    readonly refilled?: number
  }
  /** The wave, and how many of its turns have come, of how many: one dot each. */
  readonly wave: { readonly number: number; readonly done: number; readonly of: number }
  readonly score: { readonly points: number; readonly note?: React.ReactNode }
}

export function GameHud({ health, wave, score }: GameHudProps) {
  const done = Math.min(wave.done, wave.of)
  return (
    <div className="game-hud" data-tabular>
      {/* Its fire flickers with motion reduced too: it moves nothing, as a
          blink does not (the user, 2026-12-03). */}
      <div
        className="stage-pill game-hud__panel"
        data-health={healthOf(health.left, health.of)}
        data-burning={health.burning || undefined}
        data-not-motion={health.burning || undefined}
      >
        <Heart className="game-hud__heart" size={18} aria-hidden />
        <span className="game-hud__label">Health</span>
        {/* A bar rather than a heart a try (the user, 2026-12-02). */}
        <span
          className="run-meter__track game-hud__health"
          role="meter"
          aria-label="Health"
          aria-valuemin={0}
          aria-valuemax={health.of}
          aria-valuenow={health.left}
          aria-valuetext={`${health.left} of ${health.of} ${health.unit} left`}
          style={{ '--fill': `${(health.left / health.of) * 100}%` } as React.CSSProperties}
        >
          <span className="run-meter__fill" />
          <span
            className="run-meter__segments"
            style={{ '--segments': health.of } as React.CSSProperties}
          />
          {health.left < health.of && <span key={health.left} className="run-meter__hit" />}
          {!!health.refilled && (
            <span key={health.refilled} className="game-hud__refill" data-not-motion />
          )}
        </span>
      </div>
      <span className="game-hud__divider" aria-hidden />
      <div className="stage-pill game-hud__panel">
        <span>Wave {wave.number}</span>
        <span className="game-hud__dots" role="img" aria-label={`${done} of ${wave.of} this wave`}>
          {Array.from({ length: wave.of }, (_, index) => (
            <span key={index} className="game-hud__dot" data-on={index < done || undefined} />
          ))}
        </span>
      </div>
      <span className="game-hud__divider" aria-hidden />
      <div className="stage-pill game-hud__panel">
        <Star className="game-hud__star" size={18} aria-hidden />
        <span className="game-hud__label">Score</span>
        <span className="game-hud__score">{score.points.toLocaleString()}</span>
        {score.note && <span className="stage-pill__muted game-hud__note">{score.note}</span>}
      </div>
    </div>
  )
}
