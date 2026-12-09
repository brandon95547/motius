import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { IntervalHint } from '@/features/games/interval-rush/IntervalHint'
import { whiteKeysUp } from '@/features/games/interval-rush/engine'

const G4 = 67
const say = (size: number) => {
  render(
    <IntervalHint
      challenge={{ size, lit: G4, target: whiteKeysUp(G4, size) }}
      onClose={() => {}}
    />,
  )
  return screen.getByRole('dialog').querySelector('.interval-hint')?.textContent
}

afterEach(cleanup)

describe('The Interval Rush hint', () => {
  it('says what the interval is and the key to play, as one message', () => {
    expect(say(4)).toBe(
      'A 5th is five white keys, counting the lit G as one: G, A, B, C, D. Play D, the gold key.',
    )
  })

  it('says a unison and an octave in their own words', () => {
    expect(say(0)).toBe('A unison is the same key. Play the lit G again.')
    cleanup()
    expect(say(7)).toBe(
      'An octave is eight white keys, counting the lit G as one, to the next G. Play that G, the gold key.',
    )
  })
})
