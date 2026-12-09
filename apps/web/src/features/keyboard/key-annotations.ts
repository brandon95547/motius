import { useGameMarks } from '@/state/game-marks'
import { useLearningStore, type KeyAnnotation } from '@/state/learning-store'

/** Whether a game is lighting the keys, in place of the lesson's marks. */
const useGameLit = () => useGameMarks((state) => Object.keys(state.marks).length > 0)

/**
 * What the keys are marked with — one choice, made here for every part of the
 * keyboard that shows it (the keys, the finger badges, the announcement): a
 * game's while one lights them, a song's markings in Songs, the exercise's
 * everywhere else.
 */
export function useKeyAnnotations(): Readonly<Record<number, KeyAnnotation>> {
  const game = useGameMarks((state) => state.marks)
  const lesson = useLearningStore((state) =>
    state.topic === 'songs' ? state.songAnnotations : state.annotations,
  )
  return Object.keys(game).length > 0 ? game : lesson
}

/**
 * One key's marking. One subscription per key, to that key's own entry: a note
 * event rebuilds the map but leaves every other entry referentially identical,
 * so only the keys that actually changed re-render.
 */
export function useKeyAnnotation(note: number): KeyAnnotation | undefined {
  const lit = useGameLit()
  const game = useGameMarks((state) => state.marks[note])
  const lesson = useLearningStore((state) =>
    state.topic === 'songs' ? state.songAnnotations[note] : state.annotations[note],
  )
  return lit ? game : lesson
}
