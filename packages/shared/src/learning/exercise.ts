import type { Hand } from '../music/fingering.js'
import type { StepCrossing } from './crossings.js'

/**
 * The generic exercise model.
 *
 * Everything Motius can teach reduces to the same thing: an ordered list of
 * steps, where a step is a set of notes that have to sound before the next one
 * is due. A scale is a sequence of one-note steps; a chord is one step of three
 * or four notes; an arpeggio is a scale-shaped sequence over chord tones; a
 * progression is a sequence of chord-shaped steps.
 *
 * Nothing downstream — not the session engine, not the keyboard, not the
 * dashboard — knows which of those it is looking at: a new kind of lesson
 * needs a builder, and nothing else.
 */

/** What every builder makes now; the practice areas' kinds went with them (ADR 0017). */
export type ExerciseKind = 'exercise'

export interface StepFinger {
  /**
   * 1 is the thumb, 5 the little finger. A recommendation — see fingering.ts.
   * Left out where any finger will do: a walk about the step, not the hand
   * (Half steps and Whole steps, the user, 2026-12-10).
   */
  readonly finger?: number
  readonly hand: Hand
  /**
   * This hand's movement on this note — "Thumb under". Kept beside the finger
   * it belongs to so that, with two hands playing, the cue can be drawn on the
   * key of the hand that moves rather than on both.
   */
  readonly cue?: string
}

/** One hand's recommended fingers for the material, in the order it is taught. */
export interface ExerciseFingering {
  readonly hand: Hand
  readonly fingers: readonly number[]
  /**
   * Where the numbers come from. `standard` is the fingering system the player
   * has chosen; `derived` is worked out by rule where that system prints
   * nothing; `alfred` is material only the Alfred book prints — its cadences,
   * its routines — fingered as that book fingers it.
   */
  readonly source: 'standard' | 'derived' | 'alfred'
  /**
   * How many of `fingers` are played together, where it is more than one: 2
   * for a hand in thirds or octaves, 3 or 4 for a hand holding chords. Lets a
   * row of numbers be read as the groups it is.
   */
  readonly perStep?: number
}

/** Part of a challenge, drawn: the keys to play, or the crossing to make. */
export interface ChallengeDrawing {
  /** Said over the drawing: `Upward 3rd`, or `Play F, G, A`. */
  readonly label: string
  readonly hand: Hand
  /** Which way an interval goes, shown with an arrow. */
  readonly way?: 'up' | 'down'
  /** The white keys drawn, left to right, by letter. */
  readonly keys: readonly string[]
  /** The keys to play among them, in the order played. */
  readonly played: readonly number[]
  /** Black keys lit among them, each by the white key it follows in `keys`, and named: `G♯`. */
  readonly blacks?: readonly { readonly after: number; readonly name: string }[]
  /**
   * A key moved a half step, drawn as an arrow over the keys: F raised to F♯.
   * Each end is a place along `keys`, a black key half way past the white key
   * it follows.
   */
  readonly moved?: { readonly from: number; readonly to: number }
  /** A crossing, drawn with its hand in place of the keys. */
  readonly crossing?: StepCrossing
  /** A white key to measure from, by its place in `keys`, named over it: the `5th`. */
  readonly marked?: { readonly at: number; readonly label: string }
  /**
   * The step between each two keys played, named over the gap between them:
   * `W` or `H`. Each end is a place along `keys`, as for `moved`.
   */
  readonly steps?: readonly { readonly from: number; readonly to: number; readonly label: string }[]
}

/** A challenge, on the step it starts on: what to do, said and drawn. */
export interface StepChallenge {
  /** The kind of challenge: `Interval challenge`. */
  readonly title: string
  /** What it is about, in a word or two each: `3rd`, or `Left hand`. */
  readonly tags: readonly string[]
  readonly text: string
  /** Said under it: what the hand is about to do. */
  readonly reminder?: string
  readonly drawings: readonly ChallengeDrawing[]
  /** The text recorded, read aloud the first time (the web app's `src/assets/narration/`). */
  readonly narration?: string
}

/**
 * A question asked on the stage, answered by choosing one of a few: which
 * interval lies between two keys. The keys are marked, not played.
 */
export interface StepChoice {
  /** The keys the question is about, marked on the keyboard: one for a unison. */
  readonly keys: readonly number[]
  /**
   * Its keys' names, where the question spells them its own way: `G♯` in one
   * question and `A♭` in the next, for the same black key. The letters are what
   * give an interval its number.
   */
  readonly names?: Readonly<Record<number, string>>
  /** The keys between them, counted out once it is answered. */
  readonly between: readonly number[]
  /**
   * The scale the question is in, by pitch class (0 is C), lit faintly on every
   * octave: a note raised or lowered on its way shows as outside it.
   */
  readonly scale?: readonly number[]
  readonly options: readonly string[]
  /** Which of `options` is right. */
  readonly answer: number
  /** Said once it is answered: `C, D, E: three letters, a 3rd`. */
  readonly says: string
  /** Once it is answered, what a key shows in place of its name: `F♯`, where its name was the question. */
  readonly counts?: Readonly<Record<number, string>>
  /** Said after a wrong answer, by its index: why it is not that one. */
  readonly wrong?: Readonly<Record<number, string>>
  /**
   * A key beside the question, as a book's map has: each answer offered and
   * how to find it, `['Major 3rd', '4 half steps']`.
   */
  readonly legend?: readonly (readonly [answer: string, size: string])[]
  /** What the key is headed, where it is not `Interval sizes`. */
  readonly legendTitle?: string
  /** Shown under the question, how to find the answer: `Count the white keys…`. */
  readonly reminder?: string
}

export interface ExerciseStep {
  readonly id: string
  /** Every note that must sound. One for a scale note, several for a chord. */
  readonly notes: readonly number[]
  /** Parallel to `notes`. */
  readonly fingers: readonly StepFinger[]
  /** What to call it on screen: `A`, or `Am` — or `C + E` for two hands a third apart. */
  readonly label: string
  /**
   * Parallel to `notes`, where the notes do not all share the step's name: the
   * hands a third apart, or moving against each other. A key is labelled with
   * its own note, not with both.
   */
  readonly noteLabels?: readonly string[]
  /** Where it sits in the material: `♭3`, or `iv`. */
  readonly degree?: string
  /**
   * A movement cue, shown only while this step is current — "Thumb under" at
   * the moment the thumb has to pass under, not as a paragraph beforehand.
   *
   * The step's cue as a sentence would say it: when both hands play, it names
   * the hand ("Left: Cross over"). Each finger carries its own for the keys.
   */
  readonly cue?: string
  /**
   * How long until the next step is due, in beats. One when left out.
   *
   * A step is still "the notes that have to sound before the next one" — the
   * engine waits for the player, not for a clock. This is what the step is
   * *written* as and how long a demonstration gives it: half a beat for a
   * scale in quavers, three for a chord held through a bar of 3/4.
   */
  readonly beats?: number
  /**
   * Parallel to `notes`, where some are held past the step: how long each
   * lasts, in beats. A chord under a moving melody is struck with the first
   * melody note and outlasts it.
   */
  readonly holds?: readonly number[]
  /**
   * A challenge that starts on this step, for a lesson played in challenges:
   * what to play, said before it begins (`challengeAt`). It runs to the step
   * before the next challenge, or to the end.
   */
  readonly challenge?: StepChallenge
  /**
   * Any key of a stretch of the keyboard answers the step, in place of exact
   * notes: "any key higher than middle C". `notes` then lists none, and a key
   * outside the stretch is a mistake.
   */
  readonly answer?: { readonly from: number; readonly to: number }
  /**
   * The key an `answer` is measured from: marked, with the step's `cue`, but
   * not asked for. Middle C, for "higher" and "lower".
   */
  readonly landmark?: number
  /**
   * Notes the app plays as the step comes up, one a beat, before it waits for
   * the player: a question to answer by ear. Its answer is not marked on the keys,
   * though in Lesson mode each note lights as it plays (`StepPrompt`).
   * Steps that share one prompt (the same array) are one question, a tune
   * played back a note a step: it is played as the first of them comes up.
   */
  readonly prompt?: readonly number[]
  /** A question with answers to choose from, in place of notes to play. */
  readonly choice?: StepChoice
  /**
   * What the step asks, in a few words, written large on the stage of a lesson
   * that has no music to draw (`asksOnStage`): "Play the second note". A line
   * break starts a new line.
   */
  readonly ask?: string
}

/**
 * Whether every step is a question, asked by ear or to be chosen: a lesson with
 * no music to read or to fall, whose stage shows what each step asks instead.
 */
export const asksOnStage = (exercise: Exercise | null): boolean =>
  !!exercise &&
  exercise.steps.length > 0 &&
  exercise.steps.every((step) => step.prompt || step.choice)

/**
 * Which way a step heard by ear asks about, where it asks only that: a second
 * note higher or lower than its `landmark`, answered by any key of a side
 * (High or low?). Null for any other step, a note to find included.
 */
export function directionAsked(step: ExerciseStep | null | undefined): 'higher' | 'lower' | null {
  if (!step?.prompt || !step.answer || step.landmark === undefined) return null
  if (step.answer.from === step.answer.to) return null
  return step.answer.from > step.landmark ? 'higher' : 'lower'
}

/** How long a step lasts, in beats. */
export const stepBeats = (step: ExerciseStep): number => step.beats ?? 1

/** The metre an exercise is written in: beats to a bar, and the note that takes one. */
export interface ExerciseMeter {
  readonly beats: number
  readonly beatType: number
}

export interface ExerciseFact {
  readonly label: string
  readonly value: string
}

export interface Exercise {
  readonly id: string
  readonly kind: ExerciseKind
  /** `A Natural Minor`. */
  readonly title: string
  /** `Right hand · 2 octaves · Ascending`. */
  readonly subtitle: string
  readonly steps: readonly ExerciseStep[]
  /**
   * Pitch classes belonging to the material. Listen mode lights every octave
   * of these, because "the notes of A minor" is a fact about the whole keyboard
   * and not about the two octaves this exercise happens to walk.
   */
  readonly pitchClasses: readonly number[]
  /**
   * The tonic, so a root key can be marked without re-deriving it. Null for
   * material in no key — a lesson on where the black keys are has no home note.
   */
  readonly rootPitchClass: number | null
  /**
   * Pitch class to spelled name — `3` is `E♭` in A minor and `D♯` in B major.
   * Carried on the exercise so nothing downstream has to re-spell anything, or
   * worse, fall back to a fixed sharp/flat preference and print the wrong one.
   */
  readonly pitchNames: Readonly<Record<number, string>>
  /** The exact notes the exercise walks, in order — every note of every step. */
  readonly notes: readonly number[]
  /** Pitch class to scale degree — `1`, `2`, `♭3`. For the degrees overlay. */
  readonly pitchDegrees?: Readonly<Record<number, string>>
  /**
   * The key signature the material is written in, as fifths, or null where
   * no signature fits and every accidental is printed. The live staff draws
   * it and spells what is played from it.
   */
  readonly keyFifths: number | null
  /** Reference rows for the dashboard. Kind-specific content, generic shape. */
  readonly facts: readonly ExerciseFact[]
  /** One per hand that plays, low hand first. Empty where there is none to recommend. */
  readonly fingerings: readonly ExerciseFingering[]
  readonly defaultBpm: number
  /** Played detached. A demonstration lifts each step well before the next. */
  readonly staccato?: boolean
  /**
   * What a step is called, in the plural, where it is neither a note nor a
   * chord: a lesson on the black keys counts `groups`.
   */
  readonly stepsAre?: string
  /**
   * The guide's "take notice of the hand" stays unsaid, though the lesson has
   * challenges: theirs are the finger crossings alone, and its cues say where
   * the hands go.
   */
  readonly guideQuiet?: true
  /**
   * Practice waits for each step, as Learn does, instead of moving on at the
   * tempo: a lesson of questions, each answered when it has been heard.
   */
  readonly waits?: boolean
  /**
   * Background music while a run is under way, at half volume, round and
   * round: a file in the web app's `src/assets/music/` (\`lessonMusicUrl\`).
   */
  readonly music?: string
  /** A word for a wrong key of a kind the lesson expects: "That's three. Look for a pair." */
  readonly wrongHints?: readonly {
    readonly pitchClasses: readonly number[]
    readonly text: string
  }[]
  /**
   * The metre, where the exercise has one to state.
   *
   * Left out for material that is one note a beat with nothing to group — a
   * plain scale is written in bars of four so its accidentals have something
   * to be counted against, but it is not *in* four. Stated, the staff prints
   * the time signature, beams by the beat, and the click accents the bar.
   */
  readonly meter?: ExerciseMeter
  /**
   * Beats before the first full bar, where it starts on a pickup: "Oh when the |
   * saints". Only with a `meter`. A rest is not a step: a step whose notes are
   * all let go early (`holds`) is followed by one.
   */
  readonly pickup?: number
}

/** Whether the note belongs to the material, in any octave. */
export function isInExercise(exercise: Exercise, note: number): boolean {
  return exercise.pitchClasses.includes(((note % 12) + 12) % 12)
}
