import type { Hand } from '../music/fingering.js'
import type { ChallengeDrawing } from './exercise.js'
import { spelledDrawing } from './challenges.js'
import { MIDDLE_C } from './lesson-keys.js'

/*
 * The half and whole step lessons' introductions, drawn: what a step is on the
 * keys, before the student walks it, in place of the objective alone (the
 * user, 2026-12-17).
 */

/** A key, by its distance in half steps from middle C, and its name. */
const at = (fromC: number, name: string) => ({ note: MIDDLE_C + fromC, name })

/** E to F and C to C♯: the very next key, white or black. */
export const halfStepsDrawn = (hand: Hand, octave = 0): ChallengeDrawing[] => [
  spelledDrawing([at(octave + 4, 'E'), at(octave + 5, 'F')], hand, 'E to F: a half step'),
  spelledDrawing([at(octave, 'C'), at(octave + 1, 'C♯')], hand, 'C to C♯: a half step'),
]

/** The walk from A up to G, each key a whole step past the last. */
export const wholeStepsDrawn = (hand: Hand, octave = 0): ChallengeDrawing[] => [
  spelledDrawing(
    [
      at(octave - 3, 'A'),
      at(octave - 1, 'B'),
      at(octave + 1, 'C♯'),
      at(octave + 3, 'D♯'),
      at(octave + 5, 'F'),
      at(octave + 7, 'G'),
    ],
    hand,
    'A to G in whole steps',
    0,
  ),
]

/** Measured in half steps: C to E is 4, E to F is 1. */
export const HALF_STEP_DISTANCES: readonly ChallengeDrawing[] = [
  spelledDrawing([at(0, 'C'), at(4, 'E')], 'right', 'C to E: 4 half steps'),
  spelledDrawing([at(4, 'E'), at(5, 'F')], 'right', 'E to F: a half step'),
]

/** Measured in whole steps: C to E is 2, C to F is 2½. */
export const WHOLE_STEP_DISTANCES: readonly ChallengeDrawing[] = [
  spelledDrawing([at(0, 'C'), at(4, 'E')], 'right', 'C to E: 2 whole steps'),
  spelledDrawing([at(0, 'C'), at(5, 'F')], 'right', 'C to F: 2½ whole steps'),
]
