import * as React from 'react'
import { RotateCcw } from 'lucide-react'
import { directionAsked } from '@motius/shared'
import { useAudio } from '@/audio/AudioProvider'
import { stopSoundEffect } from '@/audio/sound-effects'
import { Button } from '@/ui/Button'
import { keyboardActions } from '@/state/keyboard-store'
import { useLearningStore } from '@/state/learning-store'
import { HigherOrLower } from './HigherOrLower'
import { useMissCue } from './use-miss-cue'

/** A breath before a question, so the answer just played has died away. */
const BEFORE_MS = 500

/**
 * A longer breath after a question answered on a card that sounds a right
 * answer (`HigherOrLower`), so the cue is heard before the next question; what
 * is left of it fades as the next question's first note sounds.
 */
const AFTER_RIGHT_MS = 1200

/** An even mezzo-forte, as a demonstration plays: the question is the notes, not how they are played. */
const VELOCITY = 80

/**
 * A question a lesson asks by ear (`ExerciseStep.prompt`): as each such step
 * comes up in a run, the app plays its notes a beat apart, at the lesson's
 * tempo, and only then takes an answer. Hear it again plays them once more.
 * Steps that share one prompt are one question, answered a note a step.
 *
 * The notes are not sent to the run: they are the question, and the keys are
 * for the answer. In Lesson mode each lights on the keys as it plays, as a
 * demonstration's do, so the student sees where a sound lies and has to
 * remember it; Practice leaves the ear alone with it. A question of which way
 * (`HigherOrLower`) never lights them: the key would be the answer. What to do is written large in
 * the middle of the stage: Listen while it plays, then the step's `ask`. A
 * question only of which way, higher or lower, is asked on a card instead
 * (`HigherOrLower`). Its own module, loaded the first time a lesson with
 * questions opens (`Workspace`).
 */
export function StepPrompt() {
  const audio = useAudio()
  const step = useLearningStore((state) =>
    state.session.status === 'running' ? state.exercise?.steps[state.session.stepIndex] : undefined,
  )
  const prompt = step?.prompt
  const runs = useLearningStore((state) => state.runs)
  const prompting = useLearningStore((state) => state.prompting)
  // Which note of the question is sounding, for a card that draws them.
  const [sounding, setSounding] = React.useState<number | null>(null)
  const timers = React.useRef<number[]>([])
  // The keys lit for the question, let go when it stops.
  const lit = React.useRef(new Set<number>())
  const audioRef = React.useRef(audio)
  audioRef.current = audio

  const quiet = React.useCallback(() => {
    for (const timer of timers.current) window.clearTimeout(timer)
    timers.current = []
    for (const note of lit.current) keyboardActions.noteOff(note)
    lit.current.clear()
    audioRef.current.stopPlayed()
    setSounding(null)
    useLearningStore.getState().setPrompting(false)
  }, [])

  const ask = React.useCallback(
    (notes: readonly number[], before = BEFORE_MS) => {
      quiet()
      const beat = 60_000 / Math.max(1, useLearningStore.getState().targetBpm)
      const held = beat * 0.9
      const state = useLearningStore.getState()
      const shown =
        state.mode === 'learn' && !directionAsked(state.exercise?.steps[state.session.stepIndex])
      state.setPrompting(true)
      notes.forEach((note, index) => {
        const after = before + index * beat
        timers.current.push(
          window.setTimeout(() => {
            if (index === 0) stopSoundEffect('rightAnswer')
            setSounding(index)
          }, after),
        )
        if (shown) {
          timers.current.push(
            window.setTimeout(() => {
              lit.current.add(note)
              keyboardActions.noteOn(note, VELOCITY, 'pointer')
            }, after),
            window.setTimeout(() => {
              lit.current.delete(note)
              keyboardActions.noteOff(note)
            }, after + held),
          )
        }
        // Kept by the audio clock where there is one; by the page where there is not yet.
        if (audioRef.current.play(note, VELOCITY, after, held)) return
        timers.current.push(
          window.setTimeout(() => {
            audioRef.current.noteOn(note, VELOCITY)
            timers.current.push(window.setTimeout(() => audioRef.current.noteOff(note), held))
          }, after),
        )
      })
      timers.current.push(
        window.setTimeout(
          () => {
            setSounding(null)
            useLearningStore.getState().setPrompting(false)
          },
          before + notes.length * beat,
        ),
      )
    },
    [quiet],
  )

  // Each question as it comes up, and again from the first in a new run. Steps
  // that share one prompt are one question, a tune played back a note a step:
  // it is asked as the first of them comes up, not again at each.
  // A question of which way that follows one in the same run follows a right
  // answer, and its cue.
  const asked = React.useRef<{ prompt: readonly number[]; runs: number } | null>(null)
  const direction = directionAsked(step) !== null
  // A wrong key, or a wrong side, sounds the miss cue.
  useMissCue(Boolean(prompt))
  React.useEffect(() => {
    if (!prompt) {
      asked.current = null
      return
    }
    if (asked.current?.prompt === prompt && asked.current.runs === runs) return
    const answered = direction && asked.current?.runs === runs
    asked.current = { prompt, runs }
    ask(prompt, answered ? AFTER_RIGHT_MS : BEFORE_MS)
  }, [prompt, runs, ask, direction])
  // Gone, it stops, and forgets what it asked: back, it asks again.
  React.useEffect(
    () => () => {
      asked.current = null
      quiet()
    },
    [quiet],
  )

  if (!prompt) return null
  if (direction)
    return (
      <HigherOrLower
        step={step}
        sounding={sounding}
        prompting={prompting}
        onHearAgain={() => ask(prompt)}
      />
    )
  return (
    <>
      {/* What to do now, large in the middle of a stage with no music on it:
          listen while the question plays, then the step's own few words. */}
      <p className="step-prompt__say" role="status">
        {prompting ? 'Listen' : step.ask}
      </p>
      <div className="step-prompt">
        <Button
          variant="inverse"
          size="sm"
          startIcon={<RotateCcw />}
          disabled={prompting}
          onClick={() => ask(prompt)}
        >
          Hear it again
        </Button>
      </div>
    </>
  )
}
