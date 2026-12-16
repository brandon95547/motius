/*
 * Every recording the app plays, and the lines said outside any lesson. The
 * admin page's Voices tab lists them all.
 */

/** The guide's line, said the first time a run's hand moves partway through a challenge. */
export const GUIDE_HAND_MOVES = 'take-notice-of-the-hand.webm'

/** Which hand is which (`HandsReminder`): its words, read aloud. */
export const HANDS_REMINDER = {
  file: 'which-hand-is-which.webm',
  words:
    'Blue is your left hand, green your right. The number on each bar is the finger that plays it.',
} as const

/**
 * Every recording, by its place among the recordings (`narration/<name>.webm`,
 * `guide/<name>.webm`, in `src/assets/`), and the address the build serves it
 * at. The build names each file by its hash alone, so no address carries the
 * recording's own name and a new take is never answered from a cache (the
 * user, 2026-12-01). The place is the recording's name everywhere else: in a
 * lesson, and in the words typed for it.
 */
const ADDRESSES = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('../assets/{narration,guide}/*.webm', {
      eager: true,
      query: '?url',
      import: 'default',
    }),
  ).map(([path, url]) => [path.replace('../assets/', ''), url]),
)

export const RECORDINGS = Object.keys(ADDRESSES).sort()

/** Where a recording is served, by its place: `narration/half-steps.webm`. */
export const recordingUrl = (place: string): string | undefined => ADDRESSES[place]
