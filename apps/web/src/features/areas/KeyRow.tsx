import type { Hand } from '@motius/shared'

/*
 * A few keys of the keyboard, drawn and still, inside a drawing's own SVG: the
 * white keys by letter, the black keys between them where there are some, and
 * any keys to play lit in the hand's color, as the falling bars are. Shared by
 * a crossing's drawing and the challenges. A key to measure an interval from
 * can be outlined and named over the row, and a key moved a half step drawn
 * as an arrow over the row, from the key it was to the key it is.
 */

/** One white key's width, in the drawing's units. */
export const KEY = 44

/** A black key follows every white key but E and B. */
const blackAfter = (letter: string) => letter !== 'E' && letter !== 'B'

export function KeyRow({
  keys,
  top,
  bottom,
  lit = [],
  counted = [],
  marked,
  hand,
  blacks = false,
  litBlacks = [],
  moved,
  letters = 'all',
  raised = false,
  blackLength,
}: {
  /** The white keys, left to right, by letter. */
  keys: readonly string[]
  top: number
  bottom: number
  /** The keys to play, by their place in `keys`. */
  lit?: readonly number[]
  /** Keys named faintly, counted but not played: those an interval skips. */
  counted?: readonly number[]
  /** A key to measure from, outlined and named over the row: the `5th`. */
  marked?: { readonly at: number; readonly label: string }
  hand?: Hand
  /** Draw the black keys between the white ones. */
  blacks?: boolean
  /** Black keys lit, each by the white key it follows, and named on it: `G♯`. */
  litBlacks?: readonly { readonly after: number; readonly name: string }[]
  /** A key moved, F raised to F♯, or a finger crossing to another key: places along `keys`, a black key half way past the one it follows. */
  moved?: { readonly from: number; readonly to: number }
  /** Name every key, or only the lit ones. */
  letters?: 'all' | 'lit'
  /** Drawn as the keyboard is: each key's front edge, and the lit ones glowing. */
  raised?: boolean
  /** The black keys' length, where a drawing needs room under them: else 60% of the white keys'. */
  blackLength?: number
}) {
  const height = bottom - top
  const lip = raised ? 6 : 0
  const blackHeight = blackLength ?? height * 0.6
  const blackWidth = KEY * 0.6
  return (
    <g className="key-row" data-hand={hand} data-raised={raised}>
      {keys.map((letter, index) => {
        const on = lit.includes(index)
        const mark = marked?.at === index
        const x = index * KEY + 1
        return (
          <g key={index}>
            <rect
              className="key-row__white"
              data-lit={on}
              data-marked={mark}
              x={x}
              y={top}
              width={KEY - 2}
              height={height}
              rx={4}
            />
            {raised && (
              <rect
                className="key-row__lip"
                data-lit={on}
                x={x}
                y={bottom - lip}
                width={KEY - 2}
                height={lip}
                rx={3}
              />
            )}
            {mark && (
              <text className="key-row__mark" x={index * KEY + KEY / 2} y={top - 14}>
                {marked.label}
              </text>
            )}
            {/* A lit key's name on a badge, on a card drawn raised. */}
            {raised && on && (
              <rect
                className="key-row__badge"
                x={index * KEY + KEY / 2 - 16}
                y={bottom - 12 - lip - 13}
                width={32}
                height={26}
                rx={8}
              />
            )}
            {(letters === 'all' || on || mark || counted.includes(index)) && (
              <text
                className="key-row__letter"
                data-counted={!mark && counted.includes(index)}
                data-lit={on}
                x={index * KEY + KEY / 2}
                y={bottom - 12 - lip}
                fontSize={letters === 'all' ? 13 : 20}
              >
                {letter}
              </text>
            )}
          </g>
        )
      })}
      {blacks &&
        keys.slice(0, -1).map((letter, index) => {
          if (!blackAfter(letter)) return null
          const x = (index + 1) * KEY - blackWidth / 2
          const lit = litBlacks.find((each) => each.after === index)
          return (
            <g key={index}>
              <rect
                className="key-row__black"
                data-lit={Boolean(lit)}
                x={x}
                y={top}
                width={blackWidth}
                height={blackHeight}
                rx={3}
              />
              {raised && (
                <rect
                  className="key-row__bevel"
                  x={x + 3}
                  y={top + blackHeight - 9}
                  width={blackWidth - 6}
                  height={6}
                  rx={2}
                />
              )}
              {lit && (
                <text
                  className="key-row__letter key-row__letter--black"
                  x={(index + 1) * KEY}
                  y={top + blackHeight - 22}
                  fontSize={16}
                >
                  {lit.name}
                </text>
              )}
            </g>
          )
        })}
      {moved && <MovedArrow from={moved.from} to={moved.to} y={top - 8} />}
    </g>
  )
}

/**
 * A key moved, as an arc over the row from the middle of the key it was to the
 * middle of the key it is, its head pointing down at the new key.
 */
function MovedArrow({ from, to, y }: { from: number; to: number; y: number }) {
  const start = from * KEY + KEY / 2
  const end = to * KEY + KEY / 2
  // Higher the farther it goes, so its head still points down at the key.
  const rise = Math.max(24, Math.abs(end - start) / 2)
  // A quadratic arc's end runs along the line from its control point.
  const control = { x: (start + end) / 2, y: y - rise }
  const angle = Math.atan2(y - control.y, end - control.x)
  const head = 11
  const point = (turn: number) =>
    `${end - head * Math.cos(angle + turn)},${y - head * Math.sin(angle + turn)}`
  return (
    <g className="key-row__moved" aria-hidden>
      <path d={`M ${start} ${y} Q ${control.x} ${control.y} ${end} ${y}`} />
      <polygon points={`${end},${y} ${point(0.5)} ${point(-0.5)}`} />
    </g>
  )
}
