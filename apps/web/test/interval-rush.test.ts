import { describe, expect, it } from 'vitest'
import {
  CUBES_PER_WAVE,
  ENDING_MS,
  FLASH_MS,
  HINT_MS,
  LIVES,
  MISSES_FOR_HINT,
  MISSES_IN_A_ROW,
  REFILLS,
  SIZES,
  STREAKS,
  WAVE_BREAK_MS,
  depthOf,
  fallMsOf,
  hintedOf,
  hintsOf,
  isFalling,
  missedOf,
  play,
  pointsOf,
  resume,
  startGame,
  tick,
  whiteKeysUp,
  type GameState,
} from '@/features/games/interval-rush/engine'

/** The C below middle C to the C two octaves above: a phone's keys and more. */
const RANGE = { low: 48, high: 84 }
/** Always the first choice: the lowest key and the first size offered. */
const first = () => 0

const falling = (state: GameState) => state.cubes.filter(isFalling)
const begun = () => tick(startGame(RANGE), 0, first)

describe('Interval Rush', () => {
  it('counts sizes in white keys, a unison being the key itself', () => {
    expect(whiteKeysUp(60, 0)).toBe(60)
    expect(whiteKeysUp(60, 2)).toBe(64) // C to E: a 3rd
    expect(whiteKeysUp(64, 1)).toBe(65) // E to F: a 2nd, a half step
    expect(whiteKeysUp(60, 7)).toBe(72) // C to C: an octave
    expect(SIZES).toEqual(['Unison', '2nd', '3rd', '4th', '5th', '6th', '7th', 'Octave'])
  })

  it('drops a cube over a lit white key, asking for the key its size reaches', () => {
    const state = begun()
    const [cube] = falling(state)
    expect(cube).toBeDefined()
    expect(cube!.lit).toBe(48)
    expect(cube!.target).toBe(whiteKeysUp(cube!.lit, cube!.size))
    expect(depthOf(cube!, 0)).toBe(0)
    expect(depthOf(cube!, cube!.fallMs / 2)).toBe(0.5)
  })

  it('shatters a cube with its key, scoring more for a run in a row', () => {
    const state = begun()
    const cube = falling(state)[0]!
    const after = play(state, cube.target)
    expect(falling(after)).toHaveLength(0)
    expect(after.shattered).toBe(1)
    expect(after.run).toBe(1)
    expect(after.score).toBe(pointsOf(1, 1))
    expect(pointsOf(1, 5)).toBeGreaterThan(pointsOf(1, 1))
  })

  it('takes a unison with the lit key itself', () => {
    // With the first choice always taken, the first cube is the first size: a unison.
    let state = begun()
    expect(falling(state)[0]!.size).toBe(0)
    expect(falling(state)[0]!.target).toBe(falling(state)[0]!.lit)
    state = play(state, falling(state)[0]!.lit)
    expect(state.shattered).toBe(1)
  })

  it('breaks the run and costs points for a key no cube asks for, and no life', () => {
    let state = begun()
    state = play(state, falling(state)[0]!.target)
    state = tick(state, 600, first)
    const cube = falling(state)[0]!
    const wrong = play(state, cube.target + 2)
    expect(wrong.run).toBe(0)
    expect(wrong.wrong).toBe(1)
    expect(wrong.lives).toBe(LIVES)
    expect(wrong.score).toBe(Math.max(0, state.score - 50))
    expect(falling(wrong)).toHaveLength(1)
  })

  it('stops for a hint when one challenge lands twice, then drops it again at once', () => {
    let state = begun()
    const cube = falling(state)[0]!
    let now = cube.fallMs
    state = tick(state, now, first)
    expect(state.status).toBe('playing')
    now += 600
    state = tick(state, now, first)
    now += falling(state)[0]!.fallMs
    state = tick(state, now, first)
    expect(MISSES_FOR_HINT).toBe(2)
    expect(state.status).toBe('hint')
    const hinted = hintedOf(state)!
    expect([hinted.size, hinted.lit, hinted.target]).toEqual([cube.size, cube.lit, cube.target])
    expect(hintsOf(state)).toEqual([cube.target])
    // Stopped while it is read: time does not pass, and keys do nothing.
    expect(tick(state, now + 60_000, first)).toBe(state)
    expect(play(state, cube.target)).toBe(state)
    state = tick(resume(state), now, first)
    expect(state.status).toBe('playing')
    const again = falling(state)[0]!
    expect([again.size, again.lit, again.born]).toEqual([cube.size, cube.lit, now])
  })

  it('does not stop for a hint at two different challenges landing', () => {
    let state = begun()
    let now = falling(state)[0]!.fallMs
    state = tick(state, now, first)
    // The lit key moves out of the keys shown, so the next is a new challenge.
    state = { ...state, range: { low: 60, high: 84 } }
    now += 600
    state = tick(state, now, first)
    now += falling(state)[0]!.fallMs
    state = tick(state, now, first)
    expect(state.status).toBe('playing')
  })

  it('takes a life when a cube lands, and flashes the key it asked for', () => {
    const state = begun()
    const cube = falling(state)[0]!
    const landed = tick(state, cube.fallMs, first)
    expect(landed.lives).toBe(LIVES - 1)
    expect(landed.landed).toBe(1)
    expect(landed.flash).toEqual({ note: cube.target, until: cube.fallMs + FLASH_MS })
    // The cracked cube goes once it has finished cracking.
    expect(tick(landed, cube.fallMs + ENDING_MS, first).cubes.some((c) => c.id === cube.id)).toBe(
      false,
    )
  })

  it('flashes the key a cube asks for in its last two seconds, then blinks it red once it lands', () => {
    const state = begun()
    const cube = falling(state)[0]!
    expect(hintsOf(tick(state, cube.fallMs - HINT_MS - 1, first))).toEqual([])
    expect(hintsOf(tick(state, cube.fallMs - HINT_MS, first))).toEqual([cube.target])
    expect(missedOf(tick(state, cube.fallMs - 1, first))).toBeNull()
    const landed = tick(state, cube.fallMs, first)
    expect(hintsOf(landed)).toEqual([])
    expect(missedOf(landed)).toBe(cube.target)
    expect(missedOf(tick(landed, cube.fallMs + FLASH_MS, first))).toBeNull()
  })

  it('drops a cube that landed again, on the same key, until it is shattered', () => {
    let state = begun()
    const missed = falling(state)[0]!
    let now = missed.fallMs
    state = tick(state, now, first)
    now += 600
    state = tick(state, now, first)
    const again = falling(state)[0]!
    expect(again.id).not.toBe(missed.id)
    expect([again.size, again.lit, again.target]).toEqual([missed.size, missed.lit, missed.target])
    // Shattered, the next is a new one.
    state = play(state, again.target)
    now += 600
    state = tick(state, now, first)
    expect(falling(state)[0]!.size).not.toBe(missed.size)
  })

  /** Lets the falling cube land, and the next drop; past a hint, at once. */
  const land = (state: GameState) => {
    const cube = falling(state)[0]!
    const landed = tick(state, cube.born + cube.fallMs, first)
    return untilNext(landed.status === 'hint' ? resume(landed) : landed)
  }
  /** Time passing until the next cube falls, past a wave's break, or the game ends. */
  const untilNext = (state: GameState) => {
    let next = tick(state, state.now + 600, first)
    while (next.status !== 'over' && falling(next).length === 0)
      next = tick(next, next.now + 600, first)
    return next
  }

  it('ends at three landed in a row', () => {
    expect(MISSES_IN_A_ROW).toBe(3)
    let state = begun()
    for (let miss = 0; miss < MISSES_IN_A_ROW; miss++) state = land(state)
    expect(state.status).toBe('over')
    expect(state.lives).toBe(LIVES - MISSES_IN_A_ROW)
  })

  it('ends at ten landed in all, a shattered cube between starting the row again', () => {
    expect(LIVES).toBe(10)
    let state = begun()
    for (let miss = 0; miss < LIVES; miss++) {
      state = land(state)
      expect(state.missesInRow).toBe(miss % 2 === 0 ? 1 : 2)
      if (miss % 2 === 1 && miss < LIVES - 1) {
        state = play(state, falling(state)[0]!.target)
        expect(state.missesInRow).toBe(0)
        state = untilNext(state)
      }
    }
    expect(state.status).toBe('over')
    expect(state.lives).toBe(0)
  })

  it('names the next wave once every cube of one is done, counting a clean one', () => {
    let state = begun()
    let now = 0
    for (let cube = 0; cube < CUBES_PER_WAVE; cube++) {
      state = play(state, falling(state)[0]!.target)
      now += 600
      state = tick(state, now, first)
    }
    expect(state.status).toBe('between')
    expect(state.wave).toBe(2)
    expect(state.flawless).toBe(1)
    state = tick(state, now + WAVE_BREAK_MS, first)
    expect(state.status).toBe('playing')
    expect(falling(state)).toHaveLength(1)
    expect(falling(state)[0]!.fallMs).toBe(fallMsOf(2))
  })

  it('falls faster each wave, and never drops a second cube while one is falling', () => {
    expect(fallMsOf(2)).toBeLessThan(fallMsOf(1))
    expect(fallMsOf(30)).toBe(2400)
    for (const wave of [1, 4, 12]) {
      let state: GameState = { ...startGame(RANGE), wave }
      // Through a whole fall, a frame every 50 ms: never more than the one.
      for (let now = 0; now < fallMsOf(wave); now += 50) {
        state = tick(state, now, first)
        expect(falling(state).length).toBeLessThanOrEqual(1)
      }
      expect(falling(state)).toHaveLength(1)
    }
  })

  it('lights keys anywhere on the keys shown when they are far from middle C', () => {
    const low = { low: 24, high: 47 }
    const state = tick(startGame(low), 0, first)
    const [cube] = falling(state)
    expect(cube!.lit).toBe(24)
    expect(whiteKeysUp(cube!.lit, 7)).toBeLessThanOrEqual(low.high)
  })

  it('fills health back up, all of it, at 10, 15 and 25 in a row', () => {
    expect(STREAKS).toEqual([3, 6, 10, 15, 25])
    expect(REFILLS).toEqual([10, 15, 25])
    let state: GameState = { ...begun(), lives: 4 }
    let now = 0
    for (let cube = 1; cube <= 10; cube++) {
      state = play(state, falling(state)[0]!.target)
      expect(state.lives).toBe(cube < 10 ? 4 : LIVES)
      expect(state.refills).toBe(cube < 10 ? 0 : 1)
      now += 600
      state = untilNext(tick(state, now, first))
      now = state.now
    }
  })

  it('never drops the same size twice running', () => {
    let state = begun()
    let now = 0
    const sizes: number[] = [falling(state)[0]!.size]
    for (let cube = 1; cube < 6; cube++) {
      state = play(state, falling(state)[0]!.target)
      now += 600
      state = tick(state, now, first)
      sizes.push(falling(state)[0]!.size)
    }
    sizes.slice(1).forEach((size, index) => expect(size).not.toBe(sizes[index]))
  })
})
