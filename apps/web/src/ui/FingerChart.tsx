import type * as React from 'react'

/**
 * Both hands as they rest on the keys, seen from above, each fingertip
 * numbered in its hand's color — blue the left, green the right, as the
 * falling notes color them — and the numbers' names beneath. Shown by a
 * lesson's Finger numbers, and by the reminder of which hand is which before
 * the notes fall, each with its own sentence under it; one hand alone where a
 * tip is about that hand (the right hand taking over). A lesson's introduction
 * draws the hands alone, under a reminder that says what the numbers are.
 */

const FINGERS = [
  { number: 1, name: 'thumb' },
  { number: 2, name: 'index' },
  { number: 3, name: 'middle' },
  { number: 4, name: 'ring' },
  { number: 5, name: 'little finger' },
] as const

export function FingerChart({
  note = 'The same numbers on both hands: the thumbs are 1.',
  compact = false,
  hands = 'both',
  names = !compact,
  largeTips = false,
}: {
  /** What it is shown for, in a sentence under the chart; null for none. */
  note?: React.ReactNode
  /** Both hands, or the one a tip is about. */
  hands?: 'both' | 'left' | 'right'
  /**
   * For a notice, where the numbers and colors are the point and the room is
   * a card's: no names under the hands, and no captions on them (the sentence
   * says which color is which hand).
   */
  compact?: boolean
  /**
   * The fingers' names under the hands; off where the hands are drawn under a
   * lesson's reminder, which says what the numbers are.
   */
  names?: boolean
  /** Larger fingertips and numbers: where the hands are read at a glance, under a lesson's reminder. */
  largeTips?: boolean
}) {
  return (
    <div className="finger-chart" data-compact={compact} data-hands={hands}>
      <div className="finger-chart__hands">
        {hands !== 'right' && <HandDrawing side="left" caption={!compact} large={largeTips} />}
        {hands !== 'left' && <HandDrawing side="right" caption={!compact} large={largeTips} />}
      </div>
      {names && (
        <p className="finger-chart__key">
          {FINGERS.map(({ number, name }) => (
            <span key={number}>
              <strong>{number}</strong> {name}
            </span>
          ))}
        </p>
      )}
      {note !== null && <p className="finger-chart__note">{note}</p>}
    </div>
  )
}

/** The drawing's width; the right hand is the left one turned over. */
const WIDTH = 120
/**
 * The left hand's fingers, as it rests on the keys palm down: the little
 * finger on the left, the thumb on the right and lower. Each is where its
 * middle is across, how high its tip reaches, and how it leans.
 */
const LEFT_HAND = [
  { number: 5, x: 26, top: 36, lean: -6 },
  { number: 4, x: 45, top: 18, lean: -2 },
  { number: 3, x: 64, top: 10, lean: 0 },
  { number: 2, x: 83, top: 20, lean: 3 },
  { number: 1, x: 97, top: 56, lean: 30 },
] as const

/** A fingertip and its number, in the drawing's units: as drawn, and large. */
const TIP = { r: 8, number: 11 }
const LARGE_TIP = { r: 10, number: 14 }

function HandDrawing({
  side,
  caption,
  large,
}: {
  side: 'left' | 'right'
  caption: boolean
  large: boolean
}) {
  const tip = large ? LARGE_TIP : TIP
  const across = (x: number) => (side === 'left' ? x : WIDTH - x)
  const lean = (degrees: number) => (side === 'left' ? degrees : -degrees)
  return (
    <figure className="finger-chart__hand" data-hand={side}>
      <svg viewBox={`0 0 ${WIDTH} 112`} aria-hidden>
        {/* The palm: 16 to 96 across on the left hand, the same turned over. */}
        <rect
          className="finger-chart__palm"
          x={side === 'left' ? 16 : WIDTH - 96}
          y={60}
          width={80}
          height={48}
          rx={22}
        />
        {LEFT_HAND.map((finger) => {
          const x = across(finger.x)
          const pivotY = finger.number === 1 ? 92 : 74
          const angle = lean(finger.lean)
          // The tip, where the finger's lean takes it; its number stays upright.
          const radians = (angle * Math.PI) / 180
          const reach = pivotY - (finger.top + 10)
          const tipX = x + Math.sin(radians) * reach
          const tipY = pivotY - Math.cos(radians) * reach
          return (
            <g key={finger.number}>
              <rect
                className="finger-chart__finger"
                x={x - 8}
                y={finger.top}
                width={16}
                height={pivotY - finger.top + 6}
                rx={8}
                transform={`rotate(${angle} ${x} ${pivotY})`}
              />
              <circle className="finger-chart__tip" cx={tipX} cy={tipY} r={tip.r} />
              {/* 11 of the drawing's units, about 15px as the popover draws it; 14 large. */}
              <text className="finger-chart__number" x={tipX} y={tipY} fontSize={tip.number}>
                {finger.number}
              </text>
            </g>
          )
        })}
      </svg>
      {caption && <figcaption>{side === 'left' ? 'Left hand' : 'Right hand'}</figcaption>}
    </figure>
  )
}
