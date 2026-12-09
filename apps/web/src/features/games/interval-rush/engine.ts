import { isBlackKey } from '@motius/shared'

/*
 * Interval Rush, the first Training Camp game, as the user shaped it
 * (2026-12-02): a key is lit, and a glass cube falls above it naming an
 * interval, a unison to an octave, every size mixed from the start. The player
 * plays the key that makes that interval from the lit key, counting up as the
 * lessons do, before the cube lands; a unison is the lit key itself.
 *
 * Pure: the game's state, and what time passing and a key played do to it.
 * The clock is the game's own (milliseconds of play), so a hidden tab, whose
 * frames stop, stops the game with them.
 */

/** What a cube can say, by how many white keys it reaches up: a unison is none. */
export const SIZES = ['Unison', '2nd', '3rd', '4th', '5th', '6th', '7th', 'Octave'] as const

export const CUBES_PER_WAVE = 8
/**
 * The game ends at so many cubes landed, or so many landed in a row with none
 * shattered between them (the user, 2026-12-02).
 */
export const LIVES = 10
export const MISSES_IN_A_ROW = 3
/** Times one challenge lands before the game stops to explain it (the user, 2026-12-02). */
export const MISSES_FOR_HINT = 2
/** The pause between waves, while the next one is named. */
export const WAVE_BREAK_MS = 1600
/** How long a cube that is done stays on screen, shattering or cracking. */
export const ENDING_MS = 700
/** How long the key a landed cube asked for blinks red, so a miss still teaches. */
export const FLASH_MS = 1500
/** How long before a cube lands its key flashes, as a last chance (the user, 2026-12-02). */
export const HINT_MS = 2000
/** Runs in a row that are rewarded, with a sound and the words large (the user, 2026-12-03). */
export const STREAKS: readonly number[] = [3, 6, 10, 15, 25]
/** Runs in a row that fill health back up, all of it (the user, 2026-12-03). */
export const REFILLS: readonly number[] = [10, 15, 25]
/** From this run in a row on, health burns (the user, 2026-12-03). */
export const BURNING_RUN = 10
/** What a wrong key costs, besides the run of cubes in a row. */
export const WRONG_KEY_POINTS = 50

/**
 * How long a cube takes to fall in a wave: a little quicker each wave, never
 * under 2.4 s. Speed is all a wave adds: one cube falls at a time, always
 * (the user, 2026-12-02, as Tetris does).
 */
export const fallMsOf = (wave: number) => Math.max(2400, 6500 - 500 * (wave - 1))

/** The pause between one cube done and the next dropping. */
const NEXT_DROP_MS = 500

/** The points a cube is worth: more in later waves, and more for a run in a row. */
export const pointsOf = (wave: number, run: number) =>
  100 + 10 * (wave - 1) + 20 * Math.min(run - 1, 10)

/** What a cube asks: an interval from a lit key, and the key that makes it. */
export interface Challenge {
  /** Its index in `SIZES`. */
  readonly size: number
  /** The key lit under it. */
  readonly lit: number
  /** The key that shatters it. */
  readonly target: number
}

export interface Cube extends Challenge {
  readonly id: number
  readonly born: number
  readonly fallMs: number
  /** Once it is done: shattered by the right key, or landed on the keys. */
  readonly ended?: { readonly at: number; readonly how: 'shattered' | 'landed' }
}

/** The keys cubes may light: the white keys of a window, an octave short of its top. */
export interface KeyRange {
  readonly low: number
  readonly high: number
}

export interface GameState {
  /** `hint`: stopped, the missed challenge explained, until `resume`. */
  readonly status: 'ready' | 'playing' | 'between' | 'hint' | 'over'
  readonly now: number
  readonly wave: number
  /** How many cubes this wave has dropped. */
  readonly dropped: number
  /** Falling, and those just done, until they have finished going. */
  readonly cubes: readonly Cube[]
  readonly lives: number
  readonly score: number
  /** Cubes shattered in a row, and the longest run this game. */
  readonly run: number
  readonly bestRun: number
  readonly shattered: number
  readonly landed: number
  readonly wrong: number
  /** Cubes landed in a row, with none shattered between them. */
  readonly missesInRow: number
  /** Times a run in a row has filled health back up. */
  readonly refills: number
  /** Whether this wave has cost a life; and the waves cleared without one. */
  readonly lostThisWave: boolean
  readonly flawless: number
  readonly nextDropAt: number
  /** When the next wave begins, while one is being named. */
  readonly waveAt: number
  /** The key a landed cube asked for, lit until `until`. */
  readonly flash: { readonly note: number; readonly until: number } | null
  readonly lastSize: number | null
  /**
   * A challenge that landed, dropped again until it is shattered, and how many
   * times it has landed (the user, 2026-12-02).
   */
  readonly retry: (Challenge & { readonly misses: number }) | null
  readonly nextId: number
  readonly range: KeyRange
}

/** A game not yet begun, on the keys of a window. */
export const readyGame = (range: KeyRange): GameState => ({
  status: 'ready',
  now: 0,
  wave: 1,
  dropped: 0,
  cubes: [],
  lives: LIVES,
  score: 0,
  run: 0,
  bestRun: 0,
  shattered: 0,
  landed: 0,
  wrong: 0,
  missesInRow: 0,
  refills: 0,
  lostThisWave: false,
  flawless: 0,
  nextDropAt: 0,
  waveAt: 0,
  flash: null,
  lastSize: null,
  retry: null,
  nextId: 1,
  range,
})

/** A game begun, on the first wave, its first cube on its way. */
export const startGame = (range: KeyRange): GameState => ({
  ...readyGame(range),
  status: 'playing',
})

/** The white key so many white keys up: `whiteKeysUp(C4, 2)` is E4. */
export function whiteKeysUp(note: number, steps: number): number {
  let key = note
  for (let left = steps; left > 0;) {
    key += 1
    if (!isBlackKey(key)) left -= 1
  }
  return key
}

export const isFalling = (cube: Cube) => !cube.ended

/** The keys to flash gold: each falling cube's answer in its last two seconds, and a hint's. */
export const hintsOf = (state: GameState): number[] => {
  const hinted = hintedOf(state)
  if (hinted) return [hinted.target]
  return state.cubes
    .filter((cube) => isFalling(cube) && state.now >= cube.born + cube.fallMs - HINT_MS)
    .map((cube) => cube.target)
}

/** The challenge a hint explains: the one that keeps landing. */
export const hintedOf = (state: GameState): Challenge | null =>
  state.status === 'hint' ? state.retry : null

/** The key to blink red: the one a cube that just landed asked for (the user, 2026-12-02). */
export const missedOf = (state: GameState): number | null =>
  // While a hint is read, the key it names is gold.
  state.status === 'hint' ? null : (state.flash?.note ?? null)

/** How far down a cube is, 0 at the top to 1 at the keys: where it stopped, once done. */
export const depthOf = (cube: Cube, now: number) =>
  Math.min(1, Math.max(0, ((cube.ended?.at ?? now) - cube.born) / cube.fallMs))

/** Where a player's hands are: the C an octave below middle C to the C two above. */
const HANDS = { low: 48, high: 84 }

/**
 * The white keys a cube may be lit on: on the keys shown, an octave short of
 * their top so any size fits, and kept where a player's hands are wherever an
 * octave of that is shown; anywhere on the keys shown where it is not.
 */
function litChoices(state: GameState): number[] {
  const top = state.range.high - 12
  const near = { low: Math.max(state.range.low, HANDS.low), high: Math.min(top, HANDS.high - 12) }
  const { low, high } = near.high - near.low >= 12 ? near : { low: state.range.low, high: top }
  const keys: number[] = []
  for (let note = low; note <= high; note++) if (!isBlackKey(note)) keys.push(note)
  return keys
}

/** A new size to drop: any but the last one dropped, so no size comes twice running. */
function sizeFor(state: GameState, rng: () => number): number {
  const sizes = SIZES.map((_, index) => index).filter((index) => index !== state.lastSize)
  return sizes[Math.floor(rng() * sizes.length)]!
}

function drop(state: GameState, rng: () => number): GameState {
  const choices = litChoices(state)
  if (choices.length === 0) return state
  // A missed cube again, on its own key while that is still shown.
  const again = state.retry && choices.includes(state.retry.lit) ? state.retry : null
  const size = again ? again.size : sizeFor(state, rng)
  const lit = again ? again.lit : choices[Math.floor(rng() * choices.length)]!
  const target = whiteKeysUp(lit, size)
  const fallMs = fallMsOf(state.wave)
  const cube: Cube = { id: state.nextId, size, lit, target, born: state.now, fallMs }
  return {
    ...state,
    cubes: [...state.cubes, cube],
    dropped: state.dropped + 1,
    nextId: state.nextId + 1,
    lastSize: size,
    // The next waits for this one.
    nextDropAt: Infinity,
  }
}

/** A cube done with, and when the next may drop. */
function ended(state: GameState, id: number, how: 'shattered' | 'landed'): GameState {
  return {
    ...state,
    cubes: state.cubes.map((cube) =>
      cube.id === id ? { ...cube, ended: { at: state.now, how } } : cube,
    ),
    nextDropAt: state.now + NEXT_DROP_MS,
  }
}

/** Time passing: cubes land, new ones drop, waves end and begin. */
export function tick(state: GameState, now: number, rng: () => number = Math.random): GameState {
  if (state.status === 'ready' || state.status === 'hint' || state.status === 'over') return state
  let next: GameState = { ...state, now }

  // Those done go once they have finished shattering or cracking.
  next = {
    ...next,
    cubes: next.cubes.filter((cube) => !cube.ended || now - cube.ended.at < ENDING_MS),
    flash: next.flash && next.flash.until > now ? next.flash : null,
  }

  if (next.status === 'between') {
    if (now < next.waveAt) return next
    next = { ...next, status: 'playing', dropped: 0, lostThisWave: false, nextDropAt: now }
  }

  for (const cube of next.cubes) {
    if (!isFalling(cube) || now < cube.born + cube.fallMs) continue
    next = ended(next, cube.id, 'landed')
    next = {
      ...next,
      lives: next.lives - 1,
      run: 0,
      landed: next.landed + 1,
      lostThisWave: true,
      missesInRow: next.missesInRow + 1,
      flash: { note: cube.target, until: now + FLASH_MS },
      retry: {
        size: cube.size,
        lit: cube.lit,
        target: cube.target,
        misses: isRetryOf(next.retry, cube) ? next.retry!.misses + 1 : 1,
      },
    }
    if (next.lives <= 0 || next.missesInRow >= MISSES_IN_A_ROW) return { ...next, status: 'over' }
    if (next.retry!.misses >= MISSES_FOR_HINT) return { ...next, status: 'hint' }
  }

  const falling = next.cubes.filter(isFalling).length
  if (next.dropped >= CUBES_PER_WAVE) {
    if (falling > 0) return next
    return {
      ...next,
      status: 'between',
      wave: next.wave + 1,
      flawless: next.flawless + (next.lostThisWave ? 0 : 1),
      waveAt: now + WAVE_BREAK_MS,
    }
  }
  if (falling === 0 && now >= next.nextDropAt) next = drop(next, rng)
  return next
}

/**
 * A key played: it shatters the lowest cube that asks for it, and a run of
 * 10, 15 or 25 in a row fills health back up. A key no cube asks for breaks
 * the run and costs a little.
 */
export function play(state: GameState, note: number): GameState {
  if (state.status !== 'playing') return state
  const cube = state.cubes
    .filter((each) => isFalling(each) && each.target === note)
    .sort((a, b) => a.born - b.born)[0]
  if (!cube) {
    return {
      ...state,
      run: 0,
      wrong: state.wrong + 1,
      score: Math.max(0, state.score - WRONG_KEY_POINTS),
    }
  }
  const run = state.run + 1
  const refill = REFILLS.includes(run)
  return {
    ...ended(state, cube.id, 'shattered'),
    lives: refill ? LIVES : state.lives,
    refills: state.refills + (refill ? 1 : 0),
    missesInRow: 0,
    retry: null,
    run,
    bestRun: Math.max(state.bestRun, run),
    shattered: state.shattered + 1,
    score: state.score + pointsOf(state.wave, run),
  }
}

/** Whether a cube is the challenge being repeated. */
const isRetryOf = (retry: GameState['retry'], cube: Cube) =>
  retry !== null && retry.size === cube.size && retry.lit === cube.lit

/** The hint closed: the challenge it explained drops again, at once. */
export function resume(state: GameState): GameState {
  if (state.status !== 'hint') return state
  return { ...state, status: 'playing', flash: null, nextDropAt: state.now }
}
