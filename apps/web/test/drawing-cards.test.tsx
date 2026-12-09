import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { lessonAbout, loadLessons } from '@motius/shared'
import { DrawingCards } from '@/features/areas/DrawingCards'

afterEach(cleanup)

describe('keys drawn on a card', () => {
  it('lights a black key and writes its name on it: C to G♭', async () => {
    await loadLessons('same-key-new-name')
    const [, diminished] = lessonAbout('same-key-new-name')!.drawings!
    const { container } = render(<DrawingCards drawings={[diminished!]} />)
    const lit = container.querySelectorAll('.key-row__black[data-lit="true"]')
    expect(lit).toHaveLength(1)
    expect(container.querySelector('.key-row__letter--black')!.textContent).toBe('G♭')
    // C lit; D, E, F counted between, and G, the key it was lowered from.
    expect(container.querySelectorAll('.key-row__white[data-lit="true"]')).toHaveLength(1)
    expect(container.querySelectorAll('.key-row__letter[data-counted="true"]')).toHaveLength(4)
  })

  it('draws an arrow from the key moved from, the keys either side named faintly: F to F♯', async () => {
    await loadLessons('sharps-and-flats')
    const [sharp] = lessonAbout('sharps-and-flats')!.drawings!
    const { container } = render(<DrawingCards drawings={[sharp!]} />)
    expect(container.querySelector('.key-row__moved path')).not.toBeNull()
    expect(container.querySelector('.key-row__moved polygon')).not.toBeNull()
    const faint = container.querySelectorAll('.key-row__letter[data-counted="true"]')
    expect([...faint].map((letter) => letter.textContent)).toEqual(['F', 'G'])
    expect(container.querySelector('.key-row__letter--black')!.textContent).toBe('F♯')
  })
})
