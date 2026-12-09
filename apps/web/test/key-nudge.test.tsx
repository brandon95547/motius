import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PianoKeyboard } from '@/features/keyboard/PianoKeyboard'
import { keyboardActions } from '@/state/keyboard-store'

vi.mock('@/audio/AudioProvider', () => ({
  useAudio: () => ({ noteOn: vi.fn(), noteOff: vi.fn() }),
}))

class NoSize {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = NoSize as unknown as typeof ResizeObserver

/**
 * Some screens sleep while nothing on them changes, and wake without showing
 * the change that woke them: a key lit while the student sat still came on
 * only as it went out. A second change, too faint to see, brings it through.
 */
describe('a key changing on a still screen', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
  })
  afterEach(() => {
    keyboardActions.panic()
    cleanup()
    vi.useRealTimers()
  })

  const middleC = (container: HTMLElement) =>
    container.querySelector<HTMLElement>('.piano-key[data-note="60"]')!
  const frames = (count: number) => act(() => vi.advanceTimersByTime(16 * count))

  it('changes again, for one frame, two frames after it lights and after it goes out', () => {
    const { container } = render(<PianoKeyboard window={{ low: 48, high: 72 }} />)
    const key = middleC(container)
    for (const change of [
      () => keyboardActions.noteOn(60, 80, 'pointer'),
      () => keyboardActions.noteOff(60),
    ]) {
      act(change)
      frames(1)
      expect(key.dataset.nudge).toBeUndefined()
      frames(1)
      expect(key.dataset.nudge).toBe('')
      frames(1)
      expect(key.dataset.nudge).toBeUndefined()
    }
  })

  it('leaves a key alone when it is first drawn', () => {
    const { container } = render(<PianoKeyboard window={{ low: 48, high: 72 }} />)
    frames(3)
    expect(container.querySelector('[data-nudge]')).toBeNull()
  })
})
