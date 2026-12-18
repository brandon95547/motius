import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StepChoice } from '@/features/areas/StepChoice'
import { playSoundEffect } from '@/audio/sound-effects'
import { remindThenRun, useHandsReminder } from '@/state/hands-reminder'
import { useLearningStore } from '@/state/learning-store'

vi.mock('@/audio/sound-effects', () => ({ playSoundEffect: vi.fn() }))

/**
 * Counting intervals: the stage asks which interval two marked keys make, and
 * the answer is chosen there, with nothing to play.
 */
const learning = () => useLearningStore.getState()
const button = (name: string) => screen.getByRole('button', { name })
const marked = () => Object.keys(learning().annotations).map(Number)

beforeEach(() => {
  act(() => {
    learning().setLesson('counting-intervals')
    learning().setTopic('lesson')
    learning().setMode('learn')
  })
})
afterEach(() => {
  act(() => learning().reset())
  cleanup()
})

describe('a question with answers to choose from', () => {
  it('stays on a wrong answer, and on the right one counts the letters and offers the next', () => {
    render(<StepChoice />)
    act(() => {
      learning().start()
      // On to the third question, C to E.
      for (const option of [0, 1]) {
        learning().choose(option)
        learning().next()
      }
    })
    expect(screen.getByText('What interval is this?')).toBeDefined()
    expect(marked()).toEqual([60, 64])

    fireEvent.click(button('5th'))
    expect(button('5th').dataset.result).toBe('wrong')
    expect(screen.getByRole('status').textContent).toBe('Not that one. Count again.')
    expect(screen.queryByRole('button', { name: 'Next' })).toBeNull()
    // The miss cue for a wrong one.
    expect(playSoundEffect).toHaveBeenCalledExactlyOnceWith('miss')
    vi.mocked(playSoundEffect).mockClear()

    fireEvent.click(button('3rd'))
    expect(button('3rd').dataset.result).toBe('right')
    expect(screen.getByRole('status').textContent).toBe('C, D, E: three letters, a 3rd')
    // The key between the two is marked now.
    expect(marked()).toEqual([60, 62, 64])
    expect(playSoundEffect).toHaveBeenCalledExactlyOnceWith('rightAnswer')

    fireEvent.click(button('Next'))
    expect(learning().session).toMatchObject({ completedSteps: 3, mistakes: 1, chosen: [] })
  })

  it('says why a wrong answer is wrong, where the question knows', () => {
    act(() => learning().setLesson('interval-qualities'))
    render(<StepChoice />)
    act(() => {
      learning().start()
      // On to the second question, D to F: a minor 3rd.
      learning().choose(1)
      learning().next()
    })
    fireEvent.click(button('Major 3rd'))
    expect(screen.getByRole('status').textContent).toBe(
      'D to F is 3 half steps, a half step less than two whole steps, so this is a minor 3rd.',
    )
  })

  it('keeps a key of the answers beside the question, where the lesson gives one', () => {
    act(() => learning().setLesson('interval-qualities'))
    render(<StepChoice />)
    act(() => learning().start())
    const key = screen.getByRole('complementary', { name: 'Interval sizes' })
    expect(key.querySelectorAll('dt')).toHaveLength(2)
    expect(key.textContent).toContain('Major 3rd4 half steps')
  })

  it('opens the key from Sizes where the stage is small, and puts it away on a tap elsewhere or Escape', () => {
    act(() => learning().setLesson('interval-qualities'))
    render(<StepChoice />)
    act(() => learning().start())
    const sizes = button('Sizes')
    const key = screen.getByRole('complementary', { name: 'Interval sizes' })
    expect(sizes.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(sizes)
    expect(sizes.getAttribute('aria-expanded')).toBe('true')
    expect(key.dataset.open).toBe('true')
    // A tap inside it leaves it open.
    fireEvent.pointerDown(key)
    expect(key.dataset.open).toBe('true')
    fireEvent.pointerDown(document.body)
    expect(key.dataset.open).toBe('false')
    fireEvent.click(sizes)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(key.dataset.open).toBe('false')
  })

  it('has no key where the lesson gives none, and shows its reminder under the question', () => {
    render(<StepChoice />)
    act(() => learning().start())
    expect(screen.queryByRole('complementary')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Sizes' })).toBeNull()
    expect(screen.getByText(/counting your starting key as 1/).textContent).toContain(
      'C to E is C, D, E: a 3rd.',
    )
  })

  it('starts with no word on the hands, as nothing falls', () => {
    useHandsReminder.setState({ show: true, waiting: null })
    let ran = false
    remindThenRun(() => (ran = true))
    expect(ran).toBe(true)
    expect(useHandsReminder.getState().waiting).toBeNull()
  })
})
