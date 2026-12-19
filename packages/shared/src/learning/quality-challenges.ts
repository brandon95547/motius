import type { NoteRange } from '../domain/device-schemas.js'
import { spelledDrawing } from './challenges.js'
import { choiceLesson, halfStepsCounted, majorScale, question } from './choice-lessons.js'
import { whiteIndex } from './crossings.js'
import type { Exercise, ExerciseStep, StepChallenge } from './exercise.js'
import { key } from './interval-challenges.js'
import { INTERVAL_NAMES } from './lesson-keys.js'

/*
 * The machinery of the lessons that ask an interval's quality from two spelled
 * keys, Augmented and diminished intervals and Enharmonic intervals: the
 * qualities taught, keys spelled as a question names them, the cards, and the
 * questions with why a wrong answer is wrong. Each lesson keeps its own
 * challenges in its own module.
 */

/**
 * Every quality asked here, by number then size: its words, its number in
 * letters, its size in half steps, and its size as it is said everywhere, the
 * key beside each question, the cards and the answers. Said in half or whole
 * steps, never from another interval: the student has not learned the perfect
 * 4th and 5th by heart (the user, 2026-12-07). From the 4th up in whole steps,
 * as Major, minor and perfect intervals gives the 4th, 5th and octave.
 */
const QUALITIES = [
  ['perfect', 'unison', 1, 0, 'the same key'],
  ['augmented', 'unison', 1, 1, 'a half step'],
  ['major', '2nd', 2, 2, 'a whole step'],
  ['augmented', '2nd', 2, 3, '3 half steps'],
  ['perfect', '4th', 4, 5, '2½ whole steps'],
  ['augmented', '4th', 4, 6, '3 whole steps'],
  ['diminished', '5th', 5, 6, '3 whole steps'],
  ['perfect', '5th', 5, 7, '3½ whole steps'],
  ['augmented', '5th', 5, 8, '4 whole steps'],
  ['diminished', '7th', 7, 9, '4½ whole steps'],
  ['minor', '7th', 7, 10, '5 whole steps'],
] as const

type Quality = (typeof QUALITIES)[number]

/** A size as it starts a line: `4 whole steps`, `The same key`. */
const capital = (text: string) => `${text[0]!.toUpperCase()}${text.slice(1)}`

/**
 * `augmented 5th`, `perfect 5th`; the same key twice is a unison, as it is
 * taught, never a perfect unison (the user, 2026-12-17).
 */
const words = ([quality, name]: Quality) =>
  quality === 'perfect' && name === 'unison' ? name : `${quality} ${name}`

/** `Augmented 5th`, as an answer is written. */
const titled = (each: Quality) => capital(words(each))

/** `an augmented 5th`, `a perfect 5th`, `a unison`. */
const said = (each: Quality) => `${each[0] === 'augmented' ? 'an' : 'a'} ${words(each)}`

export const answersOf = (...titles: string[]) =>
  QUALITIES.map(titled).filter((t) => titles.includes(t))

/** Each answer offered, with its size: the key beside the question. */
const legendOf = (answers: readonly string[]) =>
  QUALITIES.filter((each) => answers.includes(titled(each))).map(
    (each) => [titled(each), capital(each[4])] as const,
  )

/** A key as a question spells it: its note, its name, and its letter's place from C0. */
interface Spelled {
  readonly note: number
  readonly name: string
  readonly letter: number
}

/** A key by its spelled name and octave: `G♯`, 4 is the G sharp above middle C. */
function spelled(name: string, octave: number): Spelled {
  const white = key(name[0] as Parameters<typeof key>[0], octave)
  const shift = name.endsWith('♯') ? 1 : name.endsWith('♭') ? -1 : 0
  return { note: white + shift, name, letter: whiteIndex(white) }
}

type Pair = readonly [Spelled, Spelled]

/** The quality two spelled keys make, by their letters and half steps. */
function qualityOf([from, to]: Pair): Quality {
  const number = to.letter - from.letter + 1
  const found = QUALITIES.find(
    ([, , count, size]) => count === number && size === to.note - from.note,
  )
  if (!found) throw new Error(`${from.name} to ${to.name} is not taught here`)
  return found
}

const COUNTED = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight']
const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']

/** `C, D, E, F, G: five letters, a 5th`. */
function lettersOut([from, to]: Pair): string {
  const count = to.letter - from.letter + 1
  // A unison's one letter, both keys on it: C and C♯.
  if (count === 1) {
    const keys = from.name === to.name ? from.name : `${from.name} and ${to.name}`
    return `${keys}: one letter, a unison`
  }
  // The ends as spelled, so the count ends on the key named: C, D, E, F, G♭.
  const letters = Array.from({ length: count }, (_, at) => LETTERS[(from.letter + at) % 7]!)
  letters[0] = from.name
  letters[count - 1] = to.name
  const name = INTERVAL_NAMES[count]!
  return `${letters.join(', ')}: ${COUNTED[count]} ${count === 1 ? 'letter' : 'letters'}, a ${name}`
}

/** Why a wrong answer is wrong: the letters, where its number is wrong; else its size. */
function whyNot(pair: Pair, answer: string): string {
  const picked = QUALITIES.find((each) => titled(each) === answer)!
  const right = qualityOf(pair)
  if (picked[1] !== right[1]) return `Count the letters again. ${lettersOut(pair)}.`
  return `${pair[0].name} to ${pair[1].name} is ${right[4]}, so this is ${said(right)}.`
}

export interface Challenge {
  readonly tags: readonly string[]
  readonly text: string
  /** The pairs its dialog draws, each named with its size. */
  readonly shows: readonly Pair[]
  readonly answers: readonly string[]
  readonly pairs: readonly Asked[]
  /** Its dialog read aloud, a file in the web app's `src/assets/narration/`. */
  readonly narration?: string
}

export const p = (from: string, fromOctave: number, to: string, toOctave: number): Pair => [
  spelled(from, fromOctave),
  spelled(to, toOctave),
]

/** The keys the lessons play in, by their tonic's pitch class. */
const TONICS = { 'C major': 0, 'G major': 7, 'D-flat major': 1 } as const
type Key = keyof typeof TONICS

/** A question's two keys, and the key the music is in: C major where none is given. */
interface Asked {
  readonly pair: Pair
  readonly key?: Key
}

/**
 * Whether a question says its key: only where the key decides between an
 * augmented 4th and a diminished 5th, on a black key, F♯ in G major or G♭ in
 * D-flat major (the user, 2026-12-09). Elsewhere the lit scale shows it.
 */
const saysKey = ([from, to]: Pair, [quality, name]: Quality) =>
  ((quality === 'augmented' && name === '4th') || (quality === 'diminished' && name === '5th')) &&
  (from.name.length > 1 || to.name.length > 1)

export const inKey = (key: Key, ...pairs: Pair[]): Asked[] => pairs.map((pair) => ({ pair, key }))
export const unkeyed = (...pairs: Pair[]): Asked[] => pairs.map((pair) => ({ pair }))

export const FOURTH_AND_FIFTH = answersOf(
  'Perfect 4th',
  'Augmented 4th',
  'Diminished 5th',
  'Perfect 5th',
)

/**
 * Two keys drawn on a card, named with their size: `Augmented 5th: 4 whole
 * steps`. A top key with a sharp or flat that makes it augmented or
 * diminished is drawn moved there from its plain key, an arrow from G to G♯,
 * so the card shows which key moved (the user, 2026-12-07). A perfect one,
 * F to B♭, has no arrow: nothing moved to make it (2026-12-17).
 */
export const drawn = (pair: Pair, around = 1) => {
  const quality = qualityOf(pair)
  const top = pair[1]
  const altered = quality[0] === 'augmented' || quality[0] === 'diminished'
  const plain = !altered
    ? null
    : top.name.endsWith('♯')
      ? top.note - 1
      : top.name.endsWith('♭')
        ? top.note + 1
        : null
  return spelledDrawing(
    pair,
    'right',
    `${titled(quality)}: ${quality[4]}`,
    around,
    plain === null ? undefined : { from: plain, to: top.note },
  )
}

/** A challenge's dialog: its words, and each pair it shows drawn with its size. */
function dialogOf(challenge: Challenge): StepChallenge {
  return {
    title: 'Interval challenge',
    tags: challenge.tags,
    text: challenge.text,
    drawings: challenge.shows.map((pair) => drawn(pair, challenge.shows.length > 2 ? 0 : 1)),
    ...(challenge.narration && { narration: challenge.narration }),
  }
}

/**
 * A lesson of challenges about qualities: its questions, a challenge's dialog
 * on the first of each. Pairs off the keyboard are left out.
 */
export function qualityLesson(
  range: NoteRange,
  lesson: Parameters<typeof choiceLesson>[0],
  challenges: readonly Challenge[],
): Exercise {
  const steps: ExerciseStep[] = []
  for (const challenge of challenges) {
    const asked = challenge.pairs.filter(
      ({ pair: [from, to] }) => from.note >= range.low && to.note <= range.high,
    )
    asked.forEach(({ pair, key: inKey }, at) => {
      const [from, to] = pair
      const quality = qualityOf(pair)
      const right = titled(quality)
      const size = quality[3]
      // The keys by name in the question: the top key's letter decides a 4th from a 5th (the user, 2026-12-07).
      const ask = `${inKey && saysKey(pair, quality) ? `In ${inKey}, what` : 'What'} interval is ${from.name} to ${to.name}?`
      const step = question(steps.length, ask, {
        keys: size === 0 ? [from.note] : [from.note, to.note],
        names: { [from.note]: from.name, [to.note]: to.name },
        between: halfStepsCounted(from.note, to.note).between,
        // The key's scale, lit: a note raised or lowered on its way shows outside it (the user, 2026-12-09).
        scale: majorScale(TONICS[inKey ?? 'C major']),
        options: challenge.answers,
        answer: challenge.answers.indexOf(right),
        says: `${capital(quality[4])}: ${said(quality)}.`,
        legend: legendOf(challenge.answers),
        wrong: Object.fromEntries(
          challenge.answers.flatMap((answer, index) =>
            answer === right ? [] : [[index, whyNot(pair, answer)]],
          ),
        ),
      })
      steps.push(at === 0 ? { ...step, challenge: dialogOf(challenge) } : step)
    })
  }
  return choiceLesson(lesson, steps)
}
