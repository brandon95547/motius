import type { NoteRange } from '../domain/device-schemas.js'
import {
  choiceLesson,
  halfSteps,
  halfStepsCounted,
  question,
  STEP_SIZES,
} from './choice-lessons.js'
import type { Exercise } from './exercise.js'
import { key } from './interval-challenges.js'
import { LETTER_OF } from './lesson-keys.js'

/*
 * Measuring distance in half steps, as the user approved it (2026-11-29): two
 * white keys are marked and the answer, 1 to 12, is chosen on the stage, as in
 * Counting intervals. The key started on is not counted: every key after it,
 * black or white, is one half step. Each answer once, in a mixed order so no
 * answer follows from the one before (user, 2026-11-30); E to G comes after E
 * to F, where it might be taken for two. Once answered, the keys between light
 * up. Every key is from middle C to the C above.
 */

const PAIRS: readonly (readonly [number, number])[] = [
  [key('C', 4), key('D', 4)],
  [key('C', 4), key('F', 4)],
  [key('E', 4), key('F', 4)],
  [key('C', 4), key('E', 4)],
  [key('C', 4), key('A', 4)],
  [key('E', 4), key('G', 4)],
  [key('C', 4), key('G', 4)],
  [key('C', 4), key('C', 5)],
  [key('F', 4), key('B', 4)],
  [key('D', 4), key('C', 5)],
  [key('E', 4), key('C', 5)],
  [key('C', 4), key('B', 4)],
]

const OPTIONS = Array.from({ length: 12 }, (_, at) => String(at + 1))

const nameOf = (note: number) => LETTER_OF[note % 12]!

/** The lesson's twelve questions. A pair off the keyboard is left out. */
export function halfStepDistance(range: NoteRange): Exercise {
  const steps = PAIRS.filter(([from, to]) => from >= range.low && to <= range.high).map(
    ([from, to], index) => {
      const { count, between } = halfStepsCounted(from, to)
      return question(index, `How many half steps from ${nameOf(from)} to ${nameOf(to)}?`, {
        keys: [from, to],
        between,
        options: OPTIONS,
        answer: count - 1,
        says: `${halfSteps(count)}: ${nameOf(from)} to ${nameOf(to)}.`,
        ...STEP_SIZES,
      })
    },
  )
  return choiceLesson(
    {
      id: 'lesson:half-step-distance',
      title: 'Measuring distance in half steps',
      subtitle: 'Count every key after the first',
      facts: [{ label: 'Distances', value: '1 to 12 half steps' }],
      music: 'silent-waves.m4a',
    },
    steps,
  )
}
