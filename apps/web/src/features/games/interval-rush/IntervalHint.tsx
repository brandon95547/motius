import { pitchName } from '@motius/shared'
import { Button } from '@/ui/Button'
import { Dialog } from '@/ui/Dialog'
import { SIZES, whiteKeysUp, type Challenge } from './engine'

const COUNTS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'] as const

/**
 * What the interval is, the white keys it counts from the lit key, and the key
 * to play, as one message (the user's pick of wording, 2026-12-02): "A 5th is
 * five white keys, counting the lit G as one: G, A, B, C, D."
 */
function whatItIs({ size, lit }: Challenge): string {
  const from = pitchName(lit)
  if (size === 0) return 'A unison is the same key.'
  if (size === SIZES.length - 1) {
    return `An octave is eight white keys, counting the lit ${from} as one, to the next ${from}.`
  }
  const letters = COUNTS.slice(0, size + 1).map((_, index) => pitchName(whiteKeysUp(lit, index)))
  return `A ${SIZES[size]} is ${COUNTS[size]} white keys, counting the lit ${from} as one: ${letters.join(', ')}.`
}

/** The key to play, in the same message. */
function whatToPlay({ size, lit, target }: Challenge): string {
  if (size === 0) return `Play the lit ${pitchName(lit)} again.`
  if (size === SIZES.length - 1) return `Play that ${pitchName(target)}, the gold key.`
  return `Play ${pitchName(target)}, the gold key.`
}

/**
 * The hint once one challenge has landed twice (the user, 2026-12-02), in
 * large text. Closed, the game goes on with that challenge dropping again.
 */
export function IntervalHint({
  challenge,
  onClose,
}: {
  challenge: Challenge
  onClose: () => void
}) {
  return (
    <Dialog
      open
      onClose={onClose}
      eyebrow="Hint"
      title={SIZES[challenge.size]!}
      size="notice"
      footer={
        <Button className="ml-auto" onClick={onClose}>
          Try again
        </Button>
      }
    >
      <p className="interval-hint">
        {whatItIs(challenge)} <strong>{whatToPlay(challenge)}</strong>
      </p>
    </Dialog>
  )
}
