import { useMetronome } from '@/audio/use-metronome'
import { useLearningStore } from '@/state/learning-store'

/**
 * Runs the metronome the stage's bar sets, wherever its buttons happen to be.
 * A lesson's run ends on its own sound (`LessonFanfare`).
 */
export function PlayEngine() {
  const metronome = useLearningStore((state) => state.metronome)
  const bpm = useLearningStore((state) => state.targetBpm)
  // The bar the click accents is the exercise's own, where it states one.
  const beatsPerBar = useLearningStore((state) => state.exercise?.meter?.beats ?? 4)
  const pulseEpoch = useLearningStore((state) => state.pulseEpoch)
  useMetronome(metronome, bpm, beatsPerBar, pulseEpoch)
  return null
}
