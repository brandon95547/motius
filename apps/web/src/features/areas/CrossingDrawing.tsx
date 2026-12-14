import type { StepCrossing } from '@motius/shared'
import { KEY, KeyRow } from './KeyRow'

/*
 * A crossing, drawn and still: the keys it is played on, fingers 1 to 3 on
 * theirs as numbers in the hand's color, a ring on the key the crossing finger
 * goes to, and a dotted arrow to it over the keys, clear of them, where it is
 * easy to see (the user, 2026-12-14). No motion: the picture says it, and the
 * tip's recording says it aloud (the user, 2026-11-23).
 *
 * The black keys are always drawn, and each group of two or three whole: a
 * real keyboard has no letters, so the group is how a key is found on it (the
 * user, 2026-12-14).
 */

/* Room over the keys for the arrow. */
const KEYS_TOP = 44
const KEYS_BOTTOM = 148
const BLACK_LENGTH = 46
/* A tip on a white key is below the black keys, over its letter; a tip on a
   black key is on it. */
const WHITE_TIP_Y = 107
const BLACK_TIP_Y = 73

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']

/** The white keys out to both ends of their black key groups (C to E, F to B), and how many were added on the left. */
function wholeGroups(keys: readonly string[]): { row: string[]; added: number } {
  const first = LETTERS.indexOf(keys[0]!)
  const last = LETTERS.indexOf(keys.at(-1)!)
  const groupStart = first < 3 ? 0 : 3
  const groupEnd = last < 3 ? 2 : 6
  return {
    row: [...LETTERS.slice(groupStart, first), ...keys, ...LETTERS.slice(last + 1, groupEnd + 1)],
    added: first - groupStart,
  }
}

const centerOf = (key: number) => key * KEY + KEY / 2

export function CrossingDrawing({ crossing }: { crossing: StepCrossing }) {
  const { finger: mover, kind, hand } = crossing
  const { row, added } = wholeGroups(crossing.keys)
  const fingers = crossing.fingers.map((each) => ({ ...each, key: each.key + added }))
  const to = crossing.to + added
  const landing = row[to] ?? `the black key after ${row[Math.floor(to)]}`
  const width = row.length * KEY
  const start = fingers.find((each) => each.finger === mover)!.key
  const tipY = (key: number) => (Number.isInteger(key) ? WHITE_TIP_Y : BLACK_TIP_Y)

  return (
    <div className="crossing">
      <svg
        className="crossing__drawing"
        data-hand={hand}
        viewBox={`0 -10 ${width} ${KEYS_BOTTOM + 12}`}
        role="img"
        aria-label={
          kind === 'thumb-under'
            ? `The thumb moves under the hand to ${landing}.`
            : `Finger ${mover} moves over the thumb to ${landing}.`
        }
      >
        <KeyRow
          keys={row}
          top={KEYS_TOP}
          bottom={KEYS_BOTTOM}
          blacks
          raised
          blackLength={BLACK_LENGTH}
          moved={{ from: start, to }}
        />
        <circle className="crossing__landing" cx={centerOf(to)} cy={tipY(to)} r={16} />
        {fingers.map(({ finger, key }) => (
          <g key={finger}>
            <circle className="crossing__tip" cx={centerOf(key)} cy={tipY(key)} r={13} />
            <text className="crossing__number" x={centerOf(key)} y={tipY(key)} fontSize={14}>
              {finger}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}
