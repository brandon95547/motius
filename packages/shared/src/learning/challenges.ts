import { isBlackKey } from '../midi/notes.js'
import type { Hand } from '../music/fingering.js'
import {
  crossingInto,
  crossingInWalk,
  letterAt,
  whiteIndex,
  type StepCrossing,
} from './crossings.js'
import type { ChallengeDrawing, Exercise, ExerciseStep, StepChallenge } from './exercise.js'

/*
 * A lesson played in challenges: a few steps at a time, each challenge said in
 * a sentence or two and drawn before it begins (`ExerciseStep.challenge` marks where
 * each starts).
 */

/** A challenge, numbered among the lesson's. */
export interface ChallengeAt extends StepChallenge {
  readonly number: number
  readonly of: number
}

/** The step each challenge starts on, in order. */
export const challengeSteps = (exercise: Exercise | null): number[] =>
  exercise?.steps.flatMap((each, at) => (each.challenge ? [at] : [])) ?? []

/** The challenge that starts on this step, if one does. */
export function challengeAt(exercise: Exercise | null, step: number): ChallengeAt | null {
  const challenge = exercise?.steps[step]?.challenge
  if (!exercise || !challenge) return null
  const starts = challengeSteps(exercise)
  return { ...challenge, number: starts.indexOf(step) + 1, of: starts.length }
}

/**
 * White keys to play, drawn with `around` keys either side of them, lit in the
 * order played.
 */
export function keysDrawing(
  notes: readonly number[],
  hand: Hand,
  label: string,
  around = 1,
): ChallengeDrawing {
  const at = notes.map(whiteIndex)
  const low = Math.min(...at) - around
  const count = Math.max(...at) + around - low + 1
  return {
    label,
    hand,
    keys: Array.from({ length: count }, (_, index) => letterAt(low + index)),
    played: at.map((index) => index - low),
  }
}

/**
 * Keys drawn by name, black ones too: `C` and `G♯`. A black key is drawn after
 * the white key below it, with `around` white keys beyond the keys named.
 * `moved`, from one key to another, draws an arrow over them: F raised to F♯.
 */
export function spelledDrawing(
  notes: readonly { readonly note: number; readonly name: string }[],
  hand: Hand,
  label: string,
  around = 1,
  moved?: { readonly from: number; readonly to: number },
): ChallengeDrawing {
  // Where each sits along the white keys: a black key half way past the one below it.
  const place = (note: number) => (isBlackKey(note) ? whiteIndex(note - 1) + 0.5 : whiteIndex(note))
  const at = notes.map(({ note }) => place(note))
  // A black key already has a white key either side of it: those count toward `around`.
  const beyond = (place: number) => (Number.isInteger(place) ? around : Math.max(around - 1, 0))
  const low = Math.min(...at.map((place) => Math.floor(place) - beyond(place)))
  const high = Math.max(...at.map((place) => Math.ceil(place) + beyond(place)))
  const count = high - low + 1
  return {
    label,
    hand,
    keys: Array.from({ length: count }, (_, index) => letterAt(low + index)),
    played: notes.flatMap(({ note }, index) => (isBlackKey(note) ? [] : [at[index]! - low])),
    blacks: notes.flatMap(({ note, name }, index) =>
      isBlackKey(note) ? [{ after: Math.floor(at[index]!) - low, name }] : [],
    ),
    ...(moved && { moved: { from: place(moved.from) - low, to: place(moved.to) - low } }),
  }
}

/**
 * Where a hand may lie on a step: the white keys its thumb could be over. A
 * finger takes the key as many keys from the thumb as its number; the little
 * finger may stretch, to an octave, so its thumb could be anywhere from four
 * keys to seven away.
 */
function thumbOver(step: ExerciseStep): readonly [number, number] | null {
  const finger = step.fingers[0]
  const note = step.notes[0]
  if (!finger?.finger || note === undefined) return null
  const near = finger.finger - 1
  const far = finger.finger === 5 ? 7 : near
  const side = finger.hand === 'right' ? -1 : 1
  const [one, two] = [whiteIndex(note) + side * near, whiteIndex(note) + side * far]
  return [Math.min(one, two), Math.max(one, two)]
}

/**
 * The hand that moves to play this step: the other hand taking over, or the
 * same hand lying somewhere new (the user, 2026-11-29). Null where the hand
 * stays where it was, and on the first step.
 */
export function handMovesAt(exercise: Exercise | null, step: number): Hand | null {
  const now = exercise?.steps[step]
  const before = exercise?.steps[step - 1]
  const hand = now?.fingers[0]?.hand
  if (!now || !before || !hand) return null
  if (before.fingers[0]?.hand !== hand) return hand
  const [was, is] = [thumbOver(before), thumbOver(now)]
  // Still, where the thumb could be in the same place for both.
  return was && is && was[0] <= is[1] && is[0] <= was[1] ? null : hand
}

/**
 * A crossing in words, and its recording where it has one: 3 over to F in the
 * left hand and the thumb under to D, as the user recorded them (2026-11-23).
 */
export function crossingWords({ kind, finger, keys, to }: StepCrossing): {
  text: string
  narration?: string
} {
  const target = keys[to]
  if (kind === 'thumb-under' && target === 'D')
    return {
      text: 'Tuck your thumb under your fingers to play D, letting your hand follow. Watch the keyboard fingering below and notice the purple falling bars where the change happens.',
      narration: 'thumb-under-to-d-3.webm',
    }
  if (kind === 'thumb-under')
    return { text: `Tuck your thumb under your fingers to play ${target}. Your hand follows it.` }
  if (finger === 3 && target === 'F')
    return {
      text: 'Cross finger 3 over your thumb to play F, letting your hand follow. Watch the keyboard fingering. Finger crossings are highlighted in purple.',
      narration: 'finger-3-over-to-f-2.webm',
    }
  return { text: `Cross finger ${finger} over your thumb to play ${target}. Your hand follows it.` }
}

/**
 * A crossing in words that name no key, so one recording serves every
 * crossing of its kind, as the user recorded them (2026-12-09).
 */
export const CROSSING_SAID: Readonly<
  Record<StepCrossing['kind'], { text: string; narration: string }>
> = {
  'thumb-under': {
    text: 'Tuck your thumb under your fingers to play the next key, letting your hand follow. Watch the keyboard fingering below and notice the purple falling bars where the change happens.',
    narration: 'thumb-under.webm',
  },
  'finger-over': {
    text: 'Cross your finger over your thumb to play the next key, letting your hand follow. Watch the keyboard fingering below and notice the purple falling bars where the change happens.',
    narration: 'finger-over.webm',
  },
}

/** Letters in a sentence: `A, B, and C`. */
export const listed = (letters: readonly string[]) =>
  new Intl.ListFormat('en-US', { type: 'conjunction' }).format(letters)

/** What a challenge says where a hand starts: by the hand, and the letters it plays. */
export type StartWords = (
  hand: Hand,
  letters: readonly string[],
) => { readonly text: string; readonly narration?: string }

/**
 * A crossing drawn: the hand as it crosses. A scale's also draws beside it
 * every key it then plays, lit and named, so its cards show the keys its
 * words name (2026-12-17).
 */
function crossingDrawings(
  crossing: StepCrossing,
  steps: readonly ExerciseStep[],
  label: string,
  keys: boolean,
): ChallengeDrawing[] {
  const hand = { hand: crossing.hand, keys: [], played: [], crossing }
  if (!keys) return [{ label, ...hand }]
  const how = crossing.kind === 'thumb-under' ? 'Thumb under' : `Finger ${crossing.finger} over`
  return [
    { label: how, ...hand },
    spelledDrawing(
      steps.map((step) => ({ note: step.notes[0]!, name: step.label })),
      crossing.hand,
      label,
      0,
    ),
  ]
}

/**
 * A walk in challenges: one starts where a hand does, and where it crosses,
 * the crossing drawn and said; the steps up to the next are its notes. The
 * keyboard's alphabet walks and the scales are played so.
 */
export function walkChallenges(
  steps: readonly ExerciseStep[],
  title: string,
  startWords: StartWords,
  { keys = false }: { keys?: boolean } = {},
): ExerciseStep[] {
  const handOf = (step: ExerciseStep) => step.fingers[0]!.hand
  const starts: { at: number; crossing: StepCrossing | null }[] = []
  steps.forEach((step, at) => {
    const before = steps[at - 1]
    if (!before || handOf(before) !== handOf(step)) starts.push({ at, crossing: null })
    else {
      const crossing = crossingInto(before, step)
      if (crossing) starts.push({ at, crossing })
    }
  })
  const challenges = new Map(
    starts.map(({ at, crossing }, index): [number, StepChallenge] => {
      const these = steps.slice(at, starts[index + 1]?.at)
      const hand = handOf(steps[at]!)
      const side = hand === 'left' ? 'Left hand' : 'Right hand'
      const letters = these.map((step) => step.label)
      const label = `Play ${letters.join(', ')}`
      const drawings = crossing
        ? crossingDrawings(crossing, these, label, keys)
        : [
            keysDrawing(
              these.map((step) => step.notes[0]!),
              hand,
              label,
            ),
          ]
      const words = crossing ? crossingWords(crossing) : startWords(hand, letters)
      return [at, { title, tags: [side], drawings, ...words }]
    }),
  )
  return steps.map((step, at) => {
    const challenge = challenges.get(at)
    return challenge ? { ...step, challenge } : step
  })
}

/**
 * A challenge at every crossing of a walk, drawn from where the fingers last
 * played and said without naming a key: the letters played up to the next
 * crossing, and its tags. A step with a challenge of its own keeps it.
 */
export function crossingChallenges(
  steps: readonly ExerciseStep[],
  title: string,
  tags: readonly string[],
  { keys = false }: { keys?: boolean } = {},
): ExerciseStep[] {
  const crossings = steps.map((_, at) => crossingInWalk(steps, at))
  const at = crossings.flatMap((crossing, index) => (crossing ? [index] : []))
  return steps.map((step, index) => {
    const crossing = crossings[index]
    if (!crossing || step.challenge) return step
    const next = at.find((later) => later > index) ?? steps.length
    const letters = steps.slice(index, next).map((each) => each.label)
    const kind = crossing.kind === 'thumb-under' ? 'Thumb under' : 'Finger over'
    return {
      ...step,
      challenge: {
        title,
        tags: [...tags, kind],
        drawings: crossingDrawings(
          crossing,
          steps.slice(index, next),
          `Play ${letters.join(', ')}`,
          keys,
        ),
        ...CROSSING_SAID[crossing.kind],
      },
    }
  })
}
