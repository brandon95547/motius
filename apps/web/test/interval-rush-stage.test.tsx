import { pitchName } from '@motius/shared'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IntervalRush, STREAK_MS, streakWordsOf } from '@/features/games/interval-rush/IntervalRush'
import {
  fallMsOf,
  LIVES,
  MISSES_IN_A_ROW,
  whiteKeysUp,
} from '@/features/games/interval-rush/engine'
import { playSoundEffect } from '@/audio/sound-effects'
import { useGameMarks } from '@/state/game-marks'
import { useHistoryStore } from '@/state/history-store'
import { keyboardActions } from '@/state/keyboard-store'

vi.mock('@/audio/sound-effects', () => ({ playSoundEffect: vi.fn() }))

/** Interval Rush on the stage, its frames run by hand. */
const RUN = {
  key: 'training-camp/intervals/interval-shatter',
  title: 'Interval Rush',
  place: 'Training Camp',
}

let frames: FrameRequestCallback[] = []
let clock = 0
/** Runs the frames for so long, a frame every 50 ms, as the game counts them. */
const play = (ms: number) =>
  act(() => {
    for (let left = ms; left > 0; left -= 50) {
      clock += 50
      const due = frames
      frames = []
      due.forEach((frame) => frame(clock))
    }
  })
/** Three cubes landed in a row, past the hint the second one brings: Game over. */
const missThrice = () => {
  play(fallMsOf(1) + 600)
  play(fallMsOf(1) + 600)
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  play(fallMsOf(1) + 600)
}
const lit = () => Object.keys(useGameMarks.getState().marks).map(Number)

beforeEach(() => {
  frames = []
  clock = 0
  vi.spyOn(performance, 'now').mockImplementation(() => clock)
  vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => frames.push(frame))
  vi.stubGlobal('cancelAnimationFrame', () => {})
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  // The first choice every time: the first cube is a unison, on the lowest key it may light.
  vi.spyOn(Math, 'random').mockReturnValue(0)
  useHistoryStore.setState({ runs: [], add: vi.fn() })
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('Interval Rush on the stage', () => {
  it('says what to do, and starts on Start', () => {
    render(<IntervalRush run={RUN} />)
    expect(screen.getByText('Play each falling interval from the lit key.')).toBeDefined()
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    play(50)
    expect(screen.getByRole('meter', { name: 'Health' }).getAttribute('aria-valuenow')).toBe(
      String(LIVES),
    )
    expect(lit()).toHaveLength(1)
  })

  it('lights the key a cube counts from, and shatters it with the key it asks for', () => {
    render(<IntervalRush run={RUN} />)
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    play(50)
    const [key] = lit()
    // A unison: the lit key itself.
    act(() => keyboardActions.noteOn(key!, 90, 'pointer'))
    expect(screen.getByText('Score').parentElement?.textContent).toBe('Score100')
    expect(playSoundEffect).toHaveBeenCalledWith('rightAnswer')
  })

  it('keeps a game played to its end as a run, and clears the keys when it closes', () => {
    const { unmount } = render(<IntervalRush run={RUN} />)
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    missThrice()
    const over = screen.getByRole('dialog', { name: 'Game over' })
    expect(over.textContent).toContain('Reached wave 1')
    expect(over.textContent).toContain('0 of 3 intervals shattered')
    expect(playSoundEffect).toHaveBeenCalledWith('miss')
    expect(useHistoryStore.getState().add).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'game',
        key: RUN.key,
        opens: `#/${RUN.key}`,
        missed: MISSES_IN_A_ROW,
        game: { score: 0, wave: 1, bestRun: 0, flawless: 0 },
      }),
    )
    unmount()
    expect(lit()).toHaveLength(0)
  })

  it('shows health, the wave with its cubes, and the score in the game panels', () => {
    render(<IntervalRush run={RUN} />)
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    play(50)
    const health = screen.getByRole('meter', { name: 'Health' })
    expect(health.getAttribute('aria-valuetext')).toBe(`${LIVES} of ${LIVES} misses left`)
    expect(health.closest('[data-health]')?.getAttribute('data-health')).toBe('good')
    expect(screen.getByRole('img', { name: '1 of 8 this wave' })).toBeDefined()
  })

  it('says a run in a row up to 10, and a streak past it', () => {
    expect([3, 6, 10].map(streakWordsOf)).toEqual(['3 in a row!', '6 in a row!', '10 in a row!'])
    expect([15, 25].map(streakWordsOf)).toEqual(['15 Streak!', '25 Streak!'])
  })

  it('rewards 3 in a row with its own sound and the words, large', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    render(<IntervalRush run={RUN} />)
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    // With the first choice always taken, the sizes go unison, 2nd, unison.
    for (const size of [0, 1, 0]) {
      play(600)
      const [key] = lit()
      act(() => keyboardActions.noteOn(whiteKeysUp(key!, size), 90, 'pointer'))
    }
    expect(vi.mocked(playSoundEffect).mock.calls.map(([name]) => name)).toEqual([
      'rightAnswer',
      'rightAnswer',
      'streak',
    ])
    // Up for its time, moving or not, then gone.
    act(() => vi.advanceTimersByTime(STREAK_MS - 100))
    expect(screen.getByText('3 in a row!')).toBeDefined()
    act(() => vi.advanceTimersByTime(100))
    expect(screen.queryByText('3 in a row!')).toBeNull()
    vi.useRealTimers()
  })

  it('blinks the key a landed cube asked for as missed', () => {
    render(<IntervalRush run={RUN} />)
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    play(50)
    const [key] = lit()
    play(fallMsOf(1))
    // A unison asks for the lit key itself.
    expect(useGameMarks.getState().marks[key!]?.role).toBe('missed')
  })

  it('explains the interval once it lands twice, and drops it again once closed', () => {
    render(<IntervalRush run={RUN} />)
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    play(50)
    const [key] = lit()
    play(fallMsOf(1) + 600)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('meter', { name: 'Health' }).getAttribute('aria-valuenow')).toBe(
      String(LIVES - 1),
    )
    play(fallMsOf(1))
    // The first cube is a unison: the lit key itself.
    const hint = screen.getByRole('dialog', { name: 'Unison' })
    expect(hint.querySelector('.interval-hint')?.textContent).toBe(
      `A unison is the same key. Play the lit ${pitchName(key!)} again.`,
    )
    expect(useGameMarks.getState().marks[key!]?.role).toBe('hint')
    // Stopped while it is read.
    play(fallMsOf(1) * 2)
    expect(screen.getByRole('meter', { name: 'Health' }).getAttribute('aria-valuenow')).toBe(
      String(LIVES - 2),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    play(50)
    expect(lit()).toEqual([key])
    act(() => keyboardActions.noteOn(key!, 90, 'pointer'))
    expect(playSoundEffect).toHaveBeenCalledWith('rightAnswer')
  })

  it('goes back to Start when Game over is closed, and again on Play again', () => {
    render(<IntervalRush run={RUN} />)
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    missThrice()
    fireEvent.click(screen.getByRole('button', { name: 'Play again' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('meter', { name: 'Health' }).getAttribute('aria-valuenow')).toBe(
      String(LIVES),
    )
    missThrice()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.getByRole('button', { name: 'Start' })).toBeDefined()
  })
})
