import type { NoteRange } from '../domain/device-schemas.js'
import { keysDrawing } from './challenges.js'
import {
  choiceLesson,
  halfSteps,
  halfStepsCounted,
  majorScale,
  question,
} from './choice-lessons.js'
import type { Exercise, ExerciseStep, StepChallenge } from './exercise.js'
import { key } from './interval-challenges.js'
import { countedOut, INTERVAL_NAMES, LETTER_OF, whiteKeysBetween } from './lesson-keys.js'

/*
 * Major, minor and perfect intervals, as the user shaped it (2026-11-30): one
 * lesson in challenges, each teaching one idea in its dialog, drawn on the
 * keys, then asking about it on the stage. Quality is taught by size in half
 * steps, never from the major scale, which comes later in the outline: major
 * means larger and minor smaller, for the intervals that come in two sizes;
 * 4ths, 5ths and octaves come in one, called perfect. Sizes from Benward and
 * Saker, ch. 3 (the knowledge base's `data/intervals.json`). Each size has a
 * rule of thumb (the user, 2026-11-30): 3rds, 4ths and 5ths by their half
 * steps (2026-12-01), 2nds as a step, 6ths a step above the perfect 5th (the
 * user's rule), 7ths a step below the octave. Perfect is
 * taught in two challenges (the user, 2026-12-01): 4ths and 5ths, each always
 * one size, then beside 3rds, whose size changes with the key, adding the
 * octave. So the challenges go 3rds, 2nds, perfect 4ths and 5ths, perfect or
 * major and minor, 6ths, 7ths, then all mixed. Each card
 * names its rule; a wrong answer says the letters, if its name is wrong, or
 * the rule, if only its size is. The answers grow with what has been taught.
 * White keys only, from the C below middle C to the C above.
 */

/**
 * Every quality taught here, smallest first: its words, its size in half
 * steps, its rule of thumb as its card names it, and as the key beside each
 * question gives it, the 4th, 5th and octave in whole steps (the user,
 * 2026-12-01).
 */
const QUALITIES = [
  ['minor', '2nd', 1, 'a half step', '1 half step'],
  ['major', '2nd', 2, 'a whole step', '2 half steps'],
  ['minor', '3rd', 3, '3 half steps', '3 half steps'],
  ['major', '3rd', 4, '4 half steps', '4 half steps'],
  ['perfect', '4th', 5, '2½ whole steps', '2½ whole steps'],
  ['perfect', '5th', 7, '3½ whole steps', '3½ whole steps'],
  ['minor', '6th', 8, 'a half step above the 5th', '5th + a half step'],
  ['major', '6th', 9, 'a whole step above the 5th', '5th + a whole step'],
  ['minor', '7th', 10, 'a whole step below the octave', 'octave − a whole step'],
  ['major', '7th', 11, 'a half step below the octave', 'octave − a half step'],
  ['perfect', 'octave', 12, '6 whole steps', '6 whole steps'],
] as const

/** `Minor 3rd`, as an answer is written. */
const titled = ([quality, name]: (typeof QUALITIES)[number]) =>
  `${quality[0]!.toUpperCase()}${quality.slice(1)} ${name}`

const answersFor = (...names: string[]) =>
  QUALITIES.filter(([, name]) => names.includes(name)).map(titled)

/** The sizes given in whole steps wherever they are named, by answer. */
const WHOLE_STEPS: Readonly<Record<string, string>> = {
  'Perfect 4th': '2½ whole steps',
  'Perfect 5th': '3½ whole steps',
  'Perfect octave': '6 whole steps',
}

/** The key beside a question: each answer it offers, with its size. */
const legendOf = (answers: readonly string[]) =>
  QUALITIES.filter((each) => answers.includes(titled(each))).map(
    (each) => [titled(each), each[4]] as const,
  )

type Pair = readonly [number, number]

interface Challenge {
  readonly tags: readonly string[]
  readonly text: string
  /** Shown side by side in the dialog: the keys, and the rule for what they are. */
  readonly shows: readonly Pair[]
  readonly answers: readonly string[]
  readonly pairs: readonly Pair[]
}

const CHALLENGES: readonly Challenge[] = [
  {
    tags: ['Major 3rd', 'Minor 3rd'],
    text: 'Name the following intervals. Major 3rds are 4 half steps, and minor 3rds are 3.',
    shows: [
      [key('C', 4), key('E', 4)],
      [key('E', 4), key('G', 4)],
    ],
    answers: answersFor('3rd'),
    pairs: [
      [key('F', 4), key('A', 4)],
      [key('D', 4), key('F', 4)],
      [key('A', 3), key('C', 4)],
      [key('G', 4), key('B', 4)],
    ],
  },
  {
    tags: ['Major 2nd', 'Minor 2nd'],
    text: 'Name the following intervals. Major 2nds are a whole step, and minor 2nds a half step.',
    shows: [
      [key('D', 4), key('E', 4)],
      [key('E', 4), key('F', 4)],
    ],
    answers: answersFor('2nd', '3rd'),
    pairs: [
      [key('C', 4), key('D', 4)],
      [key('B', 3), key('C', 4)],
      [key('A', 3), key('C', 4)],
      [key('G', 4), key('A', 4)],
      [key('B', 4), key('C', 5)],
    ],
  },
  {
    tags: ['Perfect 4th', 'Perfect 5th'],
    text: 'The perfect family is the unison, the 4th, the 5th and the octave. Every 4th here is 2½ whole steps, and every 5th is 3½ whole steps.',
    shows: [
      [key('C', 4), key('F', 4)],
      [key('D', 4), key('G', 4)],
      [key('C', 4), key('G', 4)],
      [key('D', 4), key('A', 4)],
    ],
    answers: answersFor('2nd', '3rd', '4th', '5th'),
    pairs: [
      [key('G', 3), key('C', 4)],
      [key('D', 4), key('A', 4)],
      [key('E', 4), key('A', 4)],
      [key('F', 4), key('A', 4)],
      [key('A', 3), key('E', 4)],
      [key('F', 4), key('C', 5)],
    ],
  },
  {
    tags: ['Perfect', 'Major', 'Minor'],
    text: 'Name the following intervals. The octave is perfect too: the same letter again, 6 whole steps.',
    shows: [
      [key('F', 4), key('A', 4)],
      [key('E', 4), key('G', 4)],
      [key('F', 4), key('C', 5)],
      [key('D', 4), key('D', 5)],
    ],
    answers: answersFor('2nd', '3rd', '4th', '5th', 'octave'),
    pairs: [
      [key('C', 4), key('C', 5)],
      [key('D', 4), key('F', 4)],
      [key('G', 3), key('D', 4)],
      [key('C', 4), key('E', 4)],
      [key('B', 3), key('E', 4)],
      [key('A', 3), key('A', 4)],
    ],
  },
  {
    tags: ['Major 6th', 'Minor 6th'],
    text: 'Name the following intervals. Find the perfect 5th first. One half step above it is a minor 6th, and a whole step above it a major 6th.',
    shows: [
      [key('C', 4), key('A', 4)],
      [key('E', 4), key('C', 5)],
    ],
    answers: answersFor('2nd', '3rd', '4th', '5th', '6th', 'octave'),
    pairs: [
      [key('D', 4), key('B', 4)],
      [key('A', 3), key('F', 4)],
      [key('D', 4), key('G', 4)],
      [key('G', 3), key('E', 4)],
      [key('B', 3), key('G', 4)],
    ],
  },
  {
    tags: ['Major 7th', 'Minor 7th'],
    text: 'Name the following intervals. Find the octave first. One half step below it is a major 7th, and a whole step below it a minor 7th.',
    shows: [
      [key('C', 4), key('B', 4)],
      [key('D', 4), key('C', 5)],
    ],
    answers: QUALITIES.map(titled),
    pairs: [
      [key('G', 3), key('F', 4)],
      [key('F', 3), key('E', 4)],
      [key('B', 3), key('A', 4)],
      [key('C', 4), key('A', 4)],
      [key('A', 3), key('G', 4)],
    ],
  },
  {
    tags: ['Major', 'Minor', 'Perfect'],
    text: 'Now all of them, mixed. Count the white keys to name the interval, then use its rule to find its size.',
    shows: [],
    answers: QUALITIES.map(titled),
    pairs: [
      [key('E', 4), key('A', 4)],
      [key('D', 4), key('F', 4)],
      [key('F', 4), key('G', 4)],
      [key('D', 4), key('C', 5)],
      [key('E', 4), key('B', 4)],
      [key('C', 4), key('A', 4)],
      [key('E', 4), key('C', 5)],
    ],
  },
]

const nameOf = (note: number) => LETTER_OF[note % 12]!

/** Any key by name, a black one by its sharp: the 5th above B is F#. */
const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const keyName = (note: number) => SHARP_NAMES[note % 12]!

/** `a half step` or `a whole step`. */
const step = (size: number) => (size === 1 ? 'a half step' : 'a whole step')

/** The quality two white keys make, by their letters and half steps. */
function qualityOf(from: number, to: number) {
  const name = INTERVAL_NAMES[whiteKeysBetween(from, to).length]!
  const found = QUALITIES.find(([, named, size]) => named === name && size === to - from)
  if (!found) throw new Error(`${nameOf(from)} to ${nameOf(to)} is not taught here`)
  return found
}

/**
 * Why a wrong answer is wrong: the letters, where its name is wrong; else the
 * right size by its rule, from what it is measured from.
 */
function whyNot(from: number, to: number, answer: string): string {
  const picked = QUALITIES.find((each) => titled(each) === answer)!
  const right = qualityOf(from, to)
  const [quality, name, size] = right
  if (picked[1] !== name) return `Count the letters again. ${countedOut(from, to)}.`
  const [one, two] = [nameOf(from), nameOf(to)]
  const so = `so this is a ${quality} ${name}`
  if (name === '6th') {
    const fifth = keyName(from + 7)
    return `Find the 5th first: ${one} to ${fifth}. ${two} is ${step(size - 7)} above ${fifth}, ${so}.`
  }
  if (name === '7th')
    return `Find the octave first: ${one} to ${one}. ${two} is ${step(12 - size)} below it, ${so}.`
  if (name === '2nd') return `${one} to ${two} is ${step(size)}, ${so}.`
  const by = size === 4 ? 'two whole steps' : 'a half step less than two whole steps'
  return `${one} to ${two} is ${size} half steps, ${by}, ${so}.`
}

/** The lesson's questions, a challenge's dialog on the first of each. Pairs off the keyboard are left out. */
export function intervalQualities(range: NoteRange): Exercise {
  const steps: ExerciseStep[] = []
  for (const challenge of CHALLENGES) {
    const asked = challenge.pairs.filter(([from, to]) => from >= range.low && to <= range.high)
    asked.forEach(([from, to], at) => {
      // The keys keep their letters once answered: the question is a name (the user, 2026-12-01).
      const { count, between } = halfStepsCounted(from, to)
      const right = titled(qualityOf(from, to))
      const step = question(steps.length, 'What interval is this?', {
        keys: [from, to],
        between,
        // Every key here is white: C major, lit (the user, 2026-12-09).
        scale: majorScale(0),
        options: challenge.answers,
        answer: challenge.answers.indexOf(right),
        // The 4th, 5th and octave in whole steps, as everywhere they are named (the user, 2026-12-01).
        says: `${WHOLE_STEPS[right] ?? halfSteps(count)}: a ${right.toLowerCase()}.`,
        legend: legendOf(challenge.answers),
        wrong: Object.fromEntries(
          challenge.answers.flatMap((answer, index) =>
            answer === right ? [] : [[index, whyNot(from, to, answer)]],
          ),
        ),
      })
      steps.push(at === 0 ? { ...step, challenge: dialogOf(challenge) } : step)
    })
  }
  return choiceLesson(
    {
      id: 'lesson:interval-qualities',
      title: 'Major, minor and perfect intervals',
      subtitle: 'Count the letters, then the half steps',
      facts: [{ label: 'Intervals', value: 'Minor 2nd to perfect octave' }],
    },
    steps,
  )
}

/** What a 6th and a 7th are measured from: the perfect 5th, and the octave. */
const MEASURED_FROM: Readonly<Record<string, readonly [number, string]>> = {
  '6th': [7, '5th'],
  '7th': [12, 'Octave'],
}

/**
 * Two keys drawn on a card, named with their rule: `Major 3rd: 4 half steps`.
 * A 6th or a 7th marks the key its rule measures from. Four cards in a row
 * draw no key beyond the two, to leave the keys tall enough to read.
 */
const drawn = ([from, to]: Pair, around = 1) => {
  const quality = qualityOf(from, to)
  const drawing = keysDrawing([from, to], 'right', `${titled(quality)}: ${quality[3]}`, around)
  const measured = MEASURED_FROM[quality[1]]
  if (!measured) return drawing
  const [above, label] = measured
  // Counted in white keys from the first, which `played` places.
  const at = drawing.played[0]! + whiteKeysBetween(from, from + above).length - 1
  return { ...drawing, marked: { at, label } }
}

/**
 * What the introduction draws: a major and a minor 3rd, the same number of
 * white keys. C to E and D to F, the two its words name.
 */
export const INTRODUCED = (
  [
    [key('C', 4), key('E', 4)],
    [key('D', 4), key('F', 4)],
  ] as const
).map((pair) => drawn(pair))

/** A challenge's dialog: its words, and each pair it shows drawn with its size. */
function dialogOf(challenge: Challenge): StepChallenge {
  return {
    title: 'Interval challenge',
    tags: challenge.tags,
    text: challenge.text,
    drawings: challenge.shows.map((pair) => drawn(pair, challenge.shows.length > 2 ? 0 : 1)),
  }
}
