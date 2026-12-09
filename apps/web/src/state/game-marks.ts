import { create } from 'zustand'
import type { KeyAnnotation } from './learning-types'

/**
 * The keys a Training Camp game lights: the key each falling interval is
 * counted from, and the key a missed one asked for. While a game has any, the
 * keyboard shows these in place of a lesson's (`key-annotations.ts`); the game
 * clears them when it closes.
 */
interface GameMarksState {
  marks: Readonly<Record<number, KeyAnnotation>>
  set: (marks: Readonly<Record<number, KeyAnnotation>>) => void
}

export const useGameMarks = create<GameMarksState>((set) => ({
  marks: {},
  set: (marks) => set({ marks }),
}))
