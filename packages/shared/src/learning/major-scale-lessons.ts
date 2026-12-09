import type { NoteRange } from '../domain/device-schemas.js'
import { scaleFingering, type Hand } from '../music/fingering.js'
import type { FingeringSystemId } from '../music/fingering-system.js'
import { findScaleType, octaveNotes, spellScale } from '../music/scales.js'
import { keysDrawing, spelledDrawing, walkChallenges, type StartWords } from './challenges.js'
import type { Exercise, ExerciseStep } from './exercise.js'
import type { LessonAbout } from './lesson-exercise.js'
import { MIDDLE_C } from './lesson-keys.js'

/*
 * Major scales, as much of them as Interval qualities needs (the user,
 * 2026-12-09): between Measuring intervals and Interval qualities, so a
 * question that says "In G major" names something the student has played. The
 * fuller study, fingering in every key, minor scales, comes after Intervals.
 *
 * The C major scale first: the seven white keys from C, and C again, the right
 * hand from middle C and the left an octave lower, each up and back down,
 * fingered as the player's fingering system fingers C major and played in
 * challenges where a hand starts and where it crosses, as the keyboard's
 * alphabet walks are.
 *
 * Then the formula: the one pattern of whole and half steps every major scale
 * follows, played up from C, then G, which lands on F♯, then F, which lands on
 * B♭. No key has two names in it (the user, 2026-12-09): G major's black key
 * is a sharp, F major's another key, a flat. Why F♯ and not G♭ is the next
 * lesson's, Each letter once.
 */

const MAJOR = findScaleType('major')!
const C_MAJOR = spellScale(0, MAJOR, 'C')
const LETTERS = C_MAJOR.notes.map((pitch) => pitch.name)

/** One octave of a major scale up from `root`: its keys, their names, and a hand's fingers on them. */
function octaveOf(tonic: string, root: number, hand: Hand, system?: FingeringSystemId) {
  // From the C at or below the root: `octaveNotes` adds the root's pitch class to it.
  const notes = octaveNotes(root % 12, MAJOR, root - (root % 12))
  const names = spellScale(root % 12, MAJOR, tonic).notes.map((pitch) => pitch.name)
  const { fingers } = scaleFingering({
    rootName: tonic,
    scaleTypeId: MAJOR.id,
    hand,
    octaves: 1,
    notes,
    system,
  })
  return { notes, names: [...names, names[0]!], fingers }
}

/** Where each hand plays its octave: the right from middle C, the left the C below. */
const HANDS: readonly { hand: Hand; root: number }[] = [
  { hand: 'right', root: MIDDLE_C },
  { hand: 'left', root: MIDDLE_C - 12 },
]

/** What the scale says where a hand starts: its root, and the finger on it. */
const scaleStart: StartWords = (hand) =>
  hand === 'right'
    ? {
        text: 'Play the C major scale with your right hand: C, D, E, F, G, A, B, C, then back down. Start with your thumb on middle C.',
      }
    : {
        text: 'Now your left hand, an octave lower, starting with finger 5 on C. Up the scale, then back down.',
      }

/** The C major scale, each hand up its octave and back down. */
function cMajorScale(range: NoteRange, system?: FingeringSystemId): Exercise {
  const fingersOf = {} as Record<Hand, readonly number[]>
  const steps: ExerciseStep[] = HANDS.flatMap(({ hand, root }) => {
    const { notes: up, fingers } = octaveOf('C', root, hand, system)
    fingersOf[hand] = fingers
    // Up the octave, then down it, each key keeping its finger.
    const path = [...up.keys(), ...[...up.keys()].reverse().slice(1)]
    return path
      .map((index) => ({ note: up[index]!, index }))
      .filter(({ note }) => note >= range.low && note <= range.high)
      .map(({ note, index }, at) => {
        const letter = LETTERS[index % LETTERS.length]!
        return {
          id: `${hand}-${at}-${letter}`,
          notes: [note],
          fingers: [{ finger: fingers[index]!, hand }],
          label: letter,
          noteLabels: [letter],
        }
      })
  })
  const hands = HANDS.map(({ hand }) => hand).filter((hand) =>
    steps.some((step) => step.fingers[0]!.hand === hand),
  )
  const pitchClasses = octaveNotes(0, MAJOR, 0).slice(0, -1)
  return {
    id: 'lesson:c-major-scale',
    kind: 'exercise',
    title: 'The C major scale',
    subtitle: 'C to C on the white keys · right hand, then left',
    steps: walkChallenges(steps, 'Scale challenge', scaleStart),
    pitchClasses,
    rootPitchClass: 0,
    pitchNames: Object.fromEntries(pitchClasses.map((pc, at) => [pc, LETTERS[at]!])),
    notes: steps.flatMap((step) => step.notes),
    keyFifths: 0,
    facts: [{ label: 'Scale', value: 'C major' }],
    fingerings: hands.map((hand) => ({ hand, fingers: fingersOf[hand], source: 'standard' })),
    defaultBpm: 60,
  }
}

/** The pattern every major scale follows, in whole (2) and half (1) steps. */
const PATTERN = MAJOR.steps

/** Each scale the formula is played on: where it starts, and what its challenge says. */
const FORMULA_SCALES: readonly { tonic: string; root: number; tags: string[]; text: string }[] = [
  {
    tonic: 'C',
    root: MIDDLE_C,
    tags: ['C major'],
    text: 'Every major scale follows one pattern of whole and half steps: whole, whole, half, whole, whole, whole, half. On C, the half steps land where two white keys have no black key between them, E to F and B to C. Play up the C major scale and watch each step.',
  },
  {
    tonic: 'G',
    root: MIDDLE_C + 7,
    tags: ['G major', 'F♯'],
    text: 'Now start on G and follow the same pattern: whole, whole, half, whole, whole, whole, half. From E, a whole step lands on the black key above F, so G major uses F♯. Then a half step brings you up to G.',
  },
  {
    tonic: 'F',
    root: MIDDLE_C + 5,
    tags: ['F major', 'B♭'],
    text: 'Now start on F. Whole, whole takes you F, G, A. The next step is a half step, so it lands on the black key below B: F major uses B♭.',
  },
]

/**
 * The step just taken, said on its key as it is played: `Whole step`, and
 * `thumb under` where the thumb tucks under, from a white key or a black one.
 */
function stepCue(before: ExerciseStep | undefined, step: ExerciseStep): string | undefined {
  if (!before) return undefined
  const size = step.notes[0]! - before.notes[0]! === 1 ? 'Half step' : 'Whole step'
  const tucked = step.fingers[0]!.finger === 1 && before.fingers[0]!.finger > 1
  return tucked ? `${size}, thumb under` : size
}

/** The major scale formula: the pattern played up from C, G and F, the right hand from each. */
function majorScaleFormula(range: NoteRange, system?: FingeringSystemId): Exercise {
  const steps: ExerciseStep[] = FORMULA_SCALES.flatMap(({ tonic, root, tags, text }) => {
    const { notes, names, fingers } = octaveOf(tonic, root, 'right', system)
    if (notes.some((note) => note < range.low || note > range.high)) return []
    const scale: ExerciseStep[] = notes.map((note, at) => ({
      id: `${tonic}-${at}-${names[at]}`,
      notes: [note],
      fingers: [{ finger: fingers[at]!, hand: 'right' as const }],
      label: names[at]!,
      noteLabels: [names[at]!],
    }))
    // On the finger, where the keyboard shows it on the key.
    const cued = scale.map((step, at) => {
      const cue = stepCue(scale[at - 1], step)
      return cue ? { ...step, fingers: [{ ...step.fingers[0]!, cue }] } : step
    })
    const drawing = spelledDrawing(
      notes.map((note, at) => ({ note, name: names[at]! })),
      'right',
      `${tonic} major: whole, whole, half, whole, whole, whole, half`,
      0,
    )
    return [
      { ...cued[0]!, challenge: { title: 'Scale challenge', tags, text, drawings: [drawing] } },
      ...cued.slice(1),
    ]
  })
  const named = new Map(steps.map((step) => [step.notes[0]! % 12, step.label]))
  const pitchClasses = [...named.keys()].sort((a, b) => a - b)
  return {
    id: 'lesson:major-scale-formula',
    kind: 'exercise',
    title: 'Major scale formula',
    subtitle: 'Whole, whole, half, whole, whole, whole, half · C, G and F major',
    steps,
    pitchClasses,
    rootPitchClass: null,
    pitchNames: Object.fromEntries(named),
    notes: steps.flatMap((step) => step.notes),
    keyFifths: null,
    facts: [{ label: 'Pattern', value: PATTERN.map((size) => (size === 1 ? 'H' : 'W')).join(' ') }],
    fingerings: [],
    defaultBpm: 60,
  }
}

export const MAJOR_SCALE_LESSONS = {
  'c-major-scale': (range: NoteRange, options: { fingering?: FingeringSystemId }) =>
    cMajorScale(range, options.fingering),
  'major-scale-formula': (range: NoteRange, options: { fingering?: FingeringSystemId }) =>
    majorScaleFormula(range, options.fingering),
} as const

export const MAJOR_SCALE_ABOUT: Readonly<Record<keyof typeof MAJOR_SCALE_LESSONS, LessonAbout>> = {
  'c-major-scale': {
    // Claude's draft (2026-12-09), until the user has seen it.
    objective:
      'A scale is a row of keys played in order, from one key up to the same letter an octave higher. The C major scale starts on C and uses only the white keys: C, D, E, F, G, A, B, C. The key a scale starts on is its root, and gives the scale its name.',
    drawings: [keysDrawing(octaveNotes(0, MAJOR, MIDDLE_C), 'right', 'C major: C to C', 0)],
    how: [
      { who: 'Right hand', text: 'From middle C, thumb first, up the scale and back down.' },
      { who: 'Left hand', text: 'An octave lower, from finger 5, up the scale and back down.' },
    ],
  },
  'major-scale-formula': {
    // Claude's draft (2026-12-09), until the user has seen it.
    objective:
      "A major scale can start on any key. What makes it major is its pattern of whole and half steps: whole, whole, half, whole, whole, whole, half. Follow the pattern up from any key, and you play that key's major scale.",
    drawings: [
      keysDrawing(
        octaveNotes(0, MAJOR, MIDDLE_C),
        'right',
        'Whole, whole, half, whole, whole, whole, half',
        0,
      ),
    ],
    how: [
      { who: 'Right hand', text: 'Up one octave from each key in turn: C, then G, then F.' },
      { text: 'Each step tells you whether it was a whole step or a half step.' },
    ],
  },
}
