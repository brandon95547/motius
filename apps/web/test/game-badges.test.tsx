import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { GameOver } from '@/features/games/interval-rush/GameOver'
import { readyGame } from '@/features/games/interval-rush/engine'
import { useGoalsStore } from '@/state/goals-store'
import { useHistoryStore } from '@/state/history-store'

/**
 * A game's badges are revealed where they are earned, at Game over, and never
 * in a lesson's results (the user, 2026-12-03: First Shatter turned up after
 * a lesson).
 */

const RUSH = 'training-camp/intervals/interval-shatter'
const gameRun = (wave: number) => ({
  id: `rush-${wave}`,
  at: Date.now(),
  kind: 'game' as const,
  key: RUSH,
  title: 'Interval Rush',
  place: 'Training Camp',
  opens: `#/${RUSH}`,
  mode: 'practice' as const,
  steps: 10,
  accuracy: 0.8,
  mistakes: 0,
  missed: 2,
  game: { score: 800, wave, bestRun: 6, flawless: 0 },
})

const over = () => ({ ...readyGame({ low: 48, high: 72 }), status: 'over' as const })
const showGameOver = () =>
  render(
    <GameOver
      game={over()}
      place="Training Camp"
      bestBefore={null}
      onAgain={() => {}}
      onClose={() => {}}
    />,
  )

beforeEach(() => {
  useGoalsStore.setState({ weeklyGoal: null, seenBadges: new Set(), loaded: true })
})
afterEach(cleanup)

describe('game badges', () => {
  it('reveals the game badge a game earned at Game over, once', async () => {
    useHistoryStore.setState({ runs: [gameRun(2)] })
    showGameOver()
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toContain('Badge earned: First Shatter'),
    )
    expect(useGoalsStore.getState().seenBadges.has('game-first-shatter')).toBe(true)
  })

  it('aims for a game badge when the game earned none', async () => {
    useHistoryStore.setState({ runs: [gameRun(1)] })
    showGameOver()
    await waitFor(() =>
      expect(document.querySelector('.badge-news')!.textContent).toContain('Next badge'),
    )
    expect(document.body.textContent).not.toContain('Badge earned')
    expect(document.querySelector('.badge-news')!.textContent).toMatch(
      /First Shatter|Chain Reaction|Flawless|Survivor|High Scorer/,
    )
  })
})
