import type { NoteRange } from '../domain/device-schemas.js'
import type { Exercise } from './exercise.js'
import { intervalChallenges, key, type IntervalSet } from './interval-challenges.js'

/*
 * Harmonic intervals: every size from a 2nd to an octave, both keys pressed
 * together, in nine challenges as the user approved them (2026-11-29). A
 * unison cannot be pressed at once. Each challenge brings in a size and plays
 * the last one again: the right hand around middle C, then the left an octave
 * lower going over them once more. No 4th on F and B, nor 5th on B and F.
 */

const SETS: readonly IntervalSet[] = [
  {
    hand: 'right',
    pairs: [
      // 2nd, 3rd
      [key('D', 4), key('E', 4)],
      [key('C', 4), key('E', 4)],
      // 3rd, 4th
      [key('F', 4), key('A', 4)],
      [key('C', 4), key('F', 4)],
      // 4th, 5th
      [key('D', 4), key('G', 4)],
      [key('C', 4), key('G', 4)],
      // 5th, 6th
      [key('D', 4), key('A', 4)],
      [key('C', 4), key('A', 4)],
      // 6th, 7th
      [key('E', 4), key('C', 5)],
      [key('C', 4), key('B', 4)],
      // 7th, octave
      [key('D', 4), key('C', 5)],
      [key('C', 4), key('C', 5)],
    ],
  },
  {
    hand: 'left',
    pairs: [
      // 3rd, 5th
      [key('C', 3), key('E', 3)],
      [key('C', 3), key('G', 3)],
      // 2nd, 4th
      [key('F', 3), key('G', 3)],
      [key('G', 3), key('C', 4)],
      // 6th, octave
      [key('C', 3), key('A', 3)],
      [key('C', 3), key('C', 4)],
    ],
  },
]

export const harmonicIntervals = (range: NoteRange): Exercise =>
  intervalChallenges(SETS, range, 'harmonic', {
    id: 'lesson:harmonic-intervals',
    title: 'Harmonic intervals',
    subtitle: '2nd to octave, two keys together',
    intervals: '2nd to octave, pressed together',
  })
