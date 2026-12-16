/**
 * Places that moved, by the start of their address: the old Practice page is
 * Training Camp, and Intervals' first lessons, by ear, are Playing by Ear's
 * (the user, 2026-12-16). Each pair is whole steps of the address, old then new.
 */
const MOVED: readonly (readonly [string, string])[] = [
  ['practice', 'training-camp'],
  ['scales-intervals-and-keys/intervals/hearing-direction', 'playing-by-ear/hearing-direction'],
]

/**
 * Where an address without its `#/` is now: a moved one at its new place, any
 * other as it is. Runs saved under an old address count where it leads.
 */
export function movedTo(address: string): string {
  for (const [from, to] of MOVED)
    if (address === from || address.startsWith(`${from}/`)) return to + address.slice(from.length)
  return address
}
