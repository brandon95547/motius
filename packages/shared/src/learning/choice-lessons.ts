import { findScaleType, scaleOffsets } from '../music/scales.js'
import type { Exercise, ExerciseStep, StepChoice } from './exercise.js'
import { LETTER_OF } from './lesson-keys.js'

/*
 * A lesson of questions asked on the stage, answered by choosing
 * (`ExerciseStep.choice`, ADR 0013): Counting intervals, Measuring distance in
 * half steps, and Major, minor and perfect intervals. Nothing to play; every key marked is a white key.
 */

/**
 * The half steps from one key up to another, as a question shows them once
 * answered: every key after the first, black or white, numbered from 1. The
 * last is the second key itself, so `between` leaves it out.
 */
export function halfStepsCounted(
  from: number,
  to: number,
): Pick<StepChoice, 'between' | 'counts'> & { readonly count: number } {
  const count = to - from
  const counted = Array.from({ length: count }, (_, at) => from + at + 1)
  return {
    count,
    between: counted.slice(0, -1),
    counts: Object.fromEntries(counted.map((note, at) => [note, String(at + 1)])),
  }
}

/** `1 half step`, `4 half steps`. */
export const halfSteps = (count: number) => `${count} half ${count === 1 ? 'step' : 'steps'}`

/** A major scale by pitch class, from its tonic's: 7 gives G major's. A question's `scale`. */
export const majorScale = (tonic: number): readonly number[] =>
  scaleOffsets(findScaleType('major')!).map((offset) => (tonic + offset) % 12)

/** A question by its number, not its answer: the label is read out. */
export const question = (index: number, ask: string, choice: StepChoice): ExerciseStep => ({
  id: `question-${index + 1}`,
  notes: [],
  fingers: [],
  label: `Question ${index + 1}`,
  ask,
  choice,
})

/** The lesson's exercise around its questions. */
export function choiceLesson(
  about: Pick<Exercise, 'id' | 'title' | 'subtitle' | 'facts' | 'music'>,
  steps: ExerciseStep[],
): Exercise {
  const played = steps.flatMap((step) => step.choice!.keys)
  const pitchClasses = [...new Set(played.map((note) => note % 12))].sort((a, b) => a - b)
  return {
    ...about,
    kind: 'exercise',
    steps,
    pitchClasses,
    rootPitchClass: null,
    // Every white key, for those counted between the two.
    pitchNames: LETTER_OF,
    notes: played,
    keyFifths: null,
    fingerings: [],
    defaultBpm: 60,
    stepsAre: 'questions',
    waits: true,
  }
}
