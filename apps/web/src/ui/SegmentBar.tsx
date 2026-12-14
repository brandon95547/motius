import type * as React from 'react'
import { cn } from '@/lib/cn'

/** Past this many the blocks are too thin to count, and the bar is one fill. */
const MAX_BLOCKS = 24

/**
 * How many of a few, as a row of thin blocks, those done lit: the lessons of a
 * section, the days toward a badge (the user, 2026-12-14). Its count in words
 * goes beside it, where it is used.
 */
export function SegmentBar({
  done,
  total,
  isDone = (index) => index < done,
  current,
  label,
  className,
}: {
  done: number
  total: number
  /** Which blocks are lit, where each stands for one thing, a lesson; else the first ones. */
  isDone?: (index: number) => boolean
  /** The block the player is at, in white. */
  current?: number
  /** What it counts: "Lessons played in Keyboard Layout". */
  label: string
  className?: string
}) {
  const blocks = total <= MAX_BLOCKS
  const fraction = total > 0 ? Math.min(1, done / total) : 0
  return (
    <div
      className={cn('segment-bar', className)}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
      aria-valuetext={`${done} of ${total}`}
      style={{ '--done': `${fraction * 100}%` } as React.CSSProperties}
    >
      {blocks ? (
        Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className="segment-bar__block"
            data-done={isDone(index)}
            data-current={index === current || undefined}
          />
        ))
      ) : (
        <span className="segment-bar__block segment-bar__block--whole" />
      )}
    </div>
  )
}
