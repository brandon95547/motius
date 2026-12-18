import type { CSSProperties } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import type { ChallengeDrawing } from '@motius/shared'
import { CrossingDrawing } from './CrossingDrawing'
import { KEY, KeyRow } from './KeyRow'

/**
 * Keys drawn on cards, side by side where there is room: a challenge's (what
 * to play, or what it teaches), and a lesson introduction's (what the lesson
 * is about, before it starts). The keys are lit in the hand's color, and the
 * white keys an interval spans are named faintly between them.
 *
 * The cards in a row share a line for their labels and a line for their keys,
 * so the tops of their keys line up whatever wraps (the user, 2026-12-08). The
 * room over the keys, for a key's name or an arrow, is the row's and a fixed
 * height outside the drawing (`--keys-over`), so a card drawn smaller than
 * its neighbors still has its keys level with theirs.
 */
export function DrawingCards({ drawings }: { drawings: readonly ChallengeDrawing[] }) {
  if (drawings.length === 0) return null
  // Room over the keys for the name of a key to measure from, or the arrow of a
  // key moved, which are part of the drawing; and either side for a name wider
  // than its key at the end of the row.
  const over = drawings.some((each) => each.marked || each.moved || each.steps)
  const side = drawings.some((each) => each.marked) ? 16 : 4
  // Each card's share of a row, by the keys it draws, so an octave's eight keys
  // come out near the size of a 3rd's three.
  const columns = drawings
    .map((each) => `minmax(min-content, ${Math.max(each.keys.length, 3)}fr)`)
    .join(' ')
  return (
    <div
      className="drawing-cards"
      data-count={drawings.length}
      data-over={over || undefined}
      style={{ '--drawing-columns': columns } as CSSProperties}
    >
      {drawings.map((drawing, at) => (
        <DrawingCard key={at} drawing={drawing} side={side} />
      ))}
    </div>
  )
}

/** One card: its keys lit among their neighbors, or its crossing. */
function DrawingCard({ drawing, side }: { drawing: ChallengeDrawing; side: number }) {
  const {
    label,
    way,
    played,
    keys,
    hand,
    crossing,
    marked,
    moved,
    steps = [],
    blacks = [],
  } = drawing
  const letters = played.map((index) => keys[index]!)
  // Every white key not lit is named faintly, so no white key on a card is
  // left without its letter (the user, 2026-12-17).
  const unlit = keys.map((_, index) => index).filter((index) => !played.includes(index))
  const Arrow = way === 'up' ? ArrowUp : ArrowDown
  return (
    // On the dialog itself, no box behind it: the lit keys and their names carry it (the user, 2026-12-16).
    <div className="drawing-card">
      <p className="drawing-card__label">
        {way && <Arrow size={22} strokeWidth={2.5} aria-hidden />}
        <Label text={label} />
      </p>
      {crossing ? (
        <CrossingDrawing crossing={crossing} />
      ) : (
        <svg
          className="drawing-card__keys"
          // The keys alone: what is drawn over them goes in the room above (`--keys-over`).
          viewBox={`${-side} 0 ${keys.length * KEY + 2 * side} 114`}
          // Its shape, so it is as tall as it is drawn and no taller.
          style={{ '--keys-shape': (keys.length * KEY + 2 * side) / 114 } as CSSProperties}
          // Narrower than its line, it keeps to the top, level with the others.
          preserveAspectRatio="xMidYMin meet"
          role="img"
          aria-label={way ? `${letters[0]} ${way} to ${letters[1]}` : label}
        >
          <KeyRow
            keys={keys}
            top={0}
            bottom={110}
            lit={played}
            counted={unlit}
            marked={marked}
            hand={hand}
            blacks
            litBlacks={blacks}
            moved={moved}
            letters="lit"
            raised
          />
          {/* Each step named over its gap, W or H: a scale's pattern on its keys. */}
          {steps.map((step) => (
            <text
              key={step.from}
              className="drawing-card__step"
              data-half={step.label === 'H'}
              x={((step.from + step.to) / 2) * KEY + KEY / 2}
              y={-8}
              fontSize={16}
            >
              {step.label}
            </text>
          ))}
        </svg>
      )}
    </div>
  )
}

/**
 * A card's label, `Perfect 5th: 3½ whole steps`: where it must wrap, it wraps
 * after the colon, so a size is never split.
 */
function Label({ text }: { text: string }) {
  const at = text.indexOf(': ')
  if (at < 0) return <>{text}</>
  return (
    <span>
      {text.slice(0, at + 1)} <span className="drawing-card__rule">{text.slice(at + 2)}</span>
    </span>
  )
}
