import { create } from 'zustand'

/**
 * Whether a finished lesson's results are put away. They open when a run
 * ends; closed, they stay closed until the next run ends, or until the
 * lesson's introduction opens them again (See results).
 */
export const useResultsStore = create<{
  closed: boolean
  /**
   * The section to go on to, once every lesson of the one before it is played:
   * its card beckons for a moment on its category's page (the user, 2026-12-07).
   */
  nextUp: string | null
}>(() => ({ closed: false, nextUp: null }))

export const resultsActions = {
  close: () => useResultsStore.setState({ closed: true }),
  open: () => useResultsStore.setState({ closed: false }),
  pointTo: (section: string | null) => useResultsStore.setState({ nextUp: section }),
}
