import { Flame, RotateCcw, ShieldCheck, Target, Trophy, Waves } from 'lucide-react'
import { nextBadge, type BadgeStatus } from '@/lib/achievements/badges'
import { useAchievements, useBadgeReveal } from '@/state/achievements'
import { BadgeNews } from '@/ui/BadgeNews'
import { Button } from '@/ui/Button'
import { Dialog } from '@/ui/Dialog'
import { Fact, FactList } from '@/ui/FactList'
import type { GameState } from './engine'

/** A game's badges: revealed, and aimed for, here and never in a lesson's results. */
const isGame = (status: BadgeStatus) => status.badge.game === true

/**
 * The end of a game, in the dialog a lesson's results are in (the user,
 * 2026-12-02): the score large in the middle, what the game was made of, the
 * game badge it earned or the next to aim for, and Play again. Closed with its
 * own Close, the stage goes back to Start.
 */
export function GameOver({
  game,
  place,
  bestBefore,
  onAgain,
  onClose,
}: {
  game: GameState
  /** Where the game is, above the title: Training Camp. */
  place: string
  /** The best score before this game, or null for a first game. */
  bestBefore: number | null
  onAgain: () => void
  onClose: () => void
}) {
  const ended = game.shattered + game.landed
  const earned = useBadgeReveal(true, isGame)
  const next = nextBadge(useAchievements().badges.filter(isGame))
  const newBest = game.score > 0 && (bestBefore === null || game.score > bestBefore)
  return (
    <Dialog
      open
      onClose={onClose}
      eyebrow={place}
      title="Game over"
      footer={
        <Button className="ml-auto" startIcon={<RotateCcw size={18} />} onClick={onAgain}>
          Play again
        </Button>
      }
    >
      <div className="game-over" data-tabular>
        <div className="game-over__score">
          <span className="game-over__label">Score</span>
          <span className="game-over__points">{game.score.toLocaleString()}</span>
          {newBest ? (
            <span className="game-over__best" data-new>
              <Trophy size={16} aria-hidden />
              New best score
            </span>
          ) : (
            bestBefore !== null && (
              <span className="game-over__best">Your best: {bestBefore.toLocaleString()}</span>
            )
          )}
        </div>
        <FactList>
          <Fact icon={<Waves size={20} aria-hidden />}>Reached wave {game.wave}</Fact>
          <Fact icon={<Target size={20} aria-hidden />}>
            {game.shattered} of {ended} intervals shattered
          </Fact>
          <Fact icon={<Flame size={20} aria-hidden />}>Best run: {game.bestRun} in a row</Fact>
          <Fact icon={<ShieldCheck size={20} aria-hidden />}>
            {game.flawless} {game.flawless === 1 ? 'wave' : 'waves'} without a miss
          </Fact>
        </FactList>
        <BadgeNews earned={earned} challenge={null} next={next} />
      </div>
    </Dialog>
  )
}
