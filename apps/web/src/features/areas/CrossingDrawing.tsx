import type { StepCrossing } from '@motius/shared'
import { KEY, KeyRow } from './KeyRow'

/*
 * A crossing, drawn and still: a few white keys, the hand over them from above
 * as the finger chart draws hands (`ui/FingerChart.tsx`) — a palm, and fingers
 * 1 to 3 with their numbers on tips in the hand's color — and a dashed arrow
 * from the finger that crosses to a ring on its key. The thumb goes under the
 * palm, drawn beneath it; a finger goes over, drawn above it. No motion: the
 * picture says it, and the tip's recording says it aloud (the user,
 * 2026-11-23).
 */

const TIP_Y = 60
/* With black keys drawn: a tip on a white key below the black keys, as a
   finger reaches there, and a tip on a black key on it. */
const WHITE_TIP_Y = 84
const BLACK_TIP_Y = 57
/* The black keys short then, and the white keys long enough that their
   letters show under the tips. */
const BLACK_LENGTH = 26
const KEYS_BOTTOM_WITH_BLACKS = 116
const PALM_TOP = 4
const PALM_BOTTOM = 38
const KEYS_TOP = 44
const KEYS_BOTTOM = 106

const centerOf = (key: number) => key * KEY + KEY / 2

export function CrossingDrawing({ crossing }: { crossing: StepCrossing }) {
  const { keys, fingers, finger: mover, to, kind, hand } = crossing
  const width = keys.length * KEY
  const start = fingers.find((each) => each.finger === mover)!.key
  const others = fingers.filter((each) => each.finger !== mover)
  const columns = fingers.map((each) => centerOf(each.key))
  const palmLeft = Math.min(...columns) - 18
  const palmRight = Math.max(...columns) + 18
  const from = centerOf(start)
  const target = centerOf(to)
  // The arrow's bend: up into the palm for the thumb going under, high over
  // the hand for a finger going over.
  const bend = kind === 'thumb-under' ? PALM_BOTTOM - 8 : PALM_TOP - 12
  const under = kind === 'thumb-under'
  // The black keys too where a finger or the landing is on one: F♯ in D major.
  const blacks = [to, ...fingers.map((each) => each.key)].some((key) => !Number.isInteger(key))
  const keysBottom = blacks ? KEYS_BOTTOM_WITH_BLACKS : KEYS_BOTTOM
  const tipY = (key: number) =>
    !blacks ? TIP_Y : Number.isInteger(key) ? WHITE_TIP_Y : BLACK_TIP_Y

  const fingerAt = (key: number, number: number) => {
    const [x, y] = [centerOf(key), tipY(key)]
    return (
      <>
        <line className="crossing__finger" x1={x} y1={PALM_BOTTOM - 6} x2={x} y2={y} />
        <circle className="crossing__tip" cx={x} cy={y} r={13} />
        <text className="crossing__number" x={x} y={y} fontSize={14}>
          {number}
        </text>
      </>
    )
  }
  const crosser = fingerAt(start, mover)

  return (
    <div className="crossing">
      <svg
        className="crossing__drawing"
        data-hand={hand}
        viewBox={`0 -10 ${width} ${keysBottom + 12}`}
        role="img"
        aria-label={
          under
            ? `The thumb moves under the hand to ${keys[to]}.`
            : `Finger ${mover} moves over the thumb to ${keys[to]}.`
        }
      >
        <defs>
          <marker
            id="crossing-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M0 0L10 5L0 10z" className="crossing__arrowhead" />
          </marker>
        </defs>
        <KeyRow
          keys={keys}
          top={KEYS_TOP}
          bottom={keysBottom}
          blacks={blacks}
          blackLength={BLACK_LENGTH}
        />
        <path
          className="crossing__path"
          d={`M${from} ${tipY(start) - 14} Q${(from + target) / 2} ${bend} ${target} ${tipY(to) - 14}`}
          markerEnd="url(#crossing-arrow)"
        />
        <circle className="crossing__landing" cx={target} cy={tipY(to)} r={16} />
        {/* Under: the thumb is drawn first, so the palm covers it as it passes. */}
        {under && crosser}
        <rect
          className="crossing__palm"
          x={palmLeft}
          y={PALM_TOP}
          width={palmRight - palmLeft}
          height={PALM_BOTTOM - PALM_TOP}
          rx={20}
        />
        {others.map((each) => (
          <g key={each.finger}>{fingerAt(each.key, each.finger)}</g>
        ))}
        {!under && crosser}
      </svg>
    </div>
  )
}
