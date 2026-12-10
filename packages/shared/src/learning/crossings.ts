import type { Hand } from '../music/fingering.js'
import type { ExerciseStep } from './exercise.js'
import { LETTER_OF } from './lesson-keys.js'

/*
 * Where a hand crosses: the thumb tucked under the fingers, or a finger lifted
 * over the thumb, to go on past five keys. A lesson shows how in the challenge
 * that starts there (the user, 2026-11-28).
 *
 * Fingering guide (`~/sites/piano knowledge`, `topics/fingering-rulebook.md`
 * §2): thumb under going away from the body, a finger over the thumb coming
 * back. The right hand goes up with its fingers' numbers rising, the left hand
 * with them falling; a move against that is a crossing.
 */

export type CrossingKind = 'thumb-under' | 'finger-over'

/** A crossing, as the hand is just before it: on white keys, counted left to right. */
export interface StepCrossing {
  readonly hand: Hand
  readonly kind: CrossingKind
  /** Which way the music is going. */
  readonly direction: 'up' | 'down'
  /** The finger that crosses: 1 under, or 3 (say) over. */
  readonly finger: number
  /** The white keys drawn, left to right, by letter. */
  readonly keys: readonly string[]
  /** Fingers 1 to 3 where the hand holds them, by key (x.5 the black key after key x), the crossing finger included. */
  readonly fingers: readonly { readonly finger: number; readonly key: number }[]
  /** The key the crossing finger plays: x.5 a black key, as for the fingers. */
  readonly to: number
}

/** White keys counted from C0: two notes a step apart are one apart here. */
export const whiteIndex = (note: number) =>
  Math.floor(note / 12) * 7 +
  Object.keys(LETTER_OF)
    .map(Number)
    .indexOf(note % 12)

/** The letter of a white key, by its count from C0 (`whiteIndex`). */
export const letterAt = (index: number) =>
  LETTER_OF[[0, 2, 4, 5, 7, 9, 11][((index % 7) + 7) % 7]!]!

/**
 * The crossing from one step to the next, in one hand, or null. The hand is
 * drawn as it stands on the step before: each finger as many white keys from
 * that step's finger as their numbers are apart. From a black key, it is drawn
 * from the finger next to it on a white key: in F major, 4 on B♭ crosses to
 * C, with 3 on A. Null where a finger drawn (1 to 3) would be on a black key.
 */
export function crossingInto(before: ExerciseStep, step: ExerciseStep): StepCrossing | null {
  const was = before.fingers[0]
  const now = step.fingers[0]
  const from = before.notes[0]
  const to = step.notes[0]
  if (!was?.finger || !now?.finger || from === undefined || to === undefined) return null
  if (was.hand !== now.hand) return null
  if (LETTER_OF[to % 12] === undefined || from === to) return null
  const hand = now.hand
  const up = to > from
  // The right hand's numbers rise going up, the left hand's fall.
  const rising = now.finger > was.finger
  const crossing = was.finger !== now.finger && (up === (hand === 'right')) !== rising
  if (!crossing) return null

  // The finger the hand is placed from, on a white key: the one before, or on
  // a black key the finger below it, on the white key on that side.
  const onBlack = LETTER_OF[from % 12] === undefined
  if (onBlack && was.finger <= 3) return null
  const anchorFinger = onBlack ? was.finger - 1 : was.finger
  const anchor = whiteIndex(onBlack ? from + (hand === 'right' ? -1 : 1) : from)
  // White keys to the right of the anchor finger for each finger: the right
  // hand's thumb is on the left, the left hand's on the right.
  const placeOf = (finger: number) =>
    anchor + (hand === 'right' ? finger - anchorFinger : anchorFinger - finger)
  const target = whiteIndex(to)
  // Fingers 1 to 3, and up to the one crossing over where it is the 4th: D♯ in a whole-step walk.
  const drawn = Array.from({ length: Math.max(3, now.finger) }, (_, at) => at + 1)
  const places = drawn.map((finger) => ({ finger, at: placeOf(finger) }))
  const low = Math.min(target, ...places.map((place) => place.at))
  const high = Math.max(target, ...places.map((place) => place.at))

  return {
    hand,
    kind: now.finger === 1 ? 'thumb-under' : 'finger-over',
    direction: up ? 'up' : 'down',
    finger: now.finger,
    keys: Array.from({ length: high - low + 1 }, (_, i) => letterAt(low + i)),
    fingers: places.map(({ finger, at }) => ({ finger, key: at - low })),
    to: target - low,
  }
}

/** Where a key sits along the white keys: a black key half way past the one below it. */
const placeOf = (note: number) =>
  LETTER_OF[note % 12] === undefined ? whiteIndex(note - 1) + 0.5 : whiteIndex(note)

/**
 * The crossing into a step of a walk, the hand drawn where its fingers last
 * played since it last moved: on black keys too, so a scale's thumb-under from
 * F♯ (D major) or E♭ (B♭ major) is drawn with finger 3 on it. A finger not
 * played yet is placed beside the one before it, as `crossingInto` places them.
 */
export function crossingInWalk(steps: readonly ExerciseStep[], at: number): StepCrossing | null {
  const before = steps[at - 1]
  const step = steps[at]
  const now = step?.fingers[0]
  const was = before?.fingers[0]
  if (!before || !step || !now?.finger || !was?.finger || step.notes[0] === undefined) return null
  // The shape (which way, which finger), on white keys or not.
  const up = step.notes[0] > before.notes[0]!
  const rising = now.finger > was.finger
  if (was.hand !== now.hand || was.finger === now.finger) return null
  if ((up === (now.hand === 'right')) === rising) return null
  const hand = now.hand

  // Where fingers 1 to 3 last played, back to where the hand last moved.
  const played = new Map<number, number>()
  for (let back = at - 1; back >= 0; back--) {
    const earlier = steps[back]!
    const finger = earlier.fingers[0]
    if (!finger?.finger || finger.hand !== hand) break
    if (!played.has(finger.finger)) played.set(finger.finger, placeOf(earlier.notes[0]!))
    const previous = steps[back - 1]?.fingers[0]
    const moved =
      previous?.finger &&
      previous.hand === hand &&
      previous.finger !== finger.finger &&
      (earlier.notes[0]! > steps[back - 1]!.notes[0]! === (hand === 'right')) !==
        finger.finger > previous.finger
    if (moved) break
  }
  // A finger not played since: a white key on from the nearest one that was.
  // On a black key, the finger below it is on the white key that side of it.
  const side = hand === 'right' ? 1 : -1
  const [nearest, place] = [...played].sort(([a], [b]) => a - b)[0]!
  const [anchorFinger, anchor] = Number.isInteger(place)
    ? [nearest, place]
    : [nearest - 1, side > 0 ? Math.floor(place) : Math.ceil(place)]
  // Fingers 1 to 3, and up to the one crossing over where it is the 4th: D♯ in a whole-step walk.
  const drawn = Array.from({ length: Math.max(3, now.finger) }, (_, at) => at + 1)
  const places = drawn.map((finger) => ({
    finger,
    at: played.get(finger) ?? anchor + side * (finger - anchorFinger),
  }))
  const target = placeOf(step.notes[0])
  const low = Math.floor(Math.min(target, ...places.map((place) => place.at)))
  const high = Math.ceil(Math.max(target, ...places.map((place) => place.at)))
  return {
    hand,
    kind: now.finger === 1 ? 'thumb-under' : 'finger-over',
    direction: up ? 'up' : 'down',
    finger: now.finger,
    keys: Array.from({ length: high - low + 1 }, (_, i) => letterAt(low + i)),
    fingers: places.map(({ finger, at }) => ({ finger, key: at - low })),
    to: target - low,
  }
}
