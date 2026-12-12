import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { boldedPhrases } from '@/features/areas/bolded'
import { emphasized } from '@/features/areas/ChallengeDialog'

/** What a challenge's sentence puts in bold. */
const bold = (text: string, tags: readonly string[] = []) =>
  [...render(<p>{emphasized(text, tags)}</p>).container.querySelectorAll('strong')].map(
    (each) => each.textContent,
  )

describe("a challenge's words", () => {
  it('bolds each key by its whole name, sharp or flat and all', () => {
    expect(bold('C to G♯ is a half step larger than C to G.')).toEqual(['C', 'G♯', 'C', 'G'])
    expect(bold('D to A♭ is a half step smaller than D to A.')).toEqual(['D', 'A♭', 'D', 'A'])
  })

  it('leaves the word "A" alone, which is no key (the user, 2026-12-07)', () => {
    expect(bold('A unison is never diminished.')).toEqual([])
    expect(bold('A half step above it is a minor 6th.', ['6th'])).toEqual(['6th'])
    // A key, where nothing follows it but "to".
    expect(bold('A to C is a 3rd.', ['3rd'])).toEqual(['A', 'C', '3rd'])
  })
})

describe("an objective's words", () => {
  it('bolds each phrase once, where it first comes, and keeps the sentence whole', () => {
    const text = 'A whole step is two half steps. C to E is two whole steps.'
    const { container } = render(<p>{boldedPhrases(text, ['whole step', 'C to E'])}</p>)
    expect([...container.querySelectorAll('strong')].map((each) => each.textContent)).toEqual([
      'whole step',
      'C to E',
    ])
    expect(container.textContent).toBe(text)
  })

  it('is plain where nothing is to be bold', () => {
    const { container } = render(<p>{boldedPhrases('Count each key.')}</p>)
    expect(container.innerHTML).toBe('<p>Count each key.</p>')
  })
})
