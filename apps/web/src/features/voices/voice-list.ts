import {
  challengeAt,
  CROSSING_SAID,
  LESSON_EXERCISES,
  lessonAbout,
  lessonExercise,
  loadLessons,
} from '@motius/shared'
import { GUIDE_HAND_MOVES, HANDS_REMINDER, RECORDINGS } from '@/lib/recordings'

/** Where a recording is heard, in the order the Voices tab lists them. */
export const VOICE_GROUPS = [
  'Lesson objectives',
  'Challenges and dialogs',
  'Guide',
  'Not used',
] as const
export type VoiceGroup = (typeof VOICE_GROUPS)[number]

export interface Voice {
  /** Its place among the recordings: `narration/<name>.webm`. */
  readonly file: string
  readonly group: VoiceGroup
  /** What plays it: a lesson, a challenge, a dialog. Empty when nothing does. */
  readonly usedBy: readonly string[]
  /** Its words where the app already holds them, as it shows them; null where they are to be typed. */
  readonly words: string | null
}

/**
 * Every recording, what plays it, and its words where a lesson or a dialog
 * holds them. Every lesson section is fetched for it: only the admin page asks.
 */
export async function listVoices(): Promise<Voice[]> {
  await Promise.all(LESSON_EXERCISES.map(loadLessons))
  const uses = new Map<string, { group: VoiceGroup; usedBy: string[]; words: string | null }>()
  const heardAt = (file: string, group: VoiceGroup, usedBy: string, words: string | null) => {
    const known = uses.get(file)
    if (known) known.usedBy.push(usedBy)
    else uses.set(file, { group, usedBy: [usedBy], words })
  }

  for (const id of LESSON_EXERCISES) {
    const about = lessonAbout(id)
    const exercise = lessonExercise(id)
    const title = exercise?.title ?? id
    if (about?.narration)
      heardAt(`narration/${about.narration}`, 'Lesson objectives', title, about.objective)
    exercise?.steps.forEach((_, at) => {
      const challenge = challengeAt(exercise, at)
      if (challenge?.narration)
        heardAt(
          `narration/${challenge.narration}`,
          'Challenges and dialogs',
          `${title}, challenge ${challenge.number}`,
          challenge.text,
        )
    })
  }
  heardAt(
    `narration/${HANDS_REMINDER.file}`,
    'Challenges and dialogs',
    'Which hand is which',
    HANDS_REMINDER.words,
  )
  heardAt(
    `guide/${GUIDE_HAND_MOVES}`,
    'Guide',
    'The first time a run’s hand moves in a challenge',
    null,
  )

  // A crossing's words name no key, so they are kept for any lesson to use:
  // known even where no lesson uses them yet.
  for (const { text, narration } of Object.values(CROSSING_SAID)) {
    const file = `narration/${narration}`
    if (!uses.has(file)) uses.set(file, { group: 'Not used', usedBy: [], words: text })
  }

  return RECORDINGS.map((file) => {
    const used = uses.get(file)
    return used ? { file, ...used } : { file, group: 'Not used' as const, usedBy: [], words: null }
  })
}
