import * as React from 'react'
import { pitchName } from '@motius/shared'
import { buildLayout } from '@/lib/keyboard-layout'
import { playSoundEffect } from '@/audio/sound-effects'
import { useGameMarks } from '@/state/game-marks'
import { useHistoryStore } from '@/state/history-store'
import { useKeyboardStore } from '@/state/keyboard-store'
import type { KeyAnnotation } from '@/state/learning-types'
import { useViewStore } from '@/state/view-store'
import { GameHud } from '../GameHud'
import { useBackgroundMusic } from '@/audio/background-music'
import { StartButton } from '@/ui/Button'
import {
  BURNING_RUN,
  CUBES_PER_WAVE,
  LIVES,
  SIZES,
  STREAKS,
  depthOf,
  hintedOf,
  hintsOf,
  isFalling,
  missedOf,
  play,
  readyGame,
  resume,
  startGame,
  tick,
  type Cube,
  type GameState,
} from './engine'
import { GameOver } from './GameOver'
import { IntervalHint } from './IntervalHint'
import music from './music.m4a'

/*
 * Interval Rush on the stage: the game's state ticked by the frame, cubes
 * drawn over the keys they are lit on, and every key played, from a keyboard
 * or the screen, put to it. The stage says what to do in the user's words
 * (2026-12-02), and a game played to its end is kept as a run.
 */

/** What the stage says, the user's choice of words. */
const SAY = 'Play each falling interval from the lit key.'

/** The run a game is kept as: its address on the stage, its name, and where it is. */
export interface GameRun {
  readonly key: string
  readonly title: string
  readonly place: string
}

/** The longest a frame may count for: a tab come back from hiding does not jump. */
const FRAME_CAP_MS = 50

/**
 * How long "3 in a row!" stays on the stage, moving or not: reduced motion
 * cuts every animation short, so a timer takes it down, not its animation.
 */
export const STREAK_MS = 1500

/** What a streak says: "3 in a row!" up to 10, then "15 Streak!" (the user, 2026-12-03). */
export const streakWordsOf = (run: number) => (run > 10 ? `${run} Streak!` : `${run} in a row!`)

/** Where cubes start, in pixels from the top, while what to do is not yet measured. */
const TOP = 72

/** A cube's width in pixels, by the stage's height: small on a phone on its side. */
const cubeSizeOf = (height: number) => Math.round(Math.min(84, Math.max(52, height * 0.16)))

/** Which way each shard of a shattered cube flies: eight, evenly round. */
const SHARDS = Array.from({ length: 8 }, (_, index) => {
  const angle = (index / 8) * Math.PI * 2 + 0.4
  return { x: Math.round(Math.cos(angle) * 70), y: Math.round(Math.sin(angle) * 70) }
})

const FACES = ['front', 'back', 'right', 'left', 'top', 'bottom'] as const

/**
 * The keys to light: the key each falling cube is counted from; flashing gold,
 * the key it asks for in its last two seconds; and blinking red, the key a
 * cube that landed asked for.
 */
function marksOf(game: GameState): Record<number, KeyAnnotation> {
  const marks: Record<number, KeyAnnotation> = {}
  for (const cube of game.cubes.filter(isFalling)) {
    marks[cube.lit] = { role: 'target', label: pitchName(cube.lit) }
  }
  for (const note of hintsOf(game)) marks[note] = { role: 'hint', label: pitchName(note) }
  const missed = missedOf(game)
  if (missed !== null) marks[missed] = { role: 'missed', label: pitchName(missed) }
  return marks
}

export function IntervalRush({ run }: { run: GameRun }) {
  const keyWindow = useViewStore((state) => state.window)
  const layout = React.useMemo(() => buildLayout(keyWindow), [keyWindow])
  const [game, setGame] = React.useState(() => readyGame(keyWindow))
  // A hint stops the game's clock, not its music.
  const running = game.status === 'playing' || game.status === 'between' || game.status === 'hint'
  // The keys shown can move while it plays: the next cube falls over those shown.
  React.useEffect(() => setGame((now) => ({ ...now, range: keyWindow })), [keyWindow])

  // Its music, from Start to Game over, while the bar's music button is on;
  // dimmed while a hint is read.
  useBackgroundMusic(music, running, game.status === 'hint')

  // The game's own clock, by the frame: a hidden tab's frames stop, and the game with them.
  React.useEffect(() => {
    if (!running) return
    let last = performance.now()
    let frame = requestAnimationFrame(function step(time) {
      const elapsed = Math.min(time - last, FRAME_CAP_MS)
      last = time
      setGame((before) => tick(before, before.now + elapsed))
      frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [running])

  // Every key pressed, on a keyboard or on the screen.
  React.useEffect(
    () =>
      useKeyboardStore.subscribe((state, before) => {
        const pressed = state.lastNote
        if (pressed && pressed !== before.lastNote) setGame((now) => play(now, pressed.note))
      }),
    [],
  )

  // The keys lit while it plays, cleared when it closes.
  const marks = React.useMemo(() => marksOf(game), [game])
  const marked = JSON.stringify(marks)
  React.useEffect(() => {
    useGameMarks.getState().set(JSON.parse(marked) as Record<number, KeyAnnotation>)
  }, [marked])
  React.useEffect(() => () => useGameMarks.getState().set({}), [])

  // A cube shattered is heard, and so is one missed. A run of 3, 6 or 10 in a
  // row is rewarded instead, with its own sound and the words coming at the
  // player, once for each time it is reached.
  const [streak, setStreak] = React.useState<{ run: number; at: number } | null>(null)
  React.useEffect(() => {
    if (game.shattered === 0) return
    if (STREAKS.includes(game.run)) {
      playSoundEffect('streak')
      setStreak({ run: game.run, at: game.shattered })
    } else playSoundEffect('rightAnswer')
    // Heard once a shatter: the run is read with it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.shattered])
  React.useEffect(() => {
    if (!streak) return
    const timer = setTimeout(() => setStreak(null), STREAK_MS)
    return () => clearTimeout(timer)
  }, [streak])
  React.useEffect(() => {
    if (game.landed > 0) playSoundEffect('miss')
  }, [game.landed])

  // A game played to its end is kept, as a lesson's run is, after reading the
  // best score before it for Game over.
  const [bestBefore, setBestBefore] = React.useState<number | null>(null)
  React.useEffect(() => {
    if (game.status !== 'over') return
    const ended = game.shattered + game.landed
    const before = useHistoryStore
      .getState()
      .runs.filter((each) => each.kind === 'game' && each.key === run.key)
      .map((each) => each.game?.score ?? 0)
    setBestBefore(before.length > 0 ? Math.max(...before) : null)
    useHistoryStore.getState().add({
      at: Date.now(),
      kind: 'game',
      key: run.key,
      title: run.title,
      place: run.place,
      opens: `#/${run.key}`,
      mode: 'practice',
      steps: ended,
      accuracy: ended > 0 ? game.shattered / ended : 0,
      mistakes: game.wrong,
      missed: game.landed,
      game: { score: game.score, wave: game.wave, bestRun: game.bestRun, flawless: game.flawless },
    })
    // Kept once, the moment it ends.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.status])

  // The field's height, for how far a cube has to fall.
  const fieldRef = React.useRef<HTMLDivElement>(null)
  const [height, setHeight] = React.useState(0)
  React.useLayoutEffect(() => {
    const field = fieldRef.current
    if (!field) return
    const observer = new ResizeObserver(([entry]) => setHeight(entry?.contentRect.height ?? 0))
    observer.observe(field)
    return () => observer.disconnect()
  }, [])
  const cube = cubeSizeOf(height)
  // Cubes start under what to do, which wraps on a narrow stage.
  const sayRef = React.useRef<HTMLParagraphElement>(null)
  const [top, setTop] = React.useState(TOP)
  React.useLayoutEffect(() => {
    const say = sayRef.current
    if (say) setTop(Math.max(TOP, say.offsetTop + say.offsetHeight + 8))
  }, [running, height])

  const centerOf = (note: number) => {
    const key = [...layout.whiteKeys, ...layout.blackKeys].find((each) => each.note === note)
    return key ? key.leftPercent + key.widthPercent / 2 : null
  }
  const begin = () => setGame(startGame(keyWindow))
  const falling = game.cubes.filter(isFalling)
  const hinted = hintedOf(game)

  return (
    <div
      ref={fieldRef}
      className="rush"
      data-status={game.status}
      style={{ '--cube': `${cube}px` } as React.CSSProperties}
    >
      {game.status !== 'ready' && (
        <GameHud
          health={{
            left: game.lives,
            of: LIVES,
            unit: 'misses',
            burning: game.run >= BURNING_RUN,
            refilled: game.refills,
          }}
          wave={{
            number: game.wave,
            // The cubes this wave has brought, the falling one counted.
            done: game.dropped,
            of: CUBES_PER_WAVE,
          }}
          score={{ points: game.score, note: game.run > 1 && `${game.run} in a row` }}
        />
      )}
      {running && (
        <p ref={sayRef} className="rush__instruction rush__instruction--top">
          {SAY}
        </p>
      )}

      {game.cubes.map((each) => {
        const x = centerOf(each.lit)
        if (x === null) return null
        const fallen = depthOf(each, game.now) * Math.max(0, height - cube - top)
        return <GlassCube key={each.id} cube={each} x={x} y={top + fallen} trail={fallen} />
      })}

      {/* Said for a screen reader as each cube comes. */}
      <p className="sr-only" aria-live="polite">
        {falling
          .map((each) => `${SIZES[each.size]} from the lit ${pitchName(each.lit)}`)
          .join('. ')}
      </p>

      {/* Its name is on the bar; the stage says what to do, and starts it. */}
      {game.status === 'ready' && (
        <div className="rush__start">
          <p className="rush__instruction">{SAY}</p>
          <StartButton onClick={begin}>Start</StartButton>
        </div>
      )}
      {streak && (
        <p
          key={streak.at}
          className="rush__streak"
          role="status"
          style={{ animationDuration: `${STREAK_MS}ms` }}
        >
          {/* Blinking as it comes, inside the words that move: a blink moves
              nothing, so it stays with motion reduced (the user, 2026-12-03). */}
          <span className="rush__streak-words" data-not-motion>
            {streakWordsOf(streak.run)}
          </span>
        </p>
      )}
      {game.status === 'between' && (
        <p className="rush__wave" role="status">
          Wave {game.wave}
        </p>
      )}
      {hinted && <IntervalHint challenge={hinted} onClose={() => setGame(resume)} />}
      {game.status === 'over' && (
        <GameOver
          game={game}
          place={run.place}
          bestBefore={bestBefore}
          onAgain={begin}
          onClose={() => setGame(readyGame(keyWindow))}
        />
      )}
    </div>
  )
}

/**
 * One cube: glass, its interval glowing on the face toward the player, and a
 * trail of light above it as it falls, as long as the way it has come (the
 * user's mockup, 2026-12-03).
 */
function GlassCube({ cube, x, y, trail }: { cube: Cube; x: number; y: number; trail: number }) {
  const label = SIZES[cube.size]!
  return (
    <div
      className="rush__cube"
      data-ended={cube.ended?.how}
      style={
        {
          left: `${x}%`,
          transform: `translate(-50%, ${y}px)`,
          '--trail': `${Math.round(trail)}px`,
        } as React.CSSProperties
      }
      aria-hidden
    >
      <div className="glass-cube">
        {FACES.map((face) => (
          <span key={face} className={`glass-cube__face glass-cube__face--${face}`}>
            {face === 'front' && (
              <span className="glass-cube__label" data-long={label.length > 3}>
                {label}
              </span>
            )}
          </span>
        ))}
      </div>
      {cube.ended?.how === 'shattered' &&
        SHARDS.map((shard, index) => (
          <span
            key={index}
            className="glass-cube__shard"
            style={{ '--x': `${shard.x}px`, '--y': `${shard.y}px` } as React.CSSProperties}
          />
        ))}
    </div>
  )
}
