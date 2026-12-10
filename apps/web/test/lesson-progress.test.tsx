import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AudioProvider } from '@/audio/AudioProvider'
import { Stage } from '@/components/Stage'
import { useLearningStore } from '@/state/learning-store'
import { sizeEverything } from './layout-size'

/**
 * Two black keys in Lesson mode: the group to play marked as where to begin,
 * the next ones after it, a group played left in the quiet wash (never filled
 * in green: tried and dropped, the user, 2026-12-03); and a group of three
 * pressed instead said for what it is.
 */

sizeEverything({ width: 1200, height: 400 })

const learning = () => useLearningStore.getState()
const roles = () => {
  const { annotations, exercise } = learning()
  return exercise!.steps.map((step) => annotations[step.notes[0]!]?.role)
}

beforeEach(() =>
  act(() => {
    learning().setLesson('two-black-key-groups')
    learning().setTopic('lesson')
    learning().setMode('learn')
  }),
)
afterEach(() => {
  act(() => learning().reset())
  cleanup()
})

describe('two-black-key groups, played as a lesson', () => {
  it('marks the group to play, and the next ones after it', () => {
    expect(roles()).toEqual(['target', 'upcoming', 'upcoming', 'upcoming', 'upcoming'])
  })

  it('keeps a group played lit in the same shade, not filled in', () => {
    act(() => {
      learning().start()
      for (const note of learning().exercise!.steps[0]!.notes) learning().noteOn(note)
    })
    expect(roles()).toEqual(['upcoming', 'target', 'upcoming', 'upcoming', 'upcoming'])
  })

  it('says a group of three is three, and says nothing for a white key', () => {
    render(
      <AudioProvider>
        <Stage />
      </AudioProvider>,
    )
    act(() => learning().start())
    act(() => learning().noteOn(54)) // F♯, in a group of three
    expect(screen.getByText("That's three. Look for a pair.")).toBeDefined()
    act(() => learning().noteOn(60)) // C, a white key
    expect(screen.queryByText("That's three. Look for a pair.")).toBeNull()
  })

  it('lights every key of a longer lesson at once, in one shade', () => {
    act(() => learning().setLesson('notes-a-through-g'))
    const all = roles()
    expect(all[0]).toBe('target')
    expect(all.slice(1).every((role) => role === 'upcoming')).toBe(true)
    act(() => {
      learning().start()
      for (const note of learning().exercise!.steps[0]!.notes) learning().noteOn(note)
    })
    expect(roles()[0]).toBe('upcoming')
  })
})
