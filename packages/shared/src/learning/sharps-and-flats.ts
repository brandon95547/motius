import type { NoteRange } from '../domain/device-schemas.js'
import { spelledDrawing } from './challenges.js'
import { choiceLesson, question } from './choice-lessons.js'
import type { ChallengeDrawing, Exercise, ExerciseStep, StepChallenge } from './exercise.js'
import { key } from './interval-challenges.js'

/*
 * Sharps and flats (the user, 2026-12-07): before Augmented and diminished
 * intervals, which names its keys F♯ and G♭, and before the student has been
 * told why one key has two names. Taught as the books teach it (Alfred's
 * Essentials, the knowledge base's `data/intervals.json`): a sharp is the very
 * next key to the right, a flat the very next key to the left, so every black
 * key is the sharp of the white key below it and the flat of the white key
 * above it.
 *
 * Questions on the stage, as the other interval lessons ask them: one black
 * key marked, and its name to choose. Its name is not on it until it is
 * answered; the strip of black key names stays quiet. The challenges go:
 * sharps, flats, the two names of one key, then all of it in other octaves.
 * Wording is Claude's draft until the user has seen it (2026-12-07).
 */

type Letter = Parameters<typeof key>[0]

const SHARPS = ['C♯', 'D♯', 'F♯', 'G♯', 'A♯']
const FLATS = ['D♭', 'E♭', 'G♭', 'A♭', 'B♭']

/** The white key a sharp raises (`F♯` is F raised) or a flat lowers (`G♭` is G lowered). */
const letterOf = (name: string) => name[0] as Letter

/** The black key a name is, in an octave: `F♯`, 4 is the F sharp above middle C. */
const noteOf = (name: string, octave: number) =>
  key(letterOf(name), octave) + (name.endsWith('♯') ? 1 : -1)

/** The black key's other name: F♯ is G♭, and G♭ is F♯. */
const otherName = (name: string) => {
  const sharp = name.endsWith('♯')
  const [from, to] = sharp ? [SHARPS, FLATS] : [FLATS, SHARPS]
  return to[from.indexOf(name)]!
}

/** `F raised a half step`, `B lowered a half step`. */
const moved = (name: string) =>
  `${letterOf(name)} ${name.endsWith('♯') ? 'raised' : 'lowered'} a half step`

/**
 * A card: the black key lit and named, an arrow to it from the white key it
 * moved from; every white key is named, so F♯ and G♭ show the same key
 * between F and G (the user, 2026-12-08).
 */
function drawn(name: string): ChallengeDrawing {
  const note = noteOf(name, 4)
  const from = key(letterOf(name), 4)
  return spelledDrawing([{ note, name }], 'right', `${name}: ${moved(name)}`, 2, {
    from,
    to: note,
  })
}

/** What a question asks: a key's sharp, its flat, or its other name. */
type Asked = 'sharp' | 'flat' | 'other'

interface Challenge {
  readonly tags: readonly string[]
  readonly text: string
  /** The cards its dialog draws, by name. */
  readonly shows: readonly string[]
  /** Each question: the name it asks for, its octave, and how it is asked. */
  readonly asks: readonly (readonly [name: string, octave: number, asked: Asked])[]
  /** Its dialog read aloud, a file in the web app's `src/assets/narration/`. */
  readonly narration?: string
}

const CHALLENGES: readonly Challenge[] = [
  {
    tags: ['Sharps'],
    text: 'F♯ is the black key just right of F. C♯ is the black key just right of C.',
    // The user's recording (2026-12-17).
    narration: 'sharps-challenge-1.webm',
    shows: ['F♯', 'C♯'],
    asks: [
      ['F♯', 4, 'sharp'],
      ['C♯', 4, 'sharp'],
      ['A♯', 4, 'sharp'],
      ['D♯', 4, 'sharp'],
      ['G♯', 4, 'sharp'],
    ],
  },
  {
    tags: ['Flats'],
    text: 'B♭ is the black key just left of B. G♭ is the black key just left of G.',
    // The user's recording (2026-12-17).
    narration: 'sharps-challenge-2.webm',
    shows: ['B♭', 'G♭'],
    asks: [
      ['B♭', 4, 'flat'],
      ['E♭', 4, 'flat'],
      ['G♭', 4, 'flat'],
      ['D♭', 4, 'flat'],
      ['A♭', 4, 'flat'],
    ],
  },
  {
    tags: ['Two names'],
    text: 'The black key between F and G is F♯, F raised a half step. It is also G♭, G lowered a half step.',
    // The user's recording (2026-12-17).
    narration: 'sharps-challenge-3.webm',
    shows: ['F♯', 'G♭'],
    asks: [
      ['G♭', 4, 'other'],
      ['D♯', 4, 'other'],
      ['D♭', 4, 'other'],
      ['A♯', 4, 'other'],
      ['A♭', 4, 'other'],
      ['C♯', 4, 'other'],
    ],
  },
  {
    tags: ['Sharps', 'Flats'],
    // Reworded for clarity (the user, 2026-12-16).
    text: 'The black keys repeat in every octave, and so do their names. Now name them in other octaves.',
    shows: [],
    asks: [
      ['G♯', 3, 'sharp'],
      ['E♭', 5, 'flat'],
      ['C♯', 5, 'sharp'],
      ['B♭', 3, 'flat'],
      ['F♯', 5, 'sharp'],
      ['D♭', 3, 'flat'],
    ],
  },
]

/** A challenge's dialog: its words, and each key it shows drawn moved. */
const dialogOf = (challenge: Challenge): StepChallenge => ({
  title: 'Sharps and flats challenge',
  tags: challenge.tags,
  text: challenge.text,
  drawings: challenge.shows.map(drawn),
  ...(challenge.narration && { narration: challenge.narration }),
})

/** Why a wrong answer is wrong: where the key is, from the white key beside it. */
function whyNot(name: string): string {
  const sharp = name.endsWith('♯')
  return `This key is just ${sharp ? 'right' : 'left'} of ${letterOf(name)}, so it is ${name}.`
}

/** The lesson's questions, a challenge's dialog on the first of each. Keys off the keyboard are left out. */
export function sharpsAndFlats(range: NoteRange): Exercise {
  const steps: ExerciseStep[] = []
  for (const challenge of CHALLENGES) {
    const asked = challenge.asks.filter(([name, octave]) => {
      const note = noteOf(name, octave)
      return note >= range.low && note <= range.high
    })
    asked.forEach(([name, octave, how], at) => {
      const note = noteOf(name, octave)
      const options = name.endsWith('♯') ? SHARPS : FLATS
      // Its other name, asked by the name it is shown with.
      const shown = how === 'other' ? otherName(name) : null
      const ask = shown
        ? `This key is ${shown}. What is its ${name.endsWith('♯') ? 'sharp' : 'flat'} name?`
        : `Name this key as a ${how}.`
      const step = question(steps.length, ask, {
        keys: [note],
        // Its name is the answer: none on it, and none on the strip, until it is answered.
        names: shown ? { [note]: shown } : {},
        between: [],
        options,
        answer: options.indexOf(name),
        says: shown
          ? `${shown} and ${name} are the same key: ${moved(shown)}, or ${moved(name)}.`
          : `${name}: ${moved(name)}.`,
        counts: { [note]: name },
        wrong: Object.fromEntries(
          options.flatMap((option, index) => (option === name ? [] : [[index, whyNot(name)]])),
        ),
      })
      steps.push(at === 0 ? { ...step, challenge: dialogOf(challenge) } : step)
    })
  }
  return choiceLesson(
    {
      id: 'lesson:sharps-and-flats',
      title: 'Sharps and flats',
      subtitle: 'Every black key has two names',
      facts: [{ label: 'Keys', value: 'The black keys' }],
    },
    steps,
  )
}

/** What the introduction draws: the black key between F and G, by both its names. */
export const INTRODUCED = ['F♯', 'G♭'].map(drawn)
