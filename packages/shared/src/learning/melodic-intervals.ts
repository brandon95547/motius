import type { NoteRange } from '../domain/device-schemas.js'
import type { Exercise } from './exercise.js'
import { intervalChallenges, key, type IntervalSet } from './interval-challenges.js'

/*
 * Melodic intervals: every size from a unison to an octave, two notes one
 * after the other, in nine challenges as the user approved them (2026-11-29).
 * Each challenge brings in a size and plays the last one again: the right hand
 * around middle C, then the left an octave lower going over them once more.
 * Up and down by turns, each pair somewhere new. No 4th from F to B, nor 5th
 * from B to F, which sound unlike the others.
 */

const SETS: readonly IntervalSet[] = [
  {
    hand: 'right',
    pairs: [
      // Unison, 2nd
      [key('C', 4), key('C', 4)],
      [key('D', 4), key('E', 4)],
      // 2nd, 3rd
      [key('G', 4), key('F', 4)],
      [key('C', 4), key('E', 4)],
      // 3rd, 4th
      [key('A', 4), key('F', 4)],
      [key('D', 4), key('G', 4)],
      // 4th, 5th
      [key('C', 5), key('G', 4)],
      [key('C', 4), key('G', 4)],
      // 5th, 6th
      [key('A', 4), key('D', 4)],
      [key('C', 4), key('A', 4)],
      // 7th, octave
      [key('C', 4), key('B', 4)],
      [key('C', 5), key('C', 4)],
    ],
  },
  {
    hand: 'left',
    pairs: [
      // 3rd, 5th
      [key('C', 3), key('E', 3)],
      [key('G', 3), key('C', 3)],
      // 2nd, 4th
      [key('E', 3), key('D', 3)],
      [key('D', 3), key('G', 3)],
      // 6th, octave
      [key('A', 3), key('C', 3)],
      [key('C', 3), key('C', 4)],
    ],
  },
]

export const melodicIntervals = (range: NoteRange): Exercise =>
  intervalChallenges(SETS, range, 'melodic', {
    id: 'lesson:melodic-intervals',
    title: 'Melodic intervals',
    subtitle: 'Unison to octave, one note after the other',
    intervals: 'Unison to octave, up and down',
    // The user's recordings, each reading its challenge's words.
    narrations: ['melodic-unison-and-2nd.webm'],
  })
