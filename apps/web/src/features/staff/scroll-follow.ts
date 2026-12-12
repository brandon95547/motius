import * as React from 'react'

/*
 * How the staves follow the player: by gliding, never by a jump (the user,
 * 2026-12-10).
 *
 * Driven a frame at a time, by writing the scroll position, rather than by
 * `scroll-behavior: smooth` or the `behavior` option. Where an engine does not
 * implement those, setting the position under them does nothing at all, and
 * the score silently stops following. A position written every frame is
 * honoured everywhere.
 *
 * Soundslice made the same change for the same complaint: a page that held
 * still and then jumped left the player nothing to read ahead to.
 *
 * Whatever the system's motion setting, as the falling notes move whatever it
 * is: this is the music moving, and a glide is the gentler of the two ways for
 * it to move.
 */

/** How far into its window Flow holds the player's place: a third of the way, the rest ahead. */
export const HOLD_AT = 1 / 3

/** How quickly Flow catches up a step at a time: most of the way in a tenth of a second, there in about a third. */
const CATCH_UP_MS = 60

/** How long a line turn in Sheet takes. */
export const TURN_MS = 320

/**
 * Where a place along the piece is drawn: the steps' own places, and between
 * two of them in proportion. `step` may fall between steps (a song playing
 * from one to the next), before the first or past the last (held at the ends).
 */
export function xAtStep(
  steps: readonly number[],
  xs: readonly number[],
  step: number,
): number | null {
  const last = steps.length - 1
  if (last < 0) return null
  if (step <= steps[0]!) return xs[0]!
  if (step >= steps[last]!) return xs[last]!
  let low = 0
  let high = last
  while (high - low > 1) {
    const middle = (low + high) >> 1
    if (steps[middle]! <= step) low = middle
    else high = middle
  }
  const share = (step - steps[low]!) / (steps[high]! - steps[low]!)
  return xs[low]! + (xs[high]! - xs[low]!) * share
}

/** Where the view wants to be: `steady` goes there at once (it moves every frame already), otherwise it glides. */
export type Aim = { readonly left: number; readonly steady: boolean }

/**
 * Keeps a horizontal scroller where `aim` says, frame by frame.
 *
 * Nothing is written while the aim stands still and the view has reached it,
 * so a player can scroll the score themselves between notes; the next note
 * takes it back to the player's place.
 */
export function useScrollFollow(
  boxRef: React.RefObject<HTMLElement | null>,
  aimRef: React.RefObject<() => Aim | null>,
): void {
  React.useEffect(() => {
    let frame = 0
    let then = performance.now()
    let at = Number.NaN
    let written = Number.NaN
    let target = Number.NaN
    let settled = false

    const draw = () => {
      frame = requestAnimationFrame(draw)
      const now = performance.now()
      const elapsed = now - then
      then = now
      const box = boxRef.current
      const aim = box && aimRef.current?.()
      if (!box || !aim) return
      // Moved by someone else (the player, or a new line starting over): go on
      // from there.
      if (Number.isNaN(at) || Math.abs(box.scrollLeft - written) > 1) at = box.scrollLeft
      if (settled && aim.left === target) {
        written = box.scrollLeft
        return
      }
      target = aim.left
      settled = false
      at = aim.steady ? aim.left : at + (aim.left - at) * (1 - Math.exp(-elapsed / CATCH_UP_MS))
      if (Math.abs(aim.left - at) < 0.5) {
        at = aim.left
        settled = true
      }
      box.scrollLeft = at
      written = box.scrollLeft
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [boxRef, aimRef])
}

/** Glides a vertical scroller to `to`, easing out, and returns how to stop it. */
export function glideTop(box: HTMLElement, to: number, ms = TURN_MS): () => void {
  const from = box.scrollTop
  const start = performance.now()
  let frame = 0
  const draw = (now: number) => {
    const done = Math.min(1, Math.max(0, (now - start) / ms))
    box.scrollTop = from + (to - from) * (1 - (1 - done) ** 3)
    if (done < 1) frame = requestAnimationFrame(draw)
  }
  frame = requestAnimationFrame(draw)
  return () => cancelAnimationFrame(frame)
}
