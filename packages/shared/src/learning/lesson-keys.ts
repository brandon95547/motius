/*
 * The keys the lessons are written on: their letters, middle C, and the
 * five-finger position over the white keys. Shared by every lesson's builder.
 */

export const MIDDLE_C = 60

/** The C below middle C: the left hand's C position puts finger 5 on it. */
export const LOW_C = MIDDLE_C - 12

/** An interval's name by how many letters it spans, both notes counted: 3 is a `3rd`. */
export const INTERVAL_NAMES = [
  '',
  'unison',
  '2nd',
  '3rd',
  '4th',
  '5th',
  '6th',
  '7th',
  'octave',
] as const

/** A white key's letter, by its pitch class. */
export const LETTER_OF: Readonly<Record<number, string>> = {
  0: 'C',
  2: 'D',
  4: 'E',
  5: 'F',
  7: 'G',
  9: 'A',
  11: 'B',
}

/** The white keys from one to another, both counted, in that order. */
export function whiteKeysBetween(from: number, to: number): number[] {
  const way = to < from ? -1 : 1
  const keys: number[] = []
  for (let note = from; note !== to + way; note += way)
    if (LETTER_OF[note % 12] !== undefined) keys.push(note)
  return keys
}

const COUNTS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'] as const

/** The interval from one white key to another, counted out: `C, D, E: three letters, a 3rd`. */
export function countedOut(from: number, to: number): string {
  const letters = whiteKeysBetween(from, to).map((note) => LETTER_OF[note % 12]!)
  const name = INTERVAL_NAMES[letters.length]!
  const noun = letters.length === 1 ? 'letter' : 'letters'
  const article = name === 'octave' ? 'an' : 'a'
  return `${letters.join(', ')}: ${COUNTS[letters.length]} ${noun}, ${article} ${name}`
}

/** White keys up from a white key, as many as asked for. */
export function whiteKeysUp(from: number, count: number): number[] {
  const keys: number[] = []
  for (let note = from; keys.length < count; note++)
    if (LETTER_OF[note % 12] !== undefined) keys.push(note)
  return keys
}

/**
 * A walk from one key over the white keys beside it, a finger to a key: the
 * five-finger position on that key (the fingering guide's ground rule 3). The
 * thumb is on `thumb`; each white key away from it is the next finger.
 */
export function positionFinger(note: number, thumb: number): number {
  const whitesBetween = whiteKeysUp(Math.min(note, thumb), 64).indexOf(Math.max(note, thumb))
  return whitesBetween + 1
}
