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
 * Augmented and diminished intervals (the user, 2026-12-07), built as Major,
 * minor and perfect intervals is: one lesson in challenges, each teaching one
 * idea in its dialog, drawn on the keys, then asking about it on the stage.
 * Taught by size: augmented is a perfect or major interval a half step
 * larger, diminished a perfect one a half step smaller, and the letters, so the
 * number, stay the same (Alfred's Essentials pp. 58–59, Benward and Saker pp.
 * 58–59, in the knowledge base's `data/intervals.json`).
 *
 * One name for every black key (the user, 2026-12-09): this lesson plays in
 * keys that use sharps and spells every black key as one, so no key has two
 * names in it. The key that names it G♭ is the next lesson's, Enharmonic
 * intervals, which starts from this one's F♯. It goes: the augmented 4th and
 * diminished 5th on the white keys in C major, then with F♯ in G major, each
 * question lighting its key's scale and naming the key only on F♯; notes raised on the way up, from no key (the
 * augmented 5th and unison); the augmented 2nd; then all of them, mixed.
 */

const CHALLENGES: readonly Challenge[] = [
  {
    tags: ['C major', 'Augmented 4th', 'Diminished 5th'],
    text: "Name the following intervals. We're playing in C major, which uses only the white keys. F to B is a 4th, F G A B, but it is 3 whole steps, a half step more than a perfect 4th: an augmented 4th. B to F is a diminished 5th, a half step less than the perfect 5th, B to F♯.",
    narration: 'augmented-4th-and-diminished-5th.webm',
    // White keys alone, as C major is: a perfect 4th and 5th from the same
    // key would need a black one (F to B♭, B to F♯), 2026-12-17.
    shows: [p('C', 4, 'F', 4), p('F', 4, 'B', 4), p('C', 4, 'G', 4), p('B', 3, 'F', 4)],
    answers: FOURTH_AND_FIFTH,
    pairs: inKey(
      'C major',
      p('F', 4, 'B', 4),
      p('C', 4, 'G', 4),
      p('B', 3, 'F', 4),
      p('D', 4, 'G', 4),
      p('F', 3, 'B', 3),
      p('E', 4, 'B', 4),
      p('G', 4, 'C', 5),
      p('D', 4, 'A', 4),
    ),
  },
  {
    tags: ['G major', 'Augmented 4th', 'Diminished 5th'],
    // Fewer words, Claude's pick, the user's go-ahead (2026-12-17).
    text: "Now we're playing in G major, which uses F♯ in place of F. C to F♯ is an augmented 4th, and F♯ to C is a diminished 5th.",
    shows: [p('C', 4, 'F', 4), p('C', 4, 'F♯', 4), p('F♯', 4, 'C', 5)],
    answers: FOURTH_AND_FIFTH,
    pairs: inKey(
      'G major',
      p('C', 4, 'F♯', 4),
      p('G', 4, 'D', 5),
      p('F♯', 4, 'C', 5),
      p('D', 4, 'G', 4),
      p('A', 3, 'D', 4),
      p('E', 4, 'B', 4),
      p('B', 3, 'E', 4),
      p('C', 4, 'G', 4),
    ),
  },
  {
    tags: ['Augmented 5th', 'Augmented unison'],
    // Made simpler, the user's pick, Option 3 (2026-12-17).
    text: 'Name each interval. A sharp makes an interval augmented. C to G♯ is an augmented 5th, and C to C♯ is an augmented unison.',
    // The 5ths alone: a unison's one key beside them left every card too small to read.
    shows: [p('C', 4, 'G', 4), p('C', 4, 'G♯', 4)],
    answers: answersOf('Unison', 'Augmented unison', 'Perfect 5th', 'Augmented 5th'),
    pairs: unkeyed(
      p('C', 4, 'G♯', 4),
      p('C', 4, 'C♯', 4),
      p('F', 4, 'C♯', 5),
      p('E', 4, 'E', 4),
      p('G', 4, 'D', 5),
      p('F', 4, 'F♯', 4),
      p('G', 3, 'D♯', 4),
      p('D', 4, 'A', 4),
    ),
  },
  {
    tags: ['Augmented 2nd'],
    // The user's own wording (2026-12-18).
    text: 'C to D is a whole step, called a major 2nd. If we raise D by a half step to D♯, we add another half step, making three half steps total. That interval is called an augmented 2nd.',
    shows: [p('C', 4, 'D', 4), p('C', 4, 'D♯', 4)],
    answers: answersOf('Unison', 'Augmented unison', 'Major 2nd', 'Augmented 2nd'),
    pairs: unkeyed(
      p('C', 4, 'D♯', 4),
      p('D', 4, 'E', 4),
      p('F', 4, 'G♯', 4),
      p('G', 4, 'A♯', 4),
      p('E', 4, 'F♯', 4),
      p('C', 4, 'C♯', 4),
      p('A', 3, 'B', 3),
    ),
  },
  {
    tags: ['Augmented', 'Diminished', 'Perfect', 'Major'],
    text: "Now all of them, mixed. When a question names a key, like G major, use that key's sharps. Count the letters for the number, then the half steps for the quality.",
    shows: [],
    answers: answersOf(
      'Unison',
      'Augmented unison',
      'Major 2nd',
      'Augmented 2nd',
      'Perfect 4th',
      'Augmented 4th',
      'Diminished 5th',
      'Perfect 5th',
      'Augmented 5th',
    ),
    pairs: [
      ...inKey('C major', p('B', 3, 'F', 4)),
      ...inKey('G major', p('C', 4, 'F♯', 4)),
      ...unkeyed(p('C', 4, 'G♯', 4)),
      ...inKey('G major', p('F♯', 4, 'C', 5)),
      ...unkeyed(p('A', 3, 'D♯', 4), p('F', 4, 'F♯', 4), p('C', 4, 'D♯', 4)),
      ...inKey('G major', p('D', 4, 'A', 4)),
      ...inKey('C major', p('E', 4, 'A', 4)),
      ...unkeyed(p('G', 3, 'D♯', 4)),
    ],
  },
]

/** What the introduction draws: a perfect 5th, and the same 5th made augmented. */
export const INTRODUCED = [p('C', 4, 'G', 4), p('C', 4, 'G♯', 4)].map((pair) => drawn(pair))

/** Augmented and diminished intervals: its questions, in its challenges. */
export function augmentedDiminished(range: NoteRange): Exercise {
  return qualityLesson(
    range,
    {
      id: 'lesson:augmented-diminished',
      title: 'Augmented and diminished intervals',
      subtitle: 'A half step to the right or left',
      facts: [{ label: 'Intervals', value: 'Augmented unison to augmented 5th' }],
    },
    CHALLENGES,
  )
}
