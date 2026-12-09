import type { KeyChart as Chart } from '@motius/shared'
import { KEY, KeyRow } from './KeyRow'

/** The keys' height in the drawing's units: short, so the dialog holds it all. */
const KEYS = 70

/**
 * A lesson's names to know, each over its key on a few keys of the keyboard,
 * in the introduction, before the lesson asks for them.
 * The names are the page's own text, a column to a key, so they stay readable
 * however small the keys are drawn.
 */
export function KeyChart({ chart }: { chart: Chart }) {
  const said = chart.keys.map((key, at) => `${key}, ${chart.names[at]}`).join('; ')
  return (
    <figure className="key-chart">
      <div className="key-chart__keys">
        <div className="key-chart__names" aria-hidden>
          {chart.names.map((name, at) => (
            <span key={at}>{name}</span>
          ))}
        </div>
        <svg viewBox={`0 0 ${chart.keys.length * KEY} ${KEYS + 1}`} role="img" aria-label={said}>
          <KeyRow
            keys={chart.keys}
            top={0}
            bottom={KEYS}
            lit={chart.keys.map((_, at) => at)}
            blacks
          />
        </svg>
      </div>
    </figure>
  )
}
