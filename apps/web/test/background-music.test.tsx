import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MusicButton } from '@/ui/MusicButton'
import {
  DIM_MS,
  DIMMED_VOLUME,
  MUSIC_VOLUME,
  lessonMusicUrl,
  useBackgroundMusic,
  useMusicOn,
} from '@/audio/background-music'
import { lessonExercise, loadLessons } from '@motius/shared'

/** Every <audio> made, standing in for the browser's. */
let made: FakeAudio[] = []
class FakeAudio {
  loop = false
  volume = 1
  src = ''
  play = vi.fn(() => Promise.resolve())
  pause = vi.fn()
  constructor() {
    made.push(this)
  }
}

function Game({ playing, dimmed }: { playing: boolean; dimmed?: boolean }) {
  useBackgroundMusic('/music.m4a', playing, dimmed)
  return null
}

beforeEach(() => {
  made = []
  vi.stubGlobal('Audio', FakeAudio)
  localStorage.clear()
  useMusicOn.setState({ on: true })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('A game’s background music', () => {
  it('asks for nothing before Start, then loops at half volume while the game plays', () => {
    const { rerender } = render(<Game playing={false} />)
    expect(made).toHaveLength(0)
    rerender(<Game playing />)
    expect(made).toHaveLength(1)
    expect(made[0]!.volume).toBe(MUSIC_VOLUME)
    expect(MUSIC_VOLUME).toBe(0.5)
    expect(made[0]!.loop).toBe(true)
    expect(made[0]!.play).toHaveBeenCalledOnce()
    // Game over.
    rerender(<Game playing={false} />)
    expect(made[0]!.pause).toHaveBeenCalled()
  })

  it('stops and starts again with the bar’s music button, which is lit while it is on', () => {
    render(
      <>
        <Game playing />
        <MusicButton />
      </>,
    )
    const button = screen.getByRole('button', { name: 'Background music on' })
    expect(button.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(button)
    expect(made[0]!.pause).toHaveBeenCalled()
    const off = screen.getByRole('button', { name: 'Background music off' })
    expect(off.getAttribute('aria-pressed')).toBe('false')
    expect(localStorage.getItem('motius.gameMusic')).toBe('off')
    fireEvent.click(off)
    expect(made[0]!.play).toHaveBeenCalledTimes(2)
  })

  it('fades down while dimmed, and back up after', () => {
    vi.useFakeTimers()
    try {
      const { rerender } = render(<Game playing />)
      const audio = made[0]!
      rerender(<Game playing dimmed />)
      act(() => vi.advanceTimersByTime(DIM_MS / 2))
      expect(audio.volume).toBeLessThan(MUSIC_VOLUME)
      expect(audio.volume).toBeGreaterThan(DIMMED_VOLUME)
      act(() => vi.advanceTimersByTime(DIM_MS))
      expect(audio.volume).toBeCloseTo(DIMMED_VOLUME)
      expect(audio.pause).not.toHaveBeenCalled()
      rerender(<Game playing />)
      act(() => vi.advanceTimersByTime(DIM_MS))
      expect(audio.volume).toBeCloseTo(MUSIC_VOLUME)
    } finally {
      vi.useRealTimers()
    }
  })

  it('plays nothing while it is off', () => {
    act(() => useMusicOn.setState({ on: false }))
    render(<Game playing />)
    expect(made).toHaveLength(0)
  })
})

describe('A lesson’s background music', () => {
  it('is Silent Waves for Measuring distance in half steps and Counting intervals, a file the app serves', async () => {
    await loadLessons('half-step-distance')
    await loadLessons('counting-intervals')
    const music = lessonExercise('half-step-distance')!.music!
    expect(music).toBe('silent-waves.m4a')
    expect(lessonExercise('counting-intervals')!.music).toBe(music)
    expect(lessonMusicUrl(music)).toBeTruthy()
    expect(lessonMusicUrl('no-such-track.m4a')).toBeUndefined()
  })
})
