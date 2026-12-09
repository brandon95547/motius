import { act, cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { loadLessons } from '@motius/shared'
import { NoteNamesAbove } from '@/features/keyboard/NoteNamesAbove'
import { buildLayout } from '@/lib/keyboard-layout'
import { useLearningStore } from '@/state/learning-store'

const learning = () => useLearningStore.getState()
afterEach(() => {
  act(() => learning().reset())
  cleanup()
})

describe('the black keys’ names above the keyboard', () => {
  it('names only the keys a spelled question asks about: G♭, not every F♯ beside it', async () => {
    await loadLessons('same-key-new-name')
    act(() => {
      learning().setLesson('same-key-new-name')
      learning().setTopic('lesson')
      learning().setMode('learn')
    })
    act(() => learning().start())
    const steps = learning().exercise!.steps
    const flat = steps.findIndex((step) => step.choice?.names?.[66] === 'G♭')
    for (let at = 0; at < flat; at++)
      act(() => {
        learning().choose(steps[at]!.choice!.answer)
        learning().next()
      })
    const { container } = render(<NoteNamesAbove layout={buildLayout({ low: 48, high: 84 })} />)
    const names = [...container.querySelectorAll('.key-names__name')]
      .map((each) => each.textContent)
      .filter(Boolean)
    expect(names).toEqual(['G♭'])
  })
})
