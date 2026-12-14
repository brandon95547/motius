import * as React from 'react'
import { ArrowRight, Check, Ruler, X } from 'lucide-react'
import { answered, type StepChoice as Choice } from '@motius/shared'
import { playSoundEffect } from '@/audio/sound-effects'
import { Button } from '@/ui/Button'
import { useLearningStore } from '@/state/learning-store'
import { useMissCue } from './use-miss-cue'

/**
 * A question a lesson asks on the stage, with answers to choose from
 * (`ExerciseStep.choice`): the keys it is about are marked on the keyboard. A
 * wrong answer is marked, sounds the miss cue, says why where the question knows, and the question stays. The right one sounds its
 * cue, counts the letters out and offers the next. Its own module,
 * loaded the first time a lesson with such questions opens (`Workspace`).
 */
export function StepChoice() {
  const step = useLearningStore((state) =>
    state.session.status === 'running' ? state.exercise?.steps[state.session.stepIndex] : undefined,
  )
  const chosen = useLearningStore((state) => state.session.chosen)
  const right = useLearningStore((state) => answered(state.exercise, state.session))
  const choose = useLearningStore((state) => state.choose)
  const next = useLearningStore((state) => state.next)
  const choice = step?.choice

  React.useEffect(() => {
    if (right) playSoundEffect('rightAnswer')
  }, [right])
  useMissCue(Boolean(choice))

  if (!choice) return null
  return (
    <div className="step-choice">
      {choice.legend && <Legend rows={choice.legend} title={choice.legendTitle} />}
      <p className="step-choice__ask">{step.ask}</p>
      {choice.reminder && <p className="step-choice__reminder">{choice.reminder}</p>}
      <div
        className="step-choice__options"
        role="group"
        aria-label={step.ask}
        data-count={choice.options.length}
      >
        {choice.options.map((option, index) => {
          const picked = chosen.includes(index)
          const result = picked ? (index === choice.answer ? 'right' : 'wrong') : undefined
          return (
            <Button
              key={option}
              variant="outlined"
              size="lg"
              className="step-choice__option"
              data-result={result}
              aria-disabled={right || picked}
              startIcon={result === 'right' ? <Check /> : result === 'wrong' ? <X /> : undefined}
              onClick={() => choose(index)}
            >
              {option}
            </Button>
          )
        })}
      </div>
      <p className="step-choice__says" role="status">
        {right ? choice.says : chosen.length > 0 ? wrongLine(choice, chosen.at(-1)!) : ''}
      </p>
      {/* Its room is kept, so nothing moves when it comes. */}
      <div className="step-choice__next">
        {right && (
          <Button size="lg" variant="inverse" endIcon={<ArrowRight />} onClick={next} autoFocus>
            Next
          </Button>
        )}
      </div>
    </div>
  )
}

/** The key beside the question, as a book's map has: each answer and how to find it. */
function Legend({
  rows,
  title = 'Interval sizes',
}: {
  rows: NonNullable<Choice['legend']>
  title?: string
}) {
  // Where the stage has no room beside the answers, a button opens it.
  const [open, setOpen] = React.useState(false)
  const id = React.useId()
  const held = React.useRef<HTMLDivElement>(null)
  // Over the answers on a small screen: a tap anywhere else, or Escape, puts it away.
  React.useEffect(() => {
    if (!open) return
    const away = (event: PointerEvent) => {
      if (!held.current?.contains(event.target as Node)) setOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', escape)
    }
  }, [open])
  return (
    <div ref={held} className="contents">
      <Button
        variant="outlined"
        size="sm"
        className="step-choice__legend-toggle"
        startIcon={<Ruler />}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        Sizes
      </Button>
      <aside id={id} className="step-choice__legend" data-open={open} aria-label={title}>
        <p className="step-choice__legend-title">{title}</p>
        <dl>
          {rows.map(([answer, size]) => (
            <div key={answer} className="step-choice__legend-row">
              <dt>{answer}</dt>
              <dd>{size}</dd>
            </div>
          ))}
        </dl>
      </aside>
    </div>
  )
}

/** After a wrong answer: why it is not that one, where the question says; else to count again. */
const wrongLine = (choice: Choice, picked: number) =>
  choice.wrong?.[picked] ?? 'Not that one. Count again.'
