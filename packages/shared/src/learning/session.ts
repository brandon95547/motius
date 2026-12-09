import { stepBeats, type Exercise, type ExerciseStep } from './exercise.js'

/**
 * The practice engine.
 *
 * A pure reducer over note events, deliberately: everything interesting here —
 * when a step advances, what counts as a mistake, how tempo is inferred — is
 * logic that has to be right, and logic that is right is logic you can test
 * without a browser, an AudioContext or a MIDI cable.
 *
 * It knows nothing about scales. It advances through `Exercise.steps`, so the
 * same engine drives chords, arpeggios and progressions the moment those have
 * builders.
 */

export const LEARNING_MODES = ['listen', 'learn', 'practice'] as const
export type LearningMode = (typeof LEARNING_MODES)[number]

export const LEARNING_MODE_LABELS: Record<LearningMode, string> = {
  listen: 'Listen',
  learn: 'Learn',
  practice: 'Practice',
}

export const LEARNING_MODE_DESCRIPTIONS: Record<LearningMode, string> = {
  listen: 'Every note is lit. Press Play to hear it, or play freely and listen to how it sits.',
  learn: 'One note at a time, with the recommended finger. Wrong notes flash and do not advance.',
  practice: 'The guidance goes away. Play it through while Motius keeps score.',
}

export type SessionStatus = 'idle' | 'running' | 'complete'

export interface SessionState {
  readonly status: SessionStatus
  readonly stepIndex: number
  /** Notes of the current step already sounded — a chord is not one keystroke. */
  readonly satisfied: readonly number[]
  readonly completedSteps: number
  readonly mistakes: number
  /** Wrong notes and when they were pressed, so the UI can flash and forget. */
  readonly wrongNotes: Readonly<Record<number, number>>
  readonly startedAt: number | null
  readonly completedAt: number | null
  /** When each step was completed. The only input to the tempo estimate. */
  readonly stepTimes: readonly number[]
  /**
   * Steps that went by unplayed: a run kept to the tempo (falling notes in
   * Practice) moves on without them. Counted in `completedSteps` too, so the
   * run's progress is where the music is, and against its accuracy.
   */
  readonly missedSteps: readonly number[]
  /** The answers chosen for the current step's question (`ExerciseStep.choice`). */
  readonly chosen: readonly number[]
  /**
   * A key of the next step, pressed just before this one was played: counted
   * wrong for now, and taken back if this step is played within
   * `EARLY_GRACE_MS` (`takeEarly`).
   */
  readonly early: { readonly note: number; readonly at: number } | null
}

export const IDLE_SESSION: SessionState = {
  status: 'idle',
  stepIndex: 0,
  satisfied: [],
  completedSteps: 0,
  mistakes: 0,
  wrongNotes: {},
  startedAt: null,
  completedAt: null,
  stepTimes: [],
  missedSteps: [],
  chosen: [],
  early: null,
}

export type SessionEvent =
  | { type: 'start'; at: number }
  | { type: 'reset' }
  | { type: 'noteOn'; note: number; at: number }
  /** An answer chosen for a step's question. A wrong one is a mistake, and it is asked still. */
  | { type: 'choose'; option: number }
  /** On from a question that has been answered. */
  | { type: 'next'; at: number }
  /** Drops wrong-note flashes older than `before`. Keeps the state pure. */
  | { type: 'expireWrong'; before: number }
  /** The step being waited on has gone by unplayed, as the tempo moved on. */
  | { type: 'miss'; at: number }
  /**
   * Go to a step: the music was moved to another place (dragged through, or
   * looped back). The score starts again from there, as a run of its own.
   */
  | { type: 'seek'; step: number; at: number }

/**
 * How long a wrong note stays lit. Long enough to notice mid-phrase, short
 * enough not to still be red when the right note arrives.
 */
export const WRONG_NOTE_FLASH_MS = 550

/**
 * How far ahead of the note being waited on the next one may land and still be
 * right. Played legato, one key held as the next goes down, the next can sound
 * a few milliseconds first; to a player that is the right order (the user,
 * 2026-12-07).
 */
export const EARLY_GRACE_MS = 150

/** Whether a step takes a key: not one asked by ear or answered by choosing. */
const playedOnKeys = (step: ExerciseStep | undefined): step is ExerciseStep =>
  !!step && !step.choice && !step.prompt && !step.answer

/**
 * After a step is played: a key of this step pressed just before it, within
 * the grace, was not wrong. Its mistake and its flash are taken back, and it
 * is played here, as if it had come now.
 */
function takeEarly(
  state: SessionState,
  early: SessionState['early'],
  exercise: Exercise,
  at: number,
): SessionState {
  if (!early || state.status !== 'running' || at - early.at > EARLY_GRACE_MS) return state
  const step = exercise.steps[state.stepIndex]
  if (!playedOnKeys(step) || !step.notes.includes(early.note)) return state
  const wrongNotes: Record<number, number> = { ...state.wrongNotes }
  delete wrongNotes[early.note]
  return sessionReducer(
    { ...state, mistakes: state.mistakes - 1, wrongNotes },
    { type: 'noteOn', note: early.note, at },
    exercise,
  )
}

/** The step being waited on is played: on to the next, or the run is over. */
function advance(state: SessionState, exercise: Exercise, at: number): SessionState {
  const stepIndex = state.stepIndex + 1
  const done = stepIndex >= exercise.steps.length
  return {
    ...state,
    stepIndex: done ? state.stepIndex : stepIndex,
    satisfied: [],
    chosen: [],
    completedSteps: state.completedSteps + 1,
    stepTimes: [...state.stepTimes, at],
    status: done ? 'complete' : 'running',
    completedAt: done ? at : null,
    early: null,
  }
}

export function sessionReducer(
  state: SessionState,
  event: SessionEvent,
  exercise: Exercise | null,
): SessionState {
  switch (event.type) {
    case 'start':
      return { ...IDLE_SESSION, status: 'running', startedAt: event.at }

    case 'reset':
      return IDLE_SESSION

    case 'expireWrong': {
      const kept = Object.entries(state.wrongNotes).filter(([, at]) => at >= event.before)
      if (kept.length === Object.keys(state.wrongNotes).length) return state
      return { ...state, wrongNotes: Object.fromEntries(kept.map(([n, at]) => [Number(n), at])) }
    }

    case 'seek': {
      if (state.status === 'idle' || !exercise) return state
      const step = Math.max(0, Math.min(event.step, exercise.steps.length - 1))
      return {
        ...IDLE_SESSION,
        status: 'running',
        stepIndex: step,
        completedSteps: step,
        startedAt: event.at,
      }
    }

    case 'miss': {
      if (state.status !== 'running' || !exercise) return state
      const stepIndex = state.stepIndex + 1
      const done = stepIndex >= exercise.steps.length
      return {
        ...state,
        stepIndex: done ? state.stepIndex : stepIndex,
        satisfied: [],
        chosen: [],
        completedSteps: state.completedSteps + 1,
        // Kept in step with the steps, so `stepTimes[n]` is still step n's.
        stepTimes: [...state.stepTimes, event.at],
        missedSteps: [...state.missedSteps, state.stepIndex],
        status: done ? 'complete' : 'running',
        completedAt: done ? event.at : null,
        early: null,
      }
    }

    case 'choose': {
      if (state.status !== 'running' || !exercise) return state
      const choice = exercise.steps[state.stepIndex]?.choice
      if (!choice || answered(exercise, state) || state.chosen.includes(event.option)) return state
      const wrong = event.option === choice.answer ? 0 : 1
      return {
        ...state,
        chosen: [...state.chosen, event.option],
        mistakes: state.mistakes + wrong,
      }
    }

    case 'next':
      if (state.status !== 'running' || !exercise || !answered(exercise, state)) return state
      return advance(state, exercise, event.at)

    case 'noteOn': {
      if (state.status !== 'running' || !exercise) return state
      const step = exercise.steps[state.stepIndex]
      // A question is answered by choosing: a key pressed meanwhile only sounds.
      if (!step || step.choice) return state

      const belongs = step.answer
        ? event.note >= step.answer.from && event.note <= step.answer.to
        : step.notes.includes(event.note)
      if (!belongs) {
        // The next step's key may only be early: kept, to be taken back.
        const next = exercise.steps[state.stepIndex + 1]
        const early = playedOnKeys(step) && playedOnKeys(next) && next.notes.includes(event.note)
        return {
          ...state,
          mistakes: state.mistakes + 1,
          wrongNotes: { ...state.wrongNotes, [event.note]: event.at },
          early: early ? { note: event.note, at: event.at } : state.early,
        }
      }

      // Re-pressing a note already held for this step is not progress, but it
      // is not a mistake either — a player checking a note is still a player
      // playing the right note.
      if (state.satisfied.includes(event.note)) return state
      // Any one key of its stretch answers a step that asks for one.
      if (step.answer) return advance(state, exercise, event.at)

      const satisfied = [...state.satisfied, event.note]
      // Distinct keys, not notes listed: where two hands meet on one note —
      // the first and last of a scale in contrary motion — there is one key to
      // press, and counting it twice would wait for ever on the second.
      if (satisfied.length < new Set(step.notes).size) return { ...state, satisfied }

      return takeEarly(advance(state, exercise, event.at), state.early, exercise, event.at)
    }
  }
}

/* ===========================================================================
   DERIVED VALUES
   Selectors rather than stored state: every one of these is a function of the
   session, and storing them is how two numbers on the same screen end up
   disagreeing.
   ======================================================================== */

/** Whether the current step's question has had its right answer. */
export function answered(exercise: Exercise | null, state: SessionState): boolean {
  const choice = exercise?.steps[state.stepIndex]?.choice
  return !!choice && state.chosen.includes(choice.answer)
}

export function currentStep(exercise: Exercise | null, state: SessionState): ExerciseStep | null {
  if (!exercise) return null
  return exercise.steps[state.stepIndex] ?? null
}

export function upcomingSteps(
  exercise: Exercise | null,
  state: SessionState,
  count: number,
): ExerciseStep[] {
  if (!exercise) return []
  return exercise.steps.slice(state.stepIndex + 1, state.stepIndex + 1 + count)
}

/**
 * What to say about the last wrong key, while it is lit: for a note to find
 * by ear (one key's `answer`), which way it is, Higher or Lower; otherwise the
 * lesson's word for a wrong key of that kind (`Exercise.wrongHints`), if any.
 */
export function wrongHint(exercise: Exercise | null, state: SessionState): string | null {
  const wrong = Object.entries(state.wrongNotes)
  if (!exercise || wrong.length === 0) return null
  const note = Number(wrong.reduce((latest, each) => (each[1] > latest[1] ? each : latest))[0])
  const answer = exercise.steps[state.stepIndex]?.answer
  if (answer && answer.from === answer.to) return note < answer.from ? 'Higher' : 'Lower'
  return exercise.wrongHints?.find((hint) => hint.pitchClasses.includes(note % 12))?.text ?? null
}

/** 0-1. A session with nothing played yet is 100%, not 0% — nothing is wrong yet. */
export function accuracy(state: SessionState): number {
  const attempts = state.completedSteps + state.mistakes
  if (attempts === 0) return 1
  return (state.completedSteps - state.missedSteps.length) / attempts
}

/**
 * What an exercise's steps are called, in the plural: "notes", or what the
 * exercise says they are ("groups").
 */
export function stepsCalled(exercise: Exercise): string {
  return exercise.stepsAre ?? 'notes'
}

export function progress(exercise: Exercise | null, state: SessionState): number {
  if (!exercise || exercise.steps.length === 0) return 0
  return Math.min(1, state.completedSteps / exercise.steps.length)
}

/**
 * Beats per minute, from the gaps between completed steps.
 *
 * The median rather than the mean, and only over a recent window. A player who
 * stops to find a note leaves one enormous gap, and a mean turns that into a
 * tempo of 11 BPM that then takes half a scale to recover. The median ignores
 * it, which is what a listener does too.
 *
 * Each gap is measured against how long its step is written as, so a scale in
 * semiquavers played at 72 reads 72 and not 288 — which is what it read when a
 * gap was assumed to be a beat. Without the exercise every step is one beat,
 * as every step once was.
 */
export function tempo(state: SessionState, exercise?: Exercise | null, window = 8): number | null {
  const from = Math.max(0, state.stepTimes.length - (window + 1))
  const times = state.stepTimes.slice(from)
  if (times.length < 3) return null

  const gaps: number[] = []
  for (let i = 1; i < times.length; i++) {
    // `stepTimes[n]` is when step `n` was finished; the gap before it is the
    // length of the step it followed.
    const step = exercise?.steps[from + i - 1]
    gaps.push((times[i]! - times[i - 1]!) / (step ? stepBeats(step) : 1))
  }
  gaps.sort((a, b) => a - b)

  const middle = Math.floor(gaps.length / 2)
  const median = gaps.length % 2 === 0 ? (gaps[middle - 1]! + gaps[middle]!) / 2 : gaps[middle]!
  if (median <= 0) return null

  return Math.round(60_000 / median)
}

export function elapsedSeconds(state: SessionState, now: number): number {
  if (state.startedAt === null) return 0
  return Math.max(0, ((state.completedAt ?? now) - state.startedAt) / 1000)
}
