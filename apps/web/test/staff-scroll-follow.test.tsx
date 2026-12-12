import * as React from 'react'
import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { glideTop, useScrollFollow, xAtStep, type Aim } from '@/features/staff/scroll-follow'

/**
 * The staves glide to the player's place instead of jumping a window at a
 * time (the user, 2026-12-10). These pin the arithmetic and the motion, with
 * the frames run by hand.
 */

let frames: FrameRequestCallback[] = []
let clock = 0
const runFrames = (count: number, every = 16) => {
  for (let index = 0; index < count; index++) {
    clock += every
    const due = frames
    frames = []
    for (const frame of due) frame(clock)
  }
}

beforeEach(() => {
  frames = []
  clock = 0
  vi.spyOn(performance, 'now').mockImplementation(() => clock)
  vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => frames.push(frame))
  vi.stubGlobal('cancelAnimationFrame', () => {})
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('xAtStep', () => {
  const steps = [0, 1, 3]
  const xs = [100, 140, 260]

  it('places a step where it is drawn', () => {
    expect(xAtStep(steps, xs, 1)).toBe(140)
  })

  it('places a song between two steps in proportion', () => {
    expect(xAtStep(steps, xs, 0.5)).toBe(120)
    // Step 2 is not drawn (nothing struck): halfway from 1 to 3.
    expect(xAtStep(steps, xs, 2)).toBe(200)
  })

  it('holds at the ends, and has nothing to say with nothing drawn', () => {
    expect(xAtStep(steps, xs, -1)).toBe(100)
    expect(xAtStep(steps, xs, 9)).toBe(260)
    expect(xAtStep([], [], 0)).toBeNull()
  })
})

function Follower({ aim, box }: { aim: () => Aim | null; box: HTMLElement }) {
  const boxRef = React.useRef(box)
  const aimRef = React.useRef(aim)
  aimRef.current = aim
  useScrollFollow(boxRef, aimRef)
  return null
}

describe('useScrollFollow', () => {
  it('glides to a new place over a few frames, never in one jump', () => {
    const box = document.createElement('div')
    render(<Follower box={box} aim={() => ({ left: 300, steady: false })} />)
    runFrames(1)
    expect(box.scrollLeft).toBeGreaterThan(0)
    expect(box.scrollLeft).toBeLessThan(300)
    runFrames(40)
    expect(box.scrollLeft).toBe(300)
  })

  it('keeps pace with a playing song frame by frame', () => {
    const box = document.createElement('div')
    render(<Follower box={box} aim={() => ({ left: clock / 10, steady: true })} />)
    runFrames(10)
    expect(box.scrollLeft).toBe(16)
  })

  it('leaves a player to scroll the score themselves until the place moves', () => {
    const box = document.createElement('div')
    let left = 200
    render(<Follower box={box} aim={() => ({ left, steady: false })} />)
    runFrames(40)
    box.scrollLeft = 50
    runFrames(10)
    expect(box.scrollLeft).toBe(50)
    left = 260
    runFrames(40)
    expect(box.scrollLeft).toBe(260)
  })
})

describe('glideTop', () => {
  it('turns a line with a glide that arrives', () => {
    const box = document.createElement('div')
    glideTop(box, 400)
    runFrames(5)
    expect(box.scrollTop).toBeGreaterThan(0)
    expect(box.scrollTop).toBeLessThan(400)
    runFrames(30)
    expect(box.scrollTop).toBe(400)
  })
})
