import { isBlackKey, keyReleases, type Hand, type Song, type SongNote } from '@motius/shared'

/**
 * Where a hand is, from the fingering of a song.
 *
 * Two questions, kept apart. Which key each finger is on, moment by moment, is
 * a reading of the song: its notes, the finger each is given, and when the
 * hand lets each key go (`keyReleases`). Where that puts the fingertips and
 * the knuckles over a keyboard is geometry, and knows nothing of time.
 *
 * Nothing here draws, and nothing here is in pixels. Across the keys a
 * position is a percentage of the keybed's width, as the keys' own are, and
 * up and down it is a share of the keybed's height: nought at the back of the
 * keys, one at the front edge nearest the player.
 */

/** Which key each finger is on, from a moment until the next one listed. */
export interface HandKeyframe {
  readonly atMs: number
  /** The thumb first: the key each of the five fingers is on, or null. */
  readonly keys: readonly (number | null)[]
}

const NO_KEYS: readonly (number | null)[] = [null, null, null, null, null]

/** A note as a hand plays it: which key, which hand and finger, when it goes down and comes up. */
export interface HandNote {
  readonly note: number
  readonly hand?: Hand | undefined
  readonly finger?: number | undefined
  readonly startMs: number
  readonly upMs: number
}

/**
 * A hand's fingers through a song: a keyframe wherever one of them goes down
 * on a key or comes up off one.
 *
 * Only the notes that have a finger. A note nobody fingered says where a key
 * is and not which finger is on it, and a hand drawn guessing would be showing
 * a fingering the song does not have.
 */
export function handTimeline(
  song: Song,
  hand: Hand,
  releases: ReadonlyMap<SongNote, number> = keyReleases(song),
): HandKeyframe[] {
  return handFrames(
    song.notes
      .filter((note) => note.role === 'keyboard')
      .map((note) => ({
        note: note.note,
        hand: note.hand,
        finger: note.finger,
        startMs: note.startMs,
        upMs: releases.get(note) ?? note.startMs + note.durationMs,
      })),
    hand,
  )
}

/**
 * The same through any music with fingers: an exercise's steps, a song's
 * notes. Its times are whatever unit the notes are in.
 */
export function handFrames(notes: readonly HandNote[], hand: Hand): HandKeyframe[] {
  const moves: { atMs: number; finger: number; key: number; down: boolean }[] = []
  for (const note of notes) {
    if (note.hand !== hand) continue
    const finger = note.finger
    if (finger === undefined || finger < 1 || finger > 5) continue
    moves.push({ atMs: note.startMs, finger, key: note.note, down: true })
    moves.push({ atMs: note.upMs, finger, key: note.note, down: false })
  }
  // At one moment the fingers that lift go first, so one that leaves a key
  // for another ends on the new key.
  moves.sort((a, b) => a.atMs - b.atMs || Number(a.down) - Number(b.down))

  const timeline: HandKeyframe[] = []
  const keys = [...NO_KEYS]
  for (let at = 0; at < moves.length;) {
    const { atMs } = moves[at]!
    let changed = false
    for (; at < moves.length && moves[at]!.atMs === atMs; at++) {
      const move = moves[at]!
      const index = move.finger - 1
      if (move.down) {
        changed ||= keys[index] !== move.key
        keys[index] = move.key
      } else if (keys[index] === move.key) {
        // Its own key only: the finger may already be on the next one.
        keys[index] = null
        changed = true
      }
    }
    if (changed) timeline.push({ atMs, keys: [...keys] })
  }
  return timeline
}

/** The last keyframe that has begun by `ms`, or -1 before the first. */
export function frameAt(timeline: readonly HandKeyframe[], ms: number): number {
  let low = 0
  let high = timeline.length
  while (low < high) {
    const middle = (low + high) >> 1
    if (timeline[middle]!.atMs <= ms) low = middle + 1
    else high = middle
  }
  return low - 1
}

const holdsKey = (frame: HandKeyframe | undefined) =>
  frame !== undefined && frame.keys.some((key) => key !== null)

/**
 * The keyframe a hand takes its shape from at `index`.
 *
 * Its own, where a finger is on a key. Between notes a hand does not vanish:
 * it stays where it last played, and before its first note it waits over the
 * keys that note will be on.
 */
export function shapeAt(timeline: readonly HandKeyframe[], index: number): HandKeyframe | null {
  for (let at = Math.min(index, timeline.length - 1); at >= 0; at--)
    if (holdsKey(timeline[at])) return timeline[at]!
  for (let at = Math.max(0, index + 1); at < timeline.length; at++)
    if (holdsKey(timeline[at])) return timeline[at]!
  return null
}

/** A finger over the keys: where its tip is, and where it joins the hand. */
export interface FingerPose {
  readonly tipX: number
  readonly tipY: number
  readonly baseX: number
  readonly baseY: number
  /** The key its tip is on, or null where it is over the keys and on none. */
  readonly key: number | null
}

export interface HandPose {
  /** The thumb first. */
  readonly fingers: readonly FingerPose[]
  /** The middle of the hand across the keys, and where its knuckles are. */
  readonly palmX: number
  readonly palmY: number
  /** How far the hand is stretched across: 1 at rest, `MAX_SPREAD` at most. */
  readonly spread: number
}

/**
 * How a hand sits over the keys. Shares of the keybed's height, but for the
 * spread, which is in white keys.
 *
 * A fingertip is on a key where the key's finger number is printed
 * (`.key-badge`), so the number reads on the finger. The thumb is the short
 * one: its tip is nearer
 * the player. A finger with no key waits a little nearer still. The knuckles
 * are at the front of the keys, where the top of the hand still shows above
 * the edge, and come in a little when a finger has to reach a black key. Only
 * a little: the keybed is no deeper than a hand is long, and a hand that went
 * in as far as a real one does would leave the fingers on its white keys with
 * no length at all. The finger on the black key reaches instead.
 */
const TIP_WHITE = 0.7
const TIP_BLACK = 0.5
const THUMB_SHORT = 0.1
const WAITING = 0.06
const KNUCKLES = 0.95
const REACH_IN = 0.05
/** One finger to the next along the knuckles, and the thumb's root out to the side and back. */
const KNUCKLE_SPREAD = 0.86
const THUMB_OUT = 0.75
const THUMB_BACK = 0.1
/**
 * A stretch (the user, 2026-12-06): fingers on keys further apart than a
 * white key each. The hand widens with it, as a real one does, up to a quarter
 * wider; past that the fingers at the ends reach the rest. Past `STRETCHED`,
 * an octave say, the fingers between that have no key rest under their own
 * knuckles, lifted, rather than spread out over the gap.
 */
const MAX_SPREAD = 1.25
const STRETCHED = 1.3
/** A resting finger's tip, lifted: nearer the knuckles than one on a key. */
const RESTING = 0.78

/**
 * The hand's shape for the keys its fingers are on.
 *
 * `keyX` is where a key's centre is across the keybed, and `whiteKey` how wide
 * a white key is, both as percentages of the keybed's width.
 *
 * A finger with no key goes where the hand would have it: between its
 * neighbours that have one, and a white key apart beyond them, which is the
 * five-finger position every pianist's hand falls into. Between fingers on
 * keys stretched further apart than that (an octave), it rests under its own
 * knuckle instead (`STRETCHED`).
 */
export function handPose(
  keys: readonly (number | null)[],
  hand: Hand,
  keyX: (note: number) => number,
  whiteKey: number,
): HandPose {
  // Left to right across the keys: the right hand's thumb is its first
  // finger, the left hand's its last.
  const across = (finger: number) => (hand === 'right' ? finger - 1 : 5 - finger)
  const xs: (number | null)[] = [null, null, null, null, null]
  for (let finger = 1; finger <= 5; finger++) {
    const key = keys[finger - 1] ?? null
    if (key !== null) xs[across(finger)] = keyX(key)
  }
  const placed = xs.flatMap((x, at) => (x === null ? [] : [at]))
  const first = placed[0] ?? 2
  const last = placed.at(-1) ?? 2
  const origin = placed.length > 0 ? 0 : 50
  const tipX = xs.map((x, at) => {
    if (x !== null) return x
    if (placed.length === 0) return origin + (at - 2) * whiteKey
    if (at < first) return xs[first]! - (first - at) * whiteKey
    if (at > last) return xs[last]! + (at - last) * whiteKey
    const before = placed.findLast((each) => each < at)!
    const after = placed.find((each) => each > at)!
    return xs[before]! + ((xs[after]! - xs[before]!) * (at - before)) / (after - before)
  })

  // How far apart the fingers on keys are, against a white key each.
  const stretch = last > first ? (xs[last]! - xs[first]!) / ((last - first) * whiteKey) : 1
  const spread = Math.min(MAX_SPREAD, Math.max(1, stretch))
  const stretched = stretch > STRETCHED

  const onBlack = keys.some((key) => key !== null && isBlackKey(key))
  const palmY = KNUCKLES - (onBlack ? REACH_IN : 0)
  // Which way the fingers count across the keys: the right hand's from the
  // thumb rightward, the left hand's leftward.
  const counting = hand === 'right' ? 1 : -1
  // The four fingers, not the thumb: the hand is behind them, and the thumb
  // reaches out from its side. Stretched, it sits over the middle of the
  // stretch, a little toward the little finger, as a pianist's does for an
  // octave: the thumb is the one that reaches.
  const four = [2, 3, 4, 5].map((finger) => tipX[across(finger)]!)
  const palmX = stretched
    ? (xs[first]! + xs[last]!) / 2 + (counting * whiteKey) / 2
    : four.reduce((sum, x) => sum + x, 0) / four.length
  const knuckle = (finger: number) =>
    finger === 1
      ? palmX - counting * (1.5 * KNUCKLE_SPREAD * spread + THUMB_OUT) * whiteKey
      : palmX + counting * (finger - 3.5) * KNUCKLE_SPREAD * spread * whiteKey

  const fingers = [1, 2, 3, 4, 5].map((finger): FingerPose => {
    const key = keys[finger - 1] ?? null
    const thumb = finger === 1
    const at = across(finger)
    const baseX = knuckle(finger)
    // A finger with no key in the middle of a stretch rests, lifted.
    const resting = stretched && key === null && at > first && at < last
    const reach = key === null ? TIP_WHITE + WAITING : isBlackKey(key) ? TIP_BLACK : TIP_WHITE
    return {
      key,
      tipX: resting ? baseX : tipX[at]!,
      tipY: resting ? RESTING : reach + (thumb ? THUMB_SHORT : 0),
      baseX,
      baseY: palmY + (thumb ? THUMB_BACK : 0),
    }
  })
  return { fingers, palmX, palmY, spread }
}
