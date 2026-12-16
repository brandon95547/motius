import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ChallengeDialog } from '@/features/areas/ChallengeDialog'
import { openLessonAbout } from '@/features/areas/Lessons'
import { playSoundEffect } from '@/audio/sound-effects'
import { challengeWaiting, useChallenges } from '@/state/challenges'
import { useFallingStore } from '@/state/falling-store'
import { usePanelStore } from '@/state/panel-store'
import { useLearningStore } from '@/state/learning-store'

vi.mock('@/audio/sound-effects', () => ({ playSoundEffect: vi.fn() }))

/**
 * Melodic intervals, in challenges: before each, a dialog says what to play
 * and the falling notes hold until Begin. A short sound plays as it appears.
 */
const learning = () => useLearningStore.getState()
const challenge = () => screen.queryByRole('dialog', { name: /^Challenge \d of 9$/ })
// Challenge 1: C twice, then D to E, around middle C.
const FIRST = [60, 60, 62, 64]

beforeEach(() => {
  useChallenges.setState({ begun: null, asked: null })
  usePanelStore.setState({ panel: null })
  vi.mocked(playSoundEffect).mockClear()
  act(() => {
    learning().setLesson('melodic-intervals')
    learning().setTopic('lesson')
    learning().setMode('learn')
  })
})
afterEach(() => {
  act(() => learning().reset())
  cleanup()
})

describe('a lesson in challenges', () => {
  it('says each challenge before it, read aloud or with a sound, and holds until Begin', () => {
    render(<ChallengeDialog />)
    act(() => learning().start())
    expect(screen.getByRole('dialog', { name: 'Challenge 1 of 9' }).textContent).toContain(
      'Play the interval of a unison, on C twice. Then the interval of a 2nd, going up from D to E.',
    )
    expect(challengeWaiting()).toBe(true)

    // Each interval drawn on its keys, lit in the hand's color.
    expect(screen.getByRole('img', { name: 'Unison' })).toBeDefined()
    expect(screen.getByRole('img', { name: 'D up to E' })).toBeDefined()
    // C once for the unison, then D and E.
    const lit = document.querySelectorAll('.key-row__white[data-lit="true"]')
    expect(lit).toHaveLength(3)
    fireEvent.click(screen.getByRole('button', { name: 'Begin' }))
    expect(challenge()).toBeNull()
    expect(challengeWaiting()).toBe(false)

    // Challenge 1 has its recording, read in place of the sound; challenge 2 has none.
    act(() => FIRST.slice(0, 3).forEach((note) => learning().noteOn(note)))
    expect(playSoundEffect).not.toHaveBeenCalled()
    act(() => learning().noteOn(FIRST[3]!))
    expect(playSoundEffect).toHaveBeenCalledTimes(1)
    expect(playSoundEffect).toHaveBeenLastCalledWith('challenge')
    expect(screen.getByRole('dialog', { name: 'Challenge 2 of 9' }).textContent).toContain(
      'from G to F',
    )
  })

  it('goes back to a played challenge from its dot, and to none still to come', () => {
    useFallingStore.setState({ sentTo: null })
    render(<ChallengeDialog />)
    act(() => learning().start())
    // On challenge 1, nothing is behind it.
    expect(screen.queryByRole('button', { name: /^Back to challenge/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Begin' }))
    act(() => FIRST.forEach((note) => learning().noteOn(note)))
    expect(screen.getByRole('dialog', { name: 'Challenge 2 of 9' })).toBeDefined()
    const dots = screen.getAllByRole('button', { name: /^Back to challenge/ })
    expect(dots.map((dot) => dot.getAttribute('aria-label'))).toEqual(['Back to challenge 1'])

    fireEvent.click(dots[0]!)
    expect(screen.getByRole('dialog', { name: 'Challenge 1 of 9' })).toBeDefined()
    expect(screen.getByRole('button', { name: 'Begin' })).toBeDefined()
    expect(learning().session).toMatchObject({ status: 'running', stepIndex: 0 })
    // The falling notes are sent back to its first step.
    expect(useFallingStore.getState().sentTo).toBe(0)
    expect(challengeWaiting()).toBe(true)
  })

  it('comes back from the info button, with the introduction a click from it', () => {
    render(<ChallengeDialog />)
    act(() => learning().start())
    fireEvent.click(screen.getByRole('button', { name: 'Begin' }))
    act(() => learning().noteOn(FIRST[0]!))

    vi.mocked(playSoundEffect).mockClear()
    act(() => openLessonAbout())
    expect(screen.getByRole('dialog', { name: 'Challenge 1 of 9' })).toBeDefined()
    expect(playSoundEffect).not.toHaveBeenCalled()
    expect(challengeWaiting()).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(challenge()).toBeNull()
    expect(challengeWaiting()).toBe(false)
    expect(learning().session.completedSteps).toBe(1)
    expect(usePanelStore.getState().panel).toBeNull()

    act(() => openLessonAbout())
    fireEvent.click(screen.getByRole('button', { name: 'Lesson introduction' }))
    expect(challenge()).toBeNull()
    expect(usePanelStore.getState().panel).toBe('lesson')
  })

  it('leaves the info button to the introduction before a run', () => {
    act(() => openLessonAbout())
    expect(usePanelStore.getState().panel).toBe('lesson')
  })

  it('shows none in Practice, which keeps time', () => {
    act(() => learning().setMode('practice'))
    render(<ChallengeDialog />)
    act(() => learning().start())
    expect(challenge()).toBeNull()
    expect(challengeWaiting()).toBe(false)
  })
})

describe('Notes A to G in challenges', () => {
  const sounds = (name: string) =>
    vi.mocked(playSoundEffect).mock.calls.filter(([each]) => each === name).length
  const last = () =>
    (vi.mocked(HTMLMediaElement.prototype.play).mock.contexts.at(-1) as HTMLAudioElement).src
  const begin = () => fireEvent.click(screen.getByRole('button', { name: 'Begin' }))
  const play = (notes: number[]) => act(() => notes.forEach((note) => learning().noteOn(note)))

  beforeEach(() => {
    globalThis.localStorage.clear()
    act(() => learning().setLesson('notes-a-through-g'))
  })

  it('draws its keys, then each crossing with its hand, reading the recorded ones', () => {
    render(<ChallengeDialog />)
    act(() => learning().start())
    expect(screen.getByRole('img', { name: 'Play A, B, C, D, E' })).toBeDefined()
    expect(sounds('challenge')).toBe(1)
    begin()

    // The left hand A to E: then 3 over to F, in the user's own words and voice.
    play([45, 47, 48, 50, 52])
    expect(screen.getByRole('img', { name: 'Finger 3 moves over the thumb to F.' })).toBeDefined()
    expect(screen.getByRole('dialog').textContent).toContain('Finger crossings are highlighted')
    expect(last()).toMatch(/\/narration\/finger-3-over-to-f-2\.webm$/)
    // Its recording in place of the appear sound, so the two never play over each other.
    expect(sounds('challenge')).toBe(1)
    begin()

    play([53, 55, 57])
    expect(last()).toMatch(/\/narration\/right-hand-starts\.webm$/)
    begin()
    play([57, 59, 60])
    expect(screen.getByRole('img', { name: 'The thumb moves under the hand to D.' })).toBeDefined()
    expect(last()).toMatch(/\/narration\/thumb-under-to-d-3\.webm$/)
  })

  it('reads a challenge again each time it comes up', () => {
    render(<ChallengeDialog />)
    act(() => learning().start())
    begin()
    play([45, 47, 48, 50, 52])
    begin()
    const before = vi.mocked(HTMLMediaElement.prototype.play).mock.calls.length
    act(() => openLessonAbout())
    expect(vi.mocked(HTMLMediaElement.prototype.play).mock.calls.length).toBe(before + 1)
    expect(last()).toMatch(/\/narration\/finger-3-over-to-f-2\.webm$/)
  })

  it('stays away once Show next time is unticked, only that one, until it is ticked again', () => {
    const box = () => screen.getByRole<HTMLInputElement>('checkbox', { name: 'Show next time' })
    const run = () => {
      act(() => {
        learning().reset()
        learning().start()
      })
    }
    render(<ChallengeDialog />)
    run()
    expect(box().checked).toBe(true)
    fireEvent.click(box())
    begin()

    run()
    expect(challengeWaiting()).toBe(false)
    expect(screen.queryByRole('dialog')).toBeNull()
    // The next one still shows, its own box ticked.
    play([45, 47, 48, 50, 52])
    expect(box().checked).toBe(true)

    // Its dot still opens it, the box as it was left. Ticked, it is back.
    fireEvent.click(screen.getByRole('button', { name: 'Back to challenge 1' }))
    expect(box().checked).toBe(false)
    fireEvent.click(box())
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    run()
    expect(screen.getByRole('dialog', { name: 'Challenge 1 of 4' })).toBeDefined()
  })
})
