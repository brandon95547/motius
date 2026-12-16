import { vi } from 'vitest'

/**
 * The browser's frames, held: each is drawn when a test says, at the time it
 * says, and the clock stands where the test puts it. Undone by
 * `vi.restoreAllMocks`.
 */
export function heldFrames() {
  let waiting = new Map<number, FrameRequestCallback>()
  let asked = 0
  let now = 0
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((draw) => {
    waiting.set(++asked, draw)
    return asked
  })
  vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation((frame) => {
    waiting.delete(frame)
  })
  return {
    /** Move the clock. */
    at: (time: number) => {
      now = time
    },
    /** Draw the frame due, stamped with its own time. */
    draw: (time: number) => {
      const due = waiting
      waiting = new Map()
      for (const draw of due.values()) draw(time)
    },
  }
}

/** The clock held at a time the test sets, the frames coming by themselves, each stamped with it. */
export function heldClock() {
  const clock = vi.spyOn(performance, 'now').mockReturnValue(0)
  const ask = globalThis.requestAnimationFrame.bind(globalThis)
  vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((draw) =>
    ask(() => draw(performance.now())),
  )
  return clock
}
