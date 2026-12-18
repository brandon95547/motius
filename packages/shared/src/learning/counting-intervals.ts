import type { NoteRange } from '../domain/device-schemas.js'
import { choiceLesson, question } from './choice-lessons.js'
import type { Exercise } from './exercise.js'
import { key } from './interval-challenges.js'
import { countedOut, whiteKeysBetween } from './lesson-keys.js'

/*
 * Counting intervals: an interval's number is how many letters it spans, both
 * notes counted (every source; Alfred reads it as white keys skipped, one
 * fewer). Two keys are marked, or one for a unison, and the answer is chosen
 * on the stage: nothing to play, and nothing to tell by ear (the user,
 * 2026-11-28). Unison to an octave, each twice: in order of size, then mixed.
 * No 4th or 5th between F and B, which sounds unlike the others. Every key is
 * from the C below middle C to the C above, the keys a phone shows.
 */

const PAIRS: readonly (readonly [number, number])[] = [
  [key('C', 4), key('C', 4)],
  [key('E', 4), key('F', 4)],
  [key('C', 4), key('E', 4)],
  [key('G', 4), key('C', 5)],
  [key('C', 4), key('G', 4)],
  [key('E', 4), key('C', 5)],
  [key('D', 4), key('C', 5)],
  [key('C', 4), key('C', 5)],
  [key('F', 4), key('A', 4)],
  [key('G', 3), key('G', 4)],
  [key('A', 4), key('A', 4)],
  [key('D', 4), key('A', 4)],
  [key('B', 4), key('C', 5)],
  [key('F', 3), key('E', 4)],
  [key('D', 4), key('G', 4)],
  [key('C', 4), key('A', 4)],
]

/** The answers to choose from, by how many letters each spans, from one. */
const OPTIONS = ['Unison', '2nd', '3rd', '4th', '5th', '6th', '7th', 'Octave']

/** What the introduction shows first: every answer over its key, counted from C. */
export const INTERVAL_KEY = {
  keys: ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'],
  names: OPTIONS,
}

/**
 * Under every question, the user's choice of words (2026-12-02, white keys
 * 2026-12-05), then what a unison and an octave are (moved here from under the
 * key chart, 2026-12-05).
 */
const REMINDER =
  'The interval is the number of white keys it spans, counting your starting key as 1. C to E is C, D, E: a 3rd. A unison is two notes on the same key. An octave is the same note, higher or lower on the keyboard.'

/** The lesson's sixteen questions. A pair off the keyboard is left out. */
export function countingIntervals(range: NoteRange): Exercise {
  const steps = PAIRS.filter(([from, to]) => from >= range.low && to <= range.high).map(
    ([from, to], index) => {
      const spanned = whiteKeysBetween(from, to)
      return question(index, 'What interval is this?', {
        keys: [...new Set([from, to])],
        between: spanned.slice(1, -1),
        options: OPTIONS,
        answer: spanned.length - 1,
        says: countedOut(from, to),
        reminder: REMINDER,
      })
    },
  )
  return choiceLesson(
    {
      id: 'lesson:counting-intervals',
      title: 'Counting intervals',
      subtitle: 'Count the letters, both notes included',
      facts: [{ label: 'Intervals', value: 'Unison to an octave' }],
      music: 'silent-waves.m4a',
    },
    steps,
  )
}
