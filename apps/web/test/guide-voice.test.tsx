import { act, cleanup, render, renderHook, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { hushGuide, useGuideVoice } from '@/audio/guide-voice'
import { GuideMeter } from '@/features/areas/GuideMeter'
import { recordingUrl } from '@/lib/recordings'
import { useChallenges, useGuideWhereHandsMove } from '@/state/challenges'
import { useLearningStore } from '@/state/learning-store'

/**
 * Melodic intervals: as the hand moves to new keys partway through a
 * challenge, the guide says so, with its waveform moving and nothing to press.
 */
const played: string[] = []
const fakeContext = {
  currentTime: 0,
  destination: {},
  decodeAudioData: () => Promise.resolve({ duration: 2 }),
  createAnalyser: () => ({
    fftSize: 0,
    smoothingTimeConstant: 0,
    connect: (next: unknown) => next,
    getByteFrequencyData: () => {},
  }),
  createBufferSource: () => ({
    buffer: null,
    onended: null,
    connect: (next: unknown) => next,
    start: () => {},
    stop: () => {},
  }),
}
vi.mock('@/audio/click', () => ({
  clickContext: () => fakeContext,
  wakeClickContext: () => {},
}))

const learning = () => useLearningStore.getState()
const reach = (step: number) =>
  act(() =>
    useLearningStore.setState((state) => ({ session: { ...state.session, stepIndex: step } })),
  )

beforeEach(() => {
  played.length = 0
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => {
      played.push(url)
      return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) })
    }),
  )
  useChallenges.setState({ begun: null, asked: null })
  act(() => {
    learning().setLesson('melodic-intervals')
    learning().setTopic('lesson')
    learning().setMode('learn')
    learning().start()
  })
})
afterEach(() => {
  act(() => {
    hushGuide()
    learning().reset()
  })
  vi.unstubAllGlobals()
  cleanup()
})

describe('the guide', () => {
  it('says to move the hand once a run, at its first new keys within a challenge', () => {
    renderHook(() => useGuideWhereHandsMove())
    reach(1)
    expect(played).toEqual([])
    reach(2)
    expect(played).toEqual([recordingUrl('guide/take-notice-of-the-hand.mp3')])
    // The next challenge begins, and later its hand moves again: not said again.
    reach(4)
    reach(6)
    reach(10)
    expect(played).toHaveLength(1)
  })

  it('says it again in the next run', async () => {
    renderHook(() => useGuideWhereHandsMove())
    reach(2)
    await waitFor(() =>
      expect(useGuideVoice.getState().speaking).toBe('take-notice-of-the-hand.mp3'),
    )
    act(() => hushGuide())
    act(() => {
      learning().reset()
      learning().start()
    })
    reach(2)
    await waitFor(() =>
      expect(useGuideVoice.getState().speaking).toBe('take-notice-of-the-hand.mp3'),
    )
  })

  it('shows a moving waveform while it speaks, with no words, and none after', async () => {
    renderHook(() => useGuideWhereHandsMove())
    render(<GuideMeter />)
    expect(screen.queryByRole('status', { name: 'The guide is speaking' })).toBeNull()
    reach(2)
    const meter = await screen.findByRole('status', { name: 'The guide is speaking' })
    expect(meter.querySelector('button')).toBeNull()
    expect(meter.textContent).toBe('')
    expect(meter.querySelectorAll('.guide-meter__bar').length).toBeGreaterThan(3)
    act(() => hushGuide())
    expect(screen.queryByRole('status', { name: 'The guide is speaking' })).toBeNull()
  })

  it('goes quiet when the run stops', async () => {
    renderHook(() => useGuideWhereHandsMove())
    reach(2)
    await waitFor(() =>
      expect(useGuideVoice.getState().speaking).toBe('take-notice-of-the-hand.mp3'),
    )
    act(() => learning().reset())
    expect(useGuideVoice.getState().speaking).toBeNull()
  })
})
