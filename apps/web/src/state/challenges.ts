import * as React from 'react'
import { create } from 'zustand'
import { challengeAt, handMovesAt, type ChallengeAt } from '@motius/shared'
import { hushGuide, sayGuide } from '@/audio/guide-voice'
import { GUIDE_HAND_MOVES } from '@/lib/recordings'
import { useFallingStore } from './falling-store'
import { useLearningStore } from './learning-store'

/**
 * A lesson played in challenges (`ExerciseStep.challenge`): when its run
 * reaches a challenge's first step, a dialog says what to play, and the
 * falling notes hold until Begin. Only in Lesson mode, where the run waits for
 * the key: Listen plays it, and Practice keeps time. Each shows by itself once
 * a run.
 *
 * Asked for again: during a run, the lesson's info button opens the challenge
 * the player is on, with the lesson's introduction a click from it, as it does
 * a crossing's tip (`openLessonAbout`; the user, 2026-11-28). Every lesson
 * played in challenges has this, by having `ExerciseStep.challenge`.
 */
interface ChallengesState {
  /** The challenge last begun, by its run and step, so it does not show again in that run. */
  readonly begun: string | null
  /** A challenge opened again from the info button, by its step, if one is open. */
  readonly asked: number | null
}

export const useChallenges = create<ChallengesState>(() => ({ begun: null, asked: null }))

/** This run's step, as the key a begun challenge is remembered by. */
const stepKey = (startedAt: number | null, step: number) => `${startedAt}:${step}`

/** The step whose challenge the run is waiting to begin; null where none is. */
function dueStep(
  { session, exercise, topic, mode }: ReturnType<typeof useLearningStore.getState>,
  begun: string | null,
): number | null {
  if (topic !== 'lesson' || mode !== 'learn' || session.status !== 'running') return null
  if (begun === stepKey(session.startedAt, session.stepIndex)) return null
  return exercise?.steps[session.stepIndex]?.challenge ? session.stepIndex : null
}

/** Whether a challenge's dialog is up, to be begun or read again: the falling notes hold for it. */
export function challengeWaiting(): boolean {
  const { begun, asked } = useChallenges.getState()
  const learning = useLearningStore.getState()
  if (asked !== null && learning.session.status === 'running') return true
  return dueStep(learning, begun) !== null
}

/**
 * The challenge on screen, numbered among the lesson's: the one the run is
 * waiting to begin, or one asked for again; null where there is neither.
 */
export function useChallenge(): { challenge: ChallengeAt | null; asked: boolean } {
  const begun = useChallenges((state) => state.begun)
  const asked = useChallenges((state) => state.asked)
  const due = useLearningStore((state) => dueStep(state, begun))
  // Only while the run it was asked in is going.
  const running = useLearningStore((state) => state.session.status === 'running')
  const exercise = useLearningStore((state) => state.exercise)
  const step = due ?? (running ? asked : null)
  return {
    challenge: step === null ? null : challengeAt(exercise, step),
    asked: due === null && step !== null,
  }
}

/** The step of the challenge the run is in; null before the first, or with none to show. */
export function reachedChallengeStep(): number | null {
  const { session, exercise, topic, mode } = useLearningStore.getState()
  if (topic !== 'lesson' || mode !== 'learn' || session.status !== 'running') return null
  for (let step = session.stepIndex; step >= 0; step--)
    if (exercise?.steps[step]?.challenge) return step
  return null
}

/**
 * Back to an earlier challenge, from its dot (the user, 2026-12-06): the run
 * goes on from its first step, the score counted again from there as after a
 * drag through the music, and its dialog comes up to be begun.
 */
export function goToChallenge(step: number) {
  useChallenges.setState({ asked: null })
  useLearningStore.getState().seekStep(step)
  useFallingStore.getState().sendTo(step)
}

/** Open a challenge again, from the info button. */
export const askChallenge = (step: number) => useChallenges.setState({ asked: step })

/**
 * The challenge closed: one read again just goes; one waiting is begun, and
 * the falling notes go on to its first key.
 */
export function closeChallenge() {
  const { session } = useLearningStore.getState()
  if (useChallenges.getState().asked !== null) useChallenges.setState({ asked: null })
  else useChallenges.setState({ begun: stepKey(session.startedAt, session.stepIndex) })
}

/**
 * The guide says to move the hand the first time a run reaches new keys
 * partway through a challenge, and not again that run (the user, 2026-11-29).
 * A challenge's first step has its dialog to say so. Quiet once the run stops, or the lesson closes.
 */
export function useGuideWhereHandsMove() {
  React.useEffect(() => {
    // The run it was said in, by when it started.
    let saidIn: number | null = null
    const stop = useLearningStore.subscribe((state, before) => {
      const { session, exercise, topic, mode } = state
      if (topic !== 'lesson' || mode !== 'learn' || session.status !== 'running') {
        if (before.session.status === 'running') hushGuide()
        return
      }
      if (session.stepIndex === before.session.stepIndex) return
      if (exercise?.steps[session.stepIndex]?.challenge) return
      if (saidIn === session.startedAt || !handMovesAt(exercise, session.stepIndex)) return
      saidIn = session.startedAt
      void sayGuide(GUIDE_HAND_MOVES)
    })
    return () => {
      stop()
      hushGuide()
    }
  }, [])
}
