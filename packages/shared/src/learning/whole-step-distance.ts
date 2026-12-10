import type { NoteRange } from '../domain/device-schemas.js'
import { choiceLesson, halfStepsCounted, question } from './choice-lessons.js'
import type { Exercise } from './exercise.js'
import { key } from './interval-challenges.js'
import { LETTER_OF } from './lesson-keys.js'

/*
 * Measuring distance in whole steps (the user, 2026-12-10): the lesson after
 * Measuring distance in half steps, asked the same way. Two white keys are
 * marked and the answer, ½ to 6 whole steps, is chosen on the stage. A whole
 * step is two keys, so every second key after the first is counted, and a key
 * left over is half a whole step: the halves Major, minor and perfect intervals
 * later gives the 4th and 5th in (2½, 3½). Each answer once, in a mixed order
 * so no answer is the last plus a half. Once answered, every second key shows
 * its count, and a last key left over its half. Every key is from middle C to
 * the C above; where a size has more than one pair there, it is not the one
 * the half-step lesson asks.
 */

const PAIRS: readonly (readonly [number, number])[] = [
  [key('F', 4), key('A', 4)],
  [key('G', 4), key('A', 4)],
  [key('D', 4), key('G', 4)],
  [key('B', 4), key('C', 5)],
  [key('D', 4), key('A', 4)],
  [key('A', 4), key('C', 5)],
  [key('C', 4), key('C', 5)],
  [key('F', 4), key('B', 4)],
  [key('D', 4), key('B', 4)],
  [key('C', 4), key('B', 4)],
  [key('E', 4), key('C', 5)],
  [key('D', 4), key('C', 5)],
]

/** Half steps as whole steps: 5 is `2½`, 1 is `½`. */
const inWholeSteps = (halfSteps: number) =>
  `${halfSteps >= 2 ? Math.floor(halfSteps / 2) : ''}${halfSteps % 2 ? '½' : ''}`

/** `½ whole step`, `1 whole step`, `2½ whole steps`. */
const wholeSteps = (halfSteps: number) =>
  `${inWholeSteps(halfSteps)} whole ${halfSteps <= 2 ? 'step' : 'steps'}`

const OPTIONS = Array.from({ length: 12 }, (_, at) => inWholeSteps(at + 1))

const nameOf = (note: number) => LETTER_OF[note % 12]!

/** The lesson's twelve questions. A pair off the keyboard is left out. */
export function wholeStepDistance(range: NoteRange): Exercise {
  const steps = PAIRS.filter(([from, to]) => from >= range.low && to <= range.high).map(
    ([from, to], index) => {
      const { count, between } = halfStepsCounted(from, to)
      // Every second key counted, and the last, where one is left over, as its half.
      const counted = Array.from({ length: count }, (_, at) => at + 1).filter(
        (at) => at % 2 === 0 || at === count,
      )
      return question(index, `How many whole steps from ${nameOf(from)} to ${nameOf(to)}?`, {
        keys: [from, to],
        between,
        options: OPTIONS,
        answer: count - 1,
        says: `${wholeSteps(count)}: ${nameOf(from)} to ${nameOf(to)}.`,
        counts: Object.fromEntries(counted.map((at) => [from + at, inWholeSteps(at)])),
      })
    },
  )
  return choiceLesson(
    {
      id: 'lesson:whole-step-distance',
      title: 'Measuring distance in whole steps',
      subtitle: 'Count every second key after the first',
      facts: [{ label: 'Distances', value: '½ to 6 whole steps' }],
      music: 'silent-waves.m4a',
    },
    steps,
  )
}
