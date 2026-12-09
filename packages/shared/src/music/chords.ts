/**
 * The kinds of key and chord a fingering system gives fingers for: a key is
 * major or minor, and a chord is played as a triad, in its four-note form
 * (the triad with its octave added) or as a seventh.
 */

export type KeyMode = 'major' | 'minor'

export type ChordKind = 'triad' | 'four-note' | 'seventh'
