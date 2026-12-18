import { act, cleanup, render, renderHook, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { hushGuide, useGuideVoice } from '@/audio/guide-voice'
import { GuideMeter } from '@/features/areas/GuideMeter'
import { recordingUrl } from '@/lib/recordings'
import { useChallenges, useGuideWhereHandsMove } from '@/state/challenges'
import { useLearningStore } from '@/state/learning-store'

/**
 * Major scale formula: as the hand moves to new keys partway through a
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
    learning().setLesson('major-scale-formula')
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
    reach(13)
    expect(played).toEqual([])
    reach(14)
    expect(played).toEqual([recordingUrl('guide/take-notice-of-the-hand.webm')])
    // The next challenge begins, and later its hand moves again: not said again.
    reach(16)
    reach(18)
    reach(22)
    expect(played).toHaveLength(1)
  })

  it('says nothing in a lesson with no challenges, opened after one that has them', async () => {
    renderHook(() => useGuideWhereHandsMove())
    act(() => {
      learning().reset()
      learning().setLesson('finding-c-and-f')
      learning().start()
    })
    // Every C up the keyboard: the hand moves to each.
    reach(4)
    expect(learning().session).toMatchObject({ status: 'running', stepIndex: 4 })
    // Its recording may be kept from before, so what is said counts, not what is fetched.
    await act(() => new Promise((done) => setTimeout(done, 20)))
    expect(useGuideVoice.getState().speaking).toBeNull()
  })

  it('says nothing in Octaves, whose challenges are its finger crossings', async () => {
    renderHook(() => useGuideWhereHandsMove())
    act(() => {
      learning().reset()
      learning().setLesson('recognizing-octaves')
      learning().start()
    })
    // Past the first crossing, to where the left hand takes over.
    reach(7)
    reach(8)
    await act(() => new Promise((done) => setTimeout(done, 20)))
    expect(useGuideVoice.getState().speaking).toBeNull()
  })

  it('says nothing in Melodic intervals, whose two keys have no fingering to watch', async () => {
    renderHook(() => useGuideWhereHandsMove())
    act(() => {
      learning().reset()
      learning().setLesson('melodic-intervals')
      learning().start()
    })
    // Past the first challenge, where the hand moves to the next pair.
    reach(1)
    reach(2)
    await act(() => new Promise((done) => setTimeout(done, 20)))
    expect(useGuideVoice.getState().speaking).toBeNull()
  })

  it('says it again in the next run', async () => {
    renderHook(() => useGuideWhereHandsMove())
    reach(14)
    await waitFor(() =>
      expect(useGuideVoice.getState().speaking).toBe('take-notice-of-the-hand.webm'),
    )
    act(() => hushGuide())
    act(() => {
      learning().reset()
      learning().start()
    })
    reach(14)
    await waitFor(() =>
      expect(useGuideVoice.getState().speaking).toBe('take-notice-of-the-hand.webm'),
    )
  })

  it('shows a moving waveform while it speaks, with no words, and none after', async () => {
    renderHook(() => useGuideWhereHandsMove())
    render(<GuideMeter />)
    expect(screen.queryByRole('status', { name: 'The guide is speaking' })).toBeNull()
    reach(14)
    const meter = await screen.findByRole('status', { name: 'The guide is speaking' })
    expect(meter.querySelector('button')).toBeNull()
    expect(meter.textContent).toBe('')
    expect(meter.querySelectorAll('.guide-meter__bar').length).toBeGreaterThan(3)
    act(() => hushGuide())
    expect(screen.queryByRole('status', { name: 'The guide is speaking' })).toBeNull()
  })

  it('goes quiet when the run stops', async () => {
    renderHook(() => useGuideWhereHandsMove())
    reach(14)
    await waitFor(() =>
      expect(useGuideVoice.getState().speaking).toBe('take-notice-of-the-hand.webm'),
    )
    act(() => learning().reset())
    expect(useGuideVoice.getState().speaking).toBeNull()
  })
})
