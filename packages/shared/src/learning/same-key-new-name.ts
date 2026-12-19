import type { NoteRange } from '../domain/device-schemas.js'
import type { Exercise } from './exercise.js'
import {
  answersOf,
  type Challenge,
  drawn,
  FOURTH_AND_FIFTH,
  inKey,
  p,
  qualityLesson,
  unkeyed,
} from './quality-challenges.js'

/*
 * Enharmonic intervals (the user, 2026-12-09; first named Same key, new name,
 * which its id still says): the lesson after Augmented and
 * diminished intervals, which spells every black key as a sharp. Here the key
 * changes to D-flat major, which uses G♭ in place of G, so the black key the
 * last lesson called F♯ is called G♭, and C to it is a diminished 5th, not an
 * augmented 4th. The student meets the second name only once the first is
 * learned, and told why it changed. Every black key here is a flat.
 *
 * It goes: the diminished 5th and augmented 4th in D-flat major, each question
 * lighting its key's scale and naming the key only on G♭; notes lowered on the way down, from no key; the diminished
 * 7th, from the minor 7th; then all of them, mixed.
 */

const CHALLENGES: readonly Challenge[] = [
  {
    tags: ['D-flat major', 'Diminished 5th', 'Augmented 4th'],
    // The user's words; letters, not letter steps, as every lesson counts (2026-12-18).
    text: 'In D-flat major, the distance from C to G♭ is the same as from G♭ to C, but the letter names change what we call the interval: five letters make it a diminished 5th, and four letters make it an augmented 4th.',
    narration: 'same-key-challenge-1.webm',
    shows: [p('C', 4, 'G', 4), p('C', 4, 'G♭', 4), p('G♭', 4, 'C', 5)],
    answers: FOURTH_AND_FIFTH,
    pairs: inKey(
      'D-flat major',
      p('C', 4, 'G♭', 4),
      p('D♭', 4, 'A♭', 4),
      p('G♭', 4, 'C', 5),
      p('E♭', 4, 'A♭', 4),
      p('F', 4, 'C', 5),
      p('A♭', 3, 'D♭', 4),
      p('B♭', 3, 'E♭', 4),
      p('C', 4, 'F', 4),
    ),
  },
  {
    tags: ['Diminished 5th'],
    // Made simpler, the user's pick (2026-12-17).
    text: 'Name the following intervals. D to A is a perfect 5th. Lowering the A to A♭ makes it a diminished 5th.',
    shows: [p('D', 4, 'A', 4), p('D', 4, 'A♭', 4)],
    answers: FOURTH_AND_FIFTH,
    pairs: unkeyed(
      p('D', 4, 'A♭', 4),
      p('A', 3, 'E♭', 4),
      p('F', 4, 'C', 5),
      p('G', 4, 'D♭', 5),
      p('E', 4, 'B♭', 4),
      p('D', 4, 'A', 4),
      p('B', 3, 'F', 4),
    ),
  },
  {
    tags: ['Diminished 7th'],
    text: 'Name the following intervals. Minor intervals can be diminished too. Lower the top key a half step: E to D is a minor 7th, and E to D♭ is a diminished 7th.',
    shows: [p('E', 4, 'D', 5), p('E', 4, 'D♭', 5)],
    answers: answersOf('Diminished 5th', 'Perfect 5th', 'Diminished 7th', 'Minor 7th'),
    pairs: unkeyed(
      p('E', 4, 'D♭', 5),
      p('G', 3, 'F', 4),
      p('B', 3, 'A♭', 4),
      p('C', 4, 'G♭', 4),
      p('D', 4, 'C', 5),
      p('A', 3, 'G♭', 4),
      p('F', 4, 'C', 5),
    ),
  },
  {
    tags: ['Diminished', 'Augmented', 'Perfect', 'Minor'],
    text: "Now all of them, mixed. When a question names a key, like D-flat major, use that key's flats. Count the letters for the number, then the half steps for the quality.",
    shows: [],
    answers: answersOf(
      'Perfect 4th',
      'Augmented 4th',
      'Diminished 5th',
      'Perfect 5th',
      'Diminished 7th',
      'Minor 7th',
    ),
    pairs: [
      ...inKey('D-flat major', p('C', 4, 'G♭', 4), p('G♭', 4, 'C', 5)),
      ...unkeyed(p('D', 4, 'A♭', 4), p('E', 4, 'D♭', 5)),
      ...inKey('D-flat major', p('A♭', 3, 'D♭', 4), p('C', 4, 'B♭', 4)),
      ...unkeyed(p('B', 3, 'A♭', 4), p('A', 3, 'E♭', 4)),
      ...inKey('D-flat major', p('D♭', 4, 'A♭', 4)),
      ...unkeyed(p('G', 3, 'F', 4)),
    ],
  },
]

/**
 * What the introduction draws: the last lesson's F♯, and the same key as G♭.
 */
export const INTRODUCED = [p('C', 4, 'F♯', 4), p('C', 4, 'G♭', 4)].map((pair) => drawn(pair))

/** Enharmonic intervals: its questions, in its challenges. */
export function sameKeyNewName(range: NoteRange): Exercise {
  return qualityLesson(
    range,
    {
      id: 'lesson:same-key-new-name',
      title: 'Enharmonic intervals',
      subtitle: 'Flats in D-flat major',
      facts: [{ label: 'Intervals', value: 'Augmented 4th to diminished 7th' }],
    },
    CHALLENGES,
  )
}
