import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { GameHud, healthOf } from '@/features/games/GameHud'

afterEach(cleanup)

const hud = (left: number, burning = false, refilled = 0) => (
  <GameHud
    health={{ left, of: 10, unit: 'misses', burning, refilled }}
    wave={{ number: 2, done: 3, of: 8 }}
    score={{ points: 1240, note: '4 in a row' }}
  />
)

describe('GameHud', () => {
  it('colors health green while most is left, amber past half gone, red near the end', () => {
    expect([10, 6].map((left) => healthOf(left, 10))).toEqual(['good', 'good'])
    expect([5, 3].map((left) => healthOf(left, 10))).toEqual(['low', 'low'])
    expect([2, 1].map((left) => healthOf(left, 10))).toEqual(['critical', 'critical'])
    render(hud(4))
    const meter = screen.getByRole('meter', { name: 'Health' })
    expect(meter.getAttribute('aria-valuenow')).toBe('4')
    expect(meter.closest('[data-health]')?.getAttribute('data-health')).toBe('low')
  })

  it('burns on a hot run, and flares as health is filled back up', () => {
    const { container, rerender } = render(hud(10))
    const panel = () => container.querySelector('[data-health]')!
    expect(panel().hasAttribute('data-burning')).toBe(false)
    expect(container.querySelector('.game-hud__refill')).toBeNull()
    rerender(hud(10, true, 1))
    expect(panel().hasAttribute('data-burning')).toBe(true)
    // Its flicker kept with motion reduced: it moves nothing.
    expect(panel().hasAttribute('data-not-motion')).toBe(true)
    expect(container.querySelector('.game-hud__refill')).not.toBeNull()
  })

  it('shows the wave with a dot a turn, lit as each comes, and the score with its notes', () => {
    const { container } = render(hud(10))
    expect(screen.getByText('Wave 2')).toBeDefined()
    expect(screen.getByRole('img', { name: '3 of 8 this wave' })).toBeDefined()
    expect(container.querySelectorAll('.game-hud__dot')).toHaveLength(8)
    expect(container.querySelectorAll('.game-hud__dot[data-on]')).toHaveLength(3)
    expect(screen.getByText('1,240')).toBeDefined()
    expect(screen.getByText('4 in a row')).toBeDefined()
  })
})
