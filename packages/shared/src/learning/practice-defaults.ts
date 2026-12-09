import type { NoteRange } from '../domain/device-schemas.js'

/*
 * What the stage assumes before anything is plugged in or chosen: the keys an
 * exercise may use, and the tempo it opens on.
 */

/**
 * The keys an exercise may use, unless it is told about a bigger keyboard: a
 * 61-key instrument, C2 to C7, which is also the default view.
 */
export const DEFAULT_PLAYABLE_RANGE: NoteRange = { low: 36, high: 96 }

/** The tempo the stage opens on, before a lesson or a song sets its own. */
export const DEFAULT_PRACTICE_BPM = 72
