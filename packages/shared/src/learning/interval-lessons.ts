import type { NoteRange } from '../domain/device-schemas.js'
import type { Hand } from '../music/fingering.js'
import type { Exercise, ExerciseStep } from './exercise.js'
import type { LessonAbout, LessonBuilder } from './lesson-exercise.js'
import { countingIntervals, INTERVAL_KEY } from './counting-intervals.js'
import { halfStepDistance } from './half-step-distance.js'
import { wholeStepDistance } from './whole-step-distance.js'
import { augmentedDiminished, INTRODUCED as AUGMENTED_INTRODUCED } from './augmented-diminished.js'
import { sharpsAndFlats, INTRODUCED as SHARPS_INTRODUCED } from './sharps-and-flats.js'
import { MAJOR_SCALE_ABOUT, MAJOR_SCALE_LESSONS } from './major-scale-lessons.js'
import { sameKeyNewName, INTRODUCED as RENAMED_INTRODUCED } from './same-key-new-name.js'
import { intervalQualities } from './interval-qualities.js'
import { MIDDLE_C } from './lesson-keys.js'
import { FINGERS_REMINDER } from './lesson-reminders.js'
import {
  HALF_STEP_DISTANCES,
  halfStepsDrawn,
  WHOLE_STEP_DISTANCES,
  wholeStepsDrawn,
} from './step-drawings.js'
import { harmonicIntervals } from './harmonic-intervals.js'
import { melodicIntervals } from './melodic-intervals.js'

/*
 * Intervals' lessons, in their own module, loaded the first time one of them
 * opens (`lesson-exercise.ts`).
 *
 * High or low and Pitch recognition are heard, as Faber's primer does (Theory
 * book p. 7: the teacher plays, the child says higher or lower). They are
 * Playing by Ear's on the app's outline now, off the course's path (the user,
 * 2026-12-16), and stay here with the lessons they were written beside.
 * Which way is higher on the keys is Piano Foundations' to teach (Left and
 * right); there it is heard.
 */

/** The second note of each question, from middle C: wide gaps first, then nearer, up and down mixed. */
const HIGH_OR_LOW = [
  MIDDLE_C + 12, // an octave up
  MIDDLE_C - 12, // an octave down
  MIDDLE_C - 7, // a fifth down
  MIDDLE_C + 7, // a fifth up
  MIDDLE_C + 4, // a third up
  MIDDLE_C - 3, // a third down
  MIDDLE_C + 2, // a step up
  MIDDLE_C - 1, // a half step down, the nearest of all
]

/**
 * High or low: the app plays middle C and then another note, and the player
 * answers on the keys, any key to the right of middle C for higher and any
 * to the left for lower. Middle C stays marked as the line between the two.
 */
function highOrLow(range: NoteRange): Exercise {
  const steps: ExerciseStep[] = HIGH_OR_LOW.map((second, index) => {
    const higher = second > MIDDLE_C
    return {
      id: `question-${index + 1}`,
      notes: [],
      fingers: [],
      // Named by number, not by its answer: the label is read out (the staff's, a screen reader's).
      label: `Question ${index + 1}`,
      prompt: [MIDDLE_C, second],
      answer: higher
        ? { from: MIDDLE_C + 1, to: range.high }
        : { from: range.low, to: MIDDLE_C - 1 },
      landmark: MIDDLE_C,
      ask: 'Or play a key: right of middle C is higher, left is lower.',
    }
  })
  return {
    id: 'lesson:high-or-low',
    kind: 'exercise',
    title: 'High or low?',
    subtitle: 'Hear two notes, then answer on the keys',
    steps,
    pitchClasses: [],
    rootPitchClass: null,
    pitchNames: { 0: 'C' },
    notes: [],
    keyFifths: null,
    facts: [{ label: 'Questions', value: String(steps.length) }],
    fingerings: [],
    defaultBpm: 72,
    stepsAre: 'questions',
    waits: true,
  }
}

/** C position's five keys, from middle C: the keys First Notes put under the right hand. */
const C_POSITION = [MIDDLE_C, MIDDLE_C + 2, MIDDLE_C + 4, MIDDLE_C + 5, MIDDLE_C + 7]
const [C, D, E, F, G] = C_POSITION as [number, number, number, number, number]

/** A note to find after middle C: far from it first, then nearer, and once C itself. */
const TO_FIND = [G, E, D, F, C]

/** Tunes to play back, each from middle C: steps, then skips, then both, as First Notes played them. */
const TO_ECHO = [
  [C, D, E],
  [C, D, C],
  [C, E, G],
  [C, E, G, E, C],
]

/**
 * Pitch recognition: the app plays middle C and then a note of C position, and
 * the player finds it on the keys, told Higher or Lower after a wrong key.
 * Then short tunes from middle C, played back a note at a time. Middle C is
 * the note every question is heard against: no one can name a note from
 * nothing, but anyone can hear how far it is from one they know.
 */
function pitchRecognition(): Exercise {
  const steps: ExerciseStep[] = []
  const ask = (prompt: readonly number[], note: number, says: string) =>
    steps.push({
      // Named by number, not by its answer: the label is read out.
      id: `question-${steps.length + 1}`,
      notes: [],
      fingers: [],
      label: `Question ${steps.length + 1}`,
      prompt,
      answer: { from: note, to: note },
      landmark: MIDDLE_C,
      ask: says,
    })
  for (const note of TO_FIND) ask([C, note], note, 'Play the second note')
  for (const tune of TO_ECHO) {
    // One prompt for the whole tune: it plays once, and is answered a note a step.
    tune.forEach((note, at) => ask(tune, note, at === 0 ? 'Play it back' : 'Next note'))
  }
  return {
    id: 'lesson:pitch-recognition',
    kind: 'exercise',
    title: 'Pitch recognition',
    subtitle: 'Find the note you hear, then play tunes back',
    steps,
    pitchClasses: [],
    rootPitchClass: null,
    pitchNames: { 0: 'C' },
    notes: [],
    keyFifths: null,
    facts: [
      { label: 'Notes to find', value: String(TO_FIND.length) },
      { label: 'Tunes', value: String(TO_ECHO.length) },
    ],
    fingerings: [],
    defaultBpm: 72,
    stepsAre: 'notes',
    waits: true,
  }
}

/** Every key's name, the black keys by their sharps: a half step up is a sharp. */
const SHARP_NAMES: Readonly<Record<number, string>> = {
  0: 'C',
  1: 'C♯',
  2: 'D',
  3: 'D♯',
  4: 'E',
  5: 'F',
  6: 'F♯',
  7: 'G',
  8: 'G♯',
  9: 'A',
  10: 'A♯',
  11: 'B',
}
const nameOf = (note: number) => SHARP_NAMES[note % 12]!

/** What a walk says on the way, by pitch class: going up, and coming back down. */
interface Cues {
  up: Readonly<Record<number, string>>
  down: Readonly<Record<number, string>>
}

/**
 * The half steps' cues: what a half step is, the two places where the next key
 * is white (every source: E to F and B to C), and where to turn, from C up to
 * C (the user, 2026-12-10).
 */
const HALF_STEP_CUES: Cues = {
  up: {
    0: 'Each key is the very next one: a half step',
    4: 'No black key here: the next key is white',
    11: 'The other place with no black key between',
  },
  down: {
    0: 'Now back down: no black key between C and B',
    5: 'No black key between F and E',
  },
}

/**
 * The whole steps' cues: a whole step skips one key, and the two places where
 * the key skipped is white, so the step lands on a black key (B to C♯, D♯ to F).
 */
const WHOLE_STEP_CUES: Cues = {
  up: {
    9: 'Skip one key each time: a whole step',
    11: 'Skip C, a white key, to land on C♯',
    3: 'Skip E, a white key, to land on F',
  },
  down: {
    7: 'Now back down, a whole step at a time',
    5: 'Skip E, to land on D♯',
    1: 'Skip C, to land on B',
  },
}

/** Which walk: the one around middle C, an octave lower, or an octave higher. */
type Octave = -1 | 0 | 1
const OCTAVE_TITLES = { 0: '', [-1]: ': one octave lower', 1: ': one octave higher' }
const OCTAVE_IDS = { 0: '', [-1]: '-lower', 1: '-higher' }

/**
 * A walk by one size of step: its lesson's name, how many keys a step moves,
 * where it starts and turns around middle C, and what it says.
 */
interface Walk {
  id: 'half-steps' | 'whole-steps'
  title: string
  subtitle: string
  keys: 1 | 2
  from: number
  to: number
  value: string
  cues: Cues
}
/** In C (the user, 2026-12-10): middle C up to the C above, every key. */
const HALF_STEPS: Walk = {
  id: 'half-steps',
  title: 'Half steps',
  subtitle: 'The very next key, black or white',
  keys: 1,
  from: MIDDLE_C,
  to: MIDDLE_C + 12,
  value: 'C to C and back, every key',
  cues: HALF_STEP_CUES,
}
/** The A below middle C up to the G above: a whole step from A lands on G. */
const WHOLE_STEPS: Walk = {
  id: 'whole-steps',
  title: 'Whole steps',
  subtitle: 'Skip one key, black or white',
  keys: 2,
  from: MIDDLE_C - 3,
  to: MIDDLE_C + 7,
  value: 'A to G and back, every other key',
  cues: WHOLE_STEP_CUES,
}

/**
 * A walk up and back down, a half step at a time from C to C, or a whole step
 * at a time from A to G (A, B, C♯, D♯, F, G): every move the same size, and
 * the places where the keyboard's pattern changes come up each way. Practice
 * is the same walk without the guidance. Then the same an octave lower, in the
 * left hand, which plays below middle C, and an octave higher. A key the
 * keyboard does not have is left out.
 *
 * No finger numbers (the user, 2026-12-10): the walk is about the step, not
 * the hand, so any finger will do; each key names only its hand.
 */
function stepWalk(range: NoteRange, walk: Walk, octave: Octave): Exercise {
  const low = walk.from + 12 * octave
  const high = walk.to + 12 * octave
  const hand: Hand = octave < 0 ? 'left' : 'right'
  const { up, down } = walk.cues
  const steps: ExerciseStep[] = []
  const play = (note: number, cue?: string) => {
    if (note < range.low || note > range.high) return
    steps.push({
      id: `${note}-${steps.length}`,
      notes: [note],
      fingers: [{ hand, ...(cue && { cue }) }],
      label: nameOf(note),
    })
  }
  for (let note = low; note <= high; note += walk.keys)
    play(note, (note === high ? down : up)[note % 12])
  // The last key ends the walk: a C that turned it at the top says nothing at the bottom.
  for (let note = high - walk.keys; note >= low; note -= walk.keys)
    play(note, note === low ? undefined : down[note % 12])
  const played = steps.flatMap((step) => step.notes)
  return {
    id: `lesson:${walk.id}${OCTAVE_IDS[octave]}`,
    kind: 'exercise',
    title: `${walk.title}${OCTAVE_TITLES[octave]}`,
    subtitle: walk.subtitle,
    steps,
    pitchClasses: [...new Set(played.map((note) => note % 12))].sort((a, b) => a - b),
    rootPitchClass: null,
    pitchNames: SHARP_NAMES,
    notes: played,
    keyFifths: null,
    facts: [{ label: 'Walk', value: walk.value }],
    fingerings: [],
    defaultBpm: 72,
  }
}

export const INTERVAL_LESSONS = {
  'high-or-low': (range) => highOrLow(range),
  'pitch-recognition': () => pitchRecognition(),
  'half-steps': (range) => stepWalk(range, HALF_STEPS, 0),
  'half-steps-lower': (range) => stepWalk(range, HALF_STEPS, -1),
  'half-steps-higher': (range) => stepWalk(range, HALF_STEPS, 1),
  'whole-steps': (range) => stepWalk(range, WHOLE_STEPS, 0),
  'whole-steps-lower': (range) => stepWalk(range, WHOLE_STEPS, -1),
  'whole-steps-higher': (range) => stepWalk(range, WHOLE_STEPS, 1),
  'half-step-distance': (range) => halfStepDistance(range),
  'whole-step-distance': (range) => wholeStepDistance(range),
  'sharps-and-flats': (range) => sharpsAndFlats(range),
  'counting-intervals': (range) => countingIntervals(range),
  'melodic-intervals': (range) => melodicIntervals(range),
  'harmonic-intervals': (range) => harmonicIntervals(range),
  ...MAJOR_SCALE_LESSONS,
  'interval-qualities': (range) => intervalQualities(range),
  'augmented-diminished': (range) => augmentedDiminished(range),
  'same-key-new-name': (range) => sameKeyNewName(range),
} as const satisfies Record<string, LessonBuilder>

/** How a lesson that asks qualities from two named keys is answered. */
const QUALITY_HOW: LessonAbout['how'] = [
  {
    text: 'Two keys are marked with their names. Count the letters to name the interval, counting your starting key as 1. Then count the half steps, without counting your starting key.',
  },
  { text: 'There is nothing to play.' },
]

/** How Melodic and Harmonic intervals are played: the hands, and the fingers from the thumb. */
const INTERVAL_HOW: LessonAbout['how'] = [
  { who: 'Right hand', text: 'Around middle C, from the thumb.' },
  { who: 'Left hand', text: 'An octave lower, from the thumb.' },
  {
    text: "Up to a 5th, the thumb and the finger with the interval's number. 6ths, 7ths and octaves stretch from 1 to 5.",
  },
]

/** Each lesson's introduction: what it asks, as a teacher would say it before the student starts. */
export const INTERVAL_ABOUT = {
  'high-or-low': {
    objective:
      'Listen to two notes. Is the second one higher or lower than the first? Choose Higher or Lower.',
    narration: 'high-or-low.webm',
    how: [
      { text: 'Each question plays middle C, then a second note.' },
      { text: 'Press the speaker to hear them again, as often as you like.' },
    ],
  },
  'pitch-recognition': {
    objective: 'Listen to middle C, then find the next note on the keyboard.',
    narration: 'pitch-recognition.webm',
    how: [
      { text: 'Right hand in C position: thumb on middle C, fingers over D, E, F and G.' },
      { text: 'Every note is one of those five keys.' },
      {
        text: 'In Lesson mode each note lights on the keys as it plays. Practice is by ear alone.',
      },
      { text: 'Press Hear it again as often as you like.' },
    ],
    remember: FINGERS_REMINDER,
    fingerChart: true,
  },
  'half-steps': {
    objective:
      'A half step is the very next key, black or white. Walk from middle C up to the next C one key at a time, then back down.',
    narration: 'half-steps.webm',
    drawings: halfStepsDrawn('right'),
    how: [
      {
        who: 'Right hand',
        text: 'Every key from middle C up to the next C, then back down.',
      },
      { text: 'Use any finger: this is about the step, not the fingering.' },
      { text: 'Each key is the very next one: no key is skipped.' },
    ],
  },
  'half-steps-lower': {
    objective:
      'The same half steps, one octave lower, with your left hand. Walk from C up to middle C one key at a time, then back down.',
    narration: 'half-steps-lower.webm',
    drawings: halfStepsDrawn('left', -12),
    how: [
      {
        who: 'Left hand',
        text: 'Every key from the C below middle C up to middle C, then back down.',
      },
      { text: 'Use any finger: this is about the step, not the fingering.' },
    ],
  },
  'half-steps-higher': {
    objective:
      'The same half steps, one octave higher, with your right hand. Walk from C up to the next C one key at a time, then back down.',
    narration: 'half-steps-higher.webm',
    drawings: halfStepsDrawn('right', 12),
    how: [
      {
        who: 'Right hand',
        text: 'Every key from the C above middle C up to the next C, then back down.',
      },
      { text: 'Use any finger: this is about the step, not the fingering.' },
    ],
  },
  'whole-steps': {
    objective:
      'A whole step is two half steps. Skip the very next key, black or white, and play the one after it. Start at A and move up to G in whole steps, then back down.',
    narration: 'whole-steps.webm',
    drawings: wholeStepsDrawn('right'),
    how: [
      {
        who: 'Right hand',
        text: 'Every other key from the A below middle C up to G, then back down.',
      },
      { text: 'Use any finger: this is about the step, not the fingering.' },
      { text: 'Each move skips exactly one key.' },
    ],
  },
  'whole-steps-lower': {
    objective:
      'The same whole steps, one octave lower, with your left hand. Start at A and move up to G in whole steps, then back down.',
    narration: 'whole-steps-lower.webm',
    drawings: wholeStepsDrawn('left', -12),
    how: [
      {
        who: 'Left hand',
        text: 'Every other key from A up to G below middle C, then back down.',
      },
      { text: 'Use any finger: this is about the step, not the fingering.' },
    ],
  },
  'whole-steps-higher': {
    objective:
      'The same whole steps, one octave higher, with your right hand. Start at A and move up to G in whole steps, then back down.',
    narration: 'whole-steps-higher.webm',
    drawings: wholeStepsDrawn('right', 12),
    how: [
      {
        who: 'Right hand',
        text: 'Every other key from the A above middle C up to G, then back down.',
      },
      { text: 'Use any finger: this is about the step, not the fingering.' },
    ],
  },
  'interval-qualities': {
    // The user's chosen words (2026-11-30, Option B; major and minor said
    // in half steps, Option A, 2026-12-06). No drawings: the first
    // challenge draws the 3rds (the user, 2026-12-16).
    objective:
      'The letters give an interval its number: C, D, E make a 3rd. The half steps tell major from minor: major has one half step more. C to E is 4 half steps, a major 3rd; D to F is 3, a minor 3rd.',
    // The user's recording (2026-12-16).
    narration: 'interval-qualities.webm',
    how: [
      {
        text: 'Two keys are marked. Count the letters to name the interval, counting your starting key as 1. Then count the half steps, without counting your starting key.',
      },
      { text: 'There is nothing to play.' },
    ],
    remember: 'The number counts letters. The half steps tell major from minor.',
  },
  'sharps-and-flats': {
    // The user's words, as recorded (2026-12-16), ending at "two names". The
    // drawings show it: F♯ and G♭, one black key (the user, 2026-12-16).
    objective:
      'A sharp raises a key a half step, to the very next key on the right. A flat lowers a key a half step, to the very next key on the left. So every black key has two names.',
    narration: 'sharps-and-flats.webm',
    drawings: SHARPS_INTRODUCED,
    how: [{ text: 'One key is marked. Choose its name.' }, { text: 'There is nothing to play.' }],
  },
  'augmented-diminished': {
    // Right and left, as Sharps and flats says it, in the user's words
    // (2026-12-16). No Remember line: it repeated the objective, and pushed
    // the dialog into scrolling (the user).
    objective:
      'Augmented means the very next key, black or white, to the right. Diminished means the very next key, black or white, to the left. The letters stay the same, so the number stays the same: C to G is a perfect 5th, and C to G♯ is an augmented 5th.',
    // The user's recording (2026-12-16).
    narration: 'augmented-diminished.webm',
    drawings: AUGMENTED_INTRODUCED,
    how: QUALITY_HOW,
  },
  'same-key-new-name': {
    // The user's pick, Option B, which introduces the term, as recorded (2026-12-18).
    objective:
      'In G major, the black key between F and G is called F♯. In D-flat major, the same key is called G♭. Two names for the same piano key are called enharmonic. C to F♯ is an augmented 4th, and C to G♭ is a diminished 5th. They sound the same but have different names, so they are enharmonic intervals.',
    narration: 'same-key-new-name.webm',
    drawings: RENAMED_INTRODUCED,
    how: QUALITY_HOW,
  },
  'half-step-distance': {
    // The user's approved words (2026-11-29).
    objective:
      'A half step is the very next key, black or white. To measure the distance between two keys, count the half steps without counting your starting key: C to E is four half steps.',
    narration: 'half-step-distance.webm',
    drawings: HALF_STEP_DISTANCES,
    how: [
      { text: 'Two keys are marked. Choose how many half steps apart they are.' },
      { text: 'There is nothing to play.' },
    ],
    remember: "Don't count the key you start on. Count each move to the next key.",
  },
  'whole-step-distance': {
    // The user's words, as recorded (2026-12-11).
    objective:
      'A whole step is two half steps, so count two keys at a time, black or white. C to E is 2 whole steps. C to F is 2½, two whole steps and a half step.',
    bold: ['whole step', 'C to E', 'C to F'],
    narration: 'whole-step-distance.webm',
    drawings: WHOLE_STEP_DISTANCES,
    how: [
      { text: 'Two keys are marked. Choose how many whole steps apart they are.' },
      { text: 'There is nothing to play.' },
    ],
    // No reminder: the objective already says a whole step is two half steps (the user, 2026-12-16).
  },
  'counting-intervals': {
    objective:
      'An interval describes the distance between two notes. For example, C to E is a 3rd because it spans three note letters: C, D, and E.',
    narration: 'counting-intervals.webm',
    keyChart: INTERVAL_KEY,
    how: [
      { text: 'Two keys are marked. Choose the interval between them.' },
      { text: 'One marked key is the same note twice: a unison.' },
      { text: 'There is nothing to play.' },
    ],
    remember: 'Always count your starting key as 1.',
  },
  'melodic-intervals': {
    objective:
      'A melodic interval is two notes played one after the other. Count the letters, counting your starting key as 1: C to E is a 3rd, and C up to the next C is an octave.',
    narration: 'melodic-intervals.webm',
    how: INTERVAL_HOW,
    remember: 'Always count your starting key as 1.',
  },
  'harmonic-intervals': {
    objective:
      'A harmonic interval is two notes played at the same time. Count it the same way: C and E together are a 3rd.',
    // The user's recording (2026-12-16).
    narration: 'harmonic-intervals.webm',
    how: INTERVAL_HOW,
    remember: 'Press both keys at exactly the same time.',
  },
  ...MAJOR_SCALE_ABOUT,
} as const satisfies Record<keyof typeof INTERVAL_LESSONS, LessonAbout>
