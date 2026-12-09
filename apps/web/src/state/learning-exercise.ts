import {
  LESSON_BPM,
  accuracy,
  DEFAULT_FINGERING_SYSTEM,
  isFingeringSystemId,
  lessonExercise,
  lessonsLoaded,
  loadLessons,
  tempo,
  type Exercise,
  type FingeringSystemId,
  type NoteRange,
  type SessionState,
} from '@motius/shared'
import type { Chosen, LearningTopic } from './learning-types'

/**
 * The exercise up: a lesson's, once its section has loaded (`loadFor`); none
 * for songs, which play their own, or for a lesson not written yet.
 */
export function buildExercise(
  topic: LearningTopic,
  specs: Chosen,
  fingering: FingeringSystemId,
  range: NoteRange,
): Exercise | null {
  if (topic !== 'lesson' || !specs.lesson) return null
  return lessonExercise(specs.lesson, { fingering, range })
}

/** What the exercise as set needs fetched first, its lesson's section, or null. */
export function loadFor(topic: LearningTopic, specs: Chosen): Promise<void> | null {
  if (topic !== 'lesson') return null
  return specs.lesson && !lessonsLoaded(specs.lesson) ? loadLessons(specs.lesson) : null
}

export const FINGERING_SYSTEM_KEY = 'motius.fingering.system'

export function loadFingeringSystem(): FingeringSystemId {
  try {
    const stored = window.localStorage.getItem(FINGERING_SYSTEM_KEY)
    // A system this version does not have — saved by a later one — is the default.
    return isFingeringSystemId(stored) ? stored : DEFAULT_FINGERING_SYSTEM
  } catch {
    return DEFAULT_FINGERING_SYSTEM
  }
}

export function clampBpm(bpm: number): number {
  return Math.min(LESSON_BPM.max, Math.max(LESSON_BPM.min, Math.round(bpm)))
}

const AUTO_TEMPO_STEP = 4

export function nextTargetBpm(
  target: number,
  session: SessionState,
  exercise: Exercise | null,
): number {
  const score = accuracy(session)
  const measured = tempo(session, exercise)
  if (score >= 0.95 && measured !== null && measured >= target * 0.95) {
    return clampBpm(target + AUTO_TEMPO_STEP)
  }
  if (score < 0.85) return clampBpm(target - AUTO_TEMPO_STEP)
  return target
}
