import * as React from 'react'
import { ArrowDown, ArrowUp, Check, Volume2, X } from 'lucide-react'
import { directionAsked, type ExerciseStep } from '@motius/shared'
import { playSoundEffect } from '@/audio/sound-effects'
import { Button, IconButton } from '@/ui/Button'
import { useLearningStore } from '@/state/learning-store'

/** Lower on the left and Higher on the right, as they lie on the keys. */
const SIDES = [
  { side: 'lower', label: 'Lower', icon: <ArrowDown /> },
  { side: 'higher', label: 'Higher', icon: <ArrowUp /> },
] as const

type Side = (typeof SIDES)[number]['side']

/** A sound's shape, as bars: a dot at each end, full in the middle. */
const BARS = Array.from({ length: 31 }, (_, index) => {
  const x = (index - 15) / 15
  return Math.round(100 * Math.max(0.06, Math.exp(-4 * x * x)))
})

export interface HigherOrLowerProps {
  step: ExerciseStep
  /** Which of the two notes is sounding now, the first or the second, if either. */
  sounding: number | null
  /** The question is being played: no answer is taken yet. */
  prompting: boolean
  onHearAgain: () => void
}

/**
 * A question of High or low? (`directionAsked`), as a card in the middle of the
 * stage: one sound drawn in the middle, lit while either note plays and
 * swelling again for each, so it shows when to listen and never which way the
 * second note went; and Lower and Higher to answer with. The buttons answer as a key of their side would,
 * so the keys answer too, and both are marked alike: a wrong side red while
 * its key is, with the miss cue (\`useMissCue\`, in \`StepPrompt\`), and the right one green, with the right
 * answer's cue, until the next question sounds.
 */
export function HigherOrLower({ step, sounding, prompting, onHearAgain }: HigherOrLowerProps) {
  const landmark = step.landmark!
  const session = useLearningStore((state) => state.session)
  const noteOn = useLearningStore((state) => state.noteOn)
  const exercise = useLearningStore((state) => state.exercise)

  // The side of the last wrong key, if it was pressed for this question.
  const since = session.stepTimes.at(-1) ?? 0
  const [wrongNote] = Object.entries(session.wrongNotes)
    .filter(([, at]) => at >= since)
    .sort((a, b) => b[1] - a[1])[0] ?? [undefined]
  const wrong: Side | null =
    wrongNote === undefined ? null : Number(wrongNote) < landmark ? 'lower' : 'higher'

  // The side just answered rightly, shown until the next question sounds.
  const [right, setRight] = React.useState<Side | null>(null)
  const done = React.useRef(session.completedSteps)
  React.useEffect(() => {
    if (session.completedSteps > done.current) {
      setRight(directionAsked(exercise?.steps[session.stepIndex - 1]))
      playSoundEffect('rightAnswer')
    }
    done.current = session.completedSteps
  }, [session.completedSteps, session.stepIndex, exercise])
  React.useEffect(() => {
    if (sounding !== null) setRight(null)
  }, [sounding])

  return (
    <div className="heard">
      <header className="heard__head">
        <h2 className="heard__title">Listen, then choose</h2>
        <p className="heard__text">First note is the reference. Second note is tested.</p>
      </header>
      <section className="heard-card" aria-label="Higher or lower">
        <div className="heard-card__sound">
          <IconButton
            className="heard-card__again"
            label="Hear it again"
            variant="tonal"
            size="lg"
            icon={<Volume2 />}
            disabled={prompting}
            onClick={onHearAgain}
          />
          {/* Faded out while a right answer's cue plays, and in again as the
              next question sounds. */}
          <div className="heard-card__wave-room" data-resting={right !== null} aria-hidden="true">
            {/* Drawn anew for each note, so it swells again for the second. */}
            <div
              key={sounding ?? 'quiet'}
              className="heard-card__wave"
              data-sounding={sounding !== null}
            >
              {BARS.map((height, index) => (
                <span key={index} style={{ '--h': `${height}%` } as React.CSSProperties} />
              ))}
            </div>
          </div>
        </div>
        <div className="heard-card__answers" role="group" aria-label="Higher or lower">
          {SIDES.map(({ side, label, icon }) => {
            const result = right === side ? 'right' : wrong === side ? 'wrong' : undefined
            return (
              <Button
                key={side}
                variant="outlined"
                size="lg"
                className="heard-card__answer"
                data-result={result}
                disabled={prompting}
                startIcon={result === 'right' ? <Check /> : result === 'wrong' ? <X /> : icon}
                onClick={() => noteOn(side === 'higher' ? landmark + 1 : landmark - 1)}
              >
                {label}
              </Button>
            )
          })}
        </div>
      </section>
      <p className="heard__hint">{step.ask}</p>
      <p className="sr-only" role="status">
        {prompting ? 'Listen' : 'Higher or lower?'}
      </p>
    </div>
  )
}
