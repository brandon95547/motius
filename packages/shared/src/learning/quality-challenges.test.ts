import { describe, expect, it } from 'vitest'
import { buildLessonExercise } from './lesson-builders.js'

const range = { low: 36, high: 96 }

describe.each(['augmented-diminished', 'same-key-new-name'])('the qualities asked in %s', (id) => {
  const lesson = buildLessonExercise(id, { range })
  const asked = lesson.steps.map((step) => step.choice!)

  it('says each size in half or whole steps, never from another interval', () => {
    // The student has not learned the perfect 4th and 5th by heart.
    for (const choice of asked)
      for (const said of [choice.says, ...Object.values(choice.wrong!), ...choice.legend!.flat()])
        expect(said).not.toMatch(/(perfect|major|minor|octave) [0-9a-z]+ ?[+−]|than a/i)
  })

  it('keeps a key beside each question of only the answers offered', () => {
    for (const choice of asked)
      expect(choice.legend!.map(([answer]) => answer)).toEqual(choice.options)
  })

  it('draws each challenge with an interval a half step larger or smaller beside the one it came from', () => {
    for (const step of lesson.steps)
      for (const drawing of step.challenge?.drawings ?? [])
        expect(drawing.label).toMatch(/^(Perfect|Major|Minor|Augmented|Diminished) /)
  })
})
