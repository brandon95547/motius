import { findScaleType, scaleOffsets } from '../music/scales.js'
import type { Exercise, ExerciseStep, StepChoice } from './exercise.js'
import { LETTER_OF } from './lesson-keys.js'

/*
 * A lesson of questions asked on the stage, answered by choosing
 * (`ExerciseStep.choice`, ADR 0013): Counting intervals, Measuring distance in
 * half steps, and Major, minor and perfect intervals. Nothing to play; every key marked is a white key.
 */

/**
 * The half steps from one key up to another, and the keys between them, black
 * or white, lit once a question is answered. They keep their own names: a
 * number in place of a letter read as the answer (the user, 2026-12-11).
 */
export function halfStepsCounted(
  from: number,
  to: number,
): Pick<StepChoice, 'between'> & { readonly count: number } {
  const count = to - from
  return {
    count,
    between: Array.from({ length: Math.max(count - 1, 0) }, (_, at) => from + at + 1),
  }
}

/** `1 half step`, `4 half steps`. */
export const halfSteps = (count: number) => `${count} half ${count === 1 ? 'step' : 'steps'}`

/** The key beside a question that measures in steps: what each step is (the user, 2026-12-11). */
export const STEP_SIZES: Pick<StepChoice, 'legend' | 'legendTitle'> = {
  legend: [
    ['Half step', 'The very next key'],
    ['Whole step', '2 half steps'],
  ],
  legendTitle: 'Step sizes',
}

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
