import type { NoteRange } from '../domain/device-schemas.js'
import type { Hand } from '../music/fingering.js'
import { keysDrawing } from './challenges.js'
import type { ChallengeDrawing, Exercise, ExerciseStep } from './exercise.js'
import { countedOut, INTERVAL_NAMES, LETTER_OF, MIDDLE_C, whiteKeysBetween } from './lesson-keys.js'

/*
 * A lesson of intervals played in challenges, as the user approved it
 * (2026-11-28, widened to the octave 2026-11-29): every interval shown and
 * falling, a pair at a time with a beat's rest after it so no two make a tune.
 * Two pairs make a challenge, said and drawn before it begins
 * (`ExerciseStep.challenge`), each bringing in a size the one before did not
 * have. Melodic intervals plays each pair one note after the other; Harmonic
 * intervals, both keys together. A lesson gives only its sets.
 */

const WHITE_KEY = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 } as const

/** A white key by its letter and octave: `key('E', 4)` is the E above middle C. */
export const key = (letter: keyof typeof WHITE_KEY, octave: number) =>
  MIDDLE_C + 12 * (octave - 4) + WHITE_KEY[letter]

/** The hand that plays a set, and its pairs: each from its first key to its second. */
export interface IntervalSet {
  readonly hand: Hand
  readonly pairs: readonly (readonly [number, number])[]
}

/** How a lesson plays each pair: one note after the other, or both keys at once. */
export type IntervalPlay = 'melodic' | 'harmonic'

const nameOf = (note: number) => LETTER_OF[note % 12]!

/** Said with its article: `a 3rd`, `an octave`. */
const aOf = (name: string) => (name === 'octave' ? `an ${name}` : `a ${name}`)

/** As a chip or a card names it: `3rd`, `Octave`. */
const titled = (name: string) => (/^\d/.test(name) ? name : name[0]!.toUpperCase() + name.slice(1))

/*
 * Under the challenge where the left hand takes over. The others have no line
 * under them: an interval is two keys, with no fingering to watch (the user,
 * 2026-12-16).
 */
const LEFT_STARTS =
  'Your left hand starts here, and moves for each pair. The blue bars represent your left hand.'

interface Pair {
  readonly from: number
  readonly to: number
  /** As named: `3rd`, `octave`. */
  readonly name: string
  /** Which way it goes; none for a unison, or two keys together. */
  readonly way?: 'up' | 'down'
  readonly drawn: ChallengeDrawing
}

/**
 * A pair in words, as the user worded it (2026-11-28): met for the first time,
 * "the interval of a 3rd, going up from C to E"; again, "a 3rd interval going
 * up, from D to F"; second in a challenge, "a 3rd going down, from A to F". Two
 * keys together are "C and E together", or "on F and A" said second again.
 */
function said(pair: Pair, play: IntervalPlay, form: 'new' | 'again' | 'then'): string {
  const { from, to, name, way } = pair
  const keys = `${nameOf(from)} to ${nameOf(to)}`
  const named =
    form === 'new'
      ? `the interval of ${aOf(name)}`
      : form === 'again'
        ? `${aOf(name)} interval`
        : aOf(name)
  if (play === 'harmonic')
    return form === 'then'
      ? `${named} on ${nameOf(from)} and ${nameOf(to)}`
      : `${named}, ${nameOf(from)} and ${nameOf(to)} together`
  if (!way) return `${named}, on ${nameOf(from)} twice`
  return form === 'new'
    ? `${named}, going ${way} from ${keys}`
    : `${named} going ${way}, from ${keys}`
}

/**
 * A challenge in words: each pair named as an interval, which way it goes, and
 * its keys. The left hand's say which hand.
 */
function challengeText(
  pairs: readonly Pair[],
  hand: Hand,
  play: IntervalPlay,
  met: ReadonlySet<string>,
): string {
  const [one, two] = pairs as [Pair, Pair | undefined]
  const opening = said(one, play, met.has(one.name) ? 'again' : 'new')
  const start = `${hand === 'left' ? 'With your left hand, play' : 'Play'} ${opening}.`
  if (!two) return start
  const fresh = !met.has(two.name) && two.name !== one.name
  return `${start} Then ${said(two, play, fresh ? 'new' : 'then')}.`
}

/**
 * The fingers for a pair, from the thumb (2026-11-29): the right hand's on the
 * lower key, the left's on the upper, and the finger with the interval's number
 * on the other, up to the little finger; 6ths to octaves stretch from 1 to 5.
 * A unison is the thumb twice.
 */
function fingersFor(from: number, to: number, hand: Hand): [number, number] {
  if (from === to) return [1, 1]
  const reach = Math.min(5, whiteKeysBetween(from, to).length)
  const thumbOn = hand === 'right' ? Math.min(from, to) : Math.max(from, to)
  const fingerOf = (note: number) => (note === thumbOn ? 1 : reach)
  return [fingerOf(from), fingerOf(to)]
}

/** The lesson's exercise. A pair off the keyboard is left out. */
export function intervalChallenges(
  sets: readonly IntervalSet[],
  range: NoteRange,
  play: IntervalPlay,
  about: Pick<Exercise, 'id' | 'title' | 'subtitle'> & {
    readonly intervals: string
    /** Each challenge's recording, where it has one, in order: the web app's `src/assets/narration/`. */
    readonly narrations?: readonly (string | undefined)[]
  },
): Exercise {
  let challenges = 0
  const steps: ExerciseStep[] = []
  const met = new Set<string>()
  const fingersUsed: Record<Hand, Set<number>> = { left: new Set(), right: new Set() }
  // Each pair ends with its keys let go after a beat, and a beat's rest.
  const rest = { beats: 2, holds: [1] }
  let lastHand: Hand | null = null
  for (const { hand, pairs } of sets) {
    const kept: Pair[] = pairs
      .filter((pair) => Math.min(...pair) >= range.low && Math.max(...pair) <= range.high)
      .map(([from, to]) => {
        const name = INTERVAL_NAMES[whiteKeysBetween(from, to).length]!
        const way =
          play === 'harmonic' || from === to
            ? undefined
            : to > from
              ? ('up' as const)
              : ('down' as const)
        const label =
          play === 'harmonic'
            ? `Harmonic ${name}`
            : way
              ? `${way === 'up' ? 'Upward' : 'Downward'} ${name}`
              : titled(name)
        const drawn = { ...keysDrawing([from, to], hand, label), ...(way && { way }) }
        return { from, to, name, way, drawn }
      })
    kept.forEach((pair, at) => {
      const { from, to, name, way } = pair
      const [first, second] = fingersFor(from, to, hand)
      fingersUsed[hand].add(first).add(second)
      const id = () => `${from}-${to}-${steps.length}`
      if (play === 'harmonic') {
        const [low, high] = from < to ? [from, to] : [to, from]
        const [lowFinger, highFinger] = from === low ? [first, second] : [second, first]
        steps.push({
          id: id(),
          notes: [low, high],
          fingers: [
            { finger: lowFinger, hand, cue: countedOut(low, high) },
            { finger: highFinger, hand },
          ],
          label: `${nameOf(low)} + ${nameOf(high)}`,
          // Each key its own letter, not the pair's name on both.
          noteLabels: [nameOf(low), nameOf(high)],
          ...rest,
        })
      } else {
        const said = way ? `${way === 'up' ? 'Up' : 'Down'} ${aOf(name)}` : titled(name)
        steps.push({
          id: id(),
          notes: [from],
          fingers: [{ finger: first, hand, cue: said }],
          label: nameOf(from),
        })
        steps.push({
          id: id(),
          notes: [to],
          fingers: [{ finger: second, hand, cue: countedOut(from, to) }],
          label: nameOf(to),
          ...rest,
        })
      }
      // Two pairs a challenge, said before its first key.
      if (at % 2 === 0) {
        const these = kept.slice(at, at + 2)
        const starts = steps.length - (play === 'harmonic' ? 1 : 2)
        steps[starts] = {
          ...steps[starts]!,
          challenge: {
            title: 'Interval challenge',
            tags: [...new Set(these.map((each) => titled(each.name)))],
            text: challengeText(these, hand, play, met),
            ...(hand === 'left' && lastHand !== 'left' && { reminder: LEFT_STARTS }),
            drawings: these.map((each) => each.drawn),
            ...(about.narrations?.[challenges] && { narration: about.narrations[challenges] }),
          },
        }
        for (const each of these) met.add(each.name)
        lastHand = hand
        challenges++
      }
    })
  }
  const played = steps.flatMap((step) => step.notes)
  const pitchClasses = [...new Set(played.map((note) => note % 12))].sort((a, b) => a - b)
  return {
    id: about.id,
    kind: 'exercise',
    title: about.title,
    subtitle: about.subtitle,
    // No "take notice of the hand": an interval has no fingering to watch (the user, 2026-12-16).
    guideQuiet: true,
    steps,
    pitchClasses,
    rootPitchClass: null,
    pitchNames: Object.fromEntries(pitchClasses.map((pitch) => [pitch, nameOf(pitch)])),
    notes: played,
    keyFifths: null,
    facts: [{ label: 'Intervals', value: about.intervals }],
    fingerings: (['left', 'right'] as const).flatMap((hand) => {
      const fingers = [...fingersUsed[hand]].sort((a, b) => (hand === 'right' ? a - b : b - a))
      return fingers.length ? [{ hand, fingers, source: 'derived' as const, perStep: 1 }] : []
    }),
    defaultBpm: 60,
  }
}
