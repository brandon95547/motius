import { create } from 'zustand'

/**
 * Play pressed from somewhere other than the bar: the stage's Start card
 * (`ReadyToStart`). What Play does in each mode is the bar's alone
 * (`PlayControls`), which listens here and does it, so a second Start never
 * carries a second copy of it.
 */
export const usePlayRequest = create<{ readonly asked: number }>(() => ({ asked: 0 }))

/** Ask the bar's Play to do what it would do if pressed. */
export function requestPlay() {
  usePlayRequest.setState((state) => ({ asked: state.asked + 1 }))
}
