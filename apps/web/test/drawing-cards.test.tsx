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

  it('draws a crossing with its black keys, each group of them whole: E to F', () => {
    const { container } = render(
      <DrawingCards
        drawings={[
          {
            label: 'Finger 3 over',
            keys: [],
            played: [],
            hand: 'left',
            crossing: {
              hand: 'left',
              kind: 'finger-over',
              direction: 'up',
              finger: 3,
              keys: ['C', 'D', 'E', 'F'],
              fingers: [
                { finger: 1, key: 2 },
                { finger: 2, key: 1 },
                { finger: 3, key: 0 },
              ],
              to: 3,
            },
          },
        ]}
      />,
    )
    const letters = [...container.querySelectorAll('.key-row__letter')]
    expect(letters.map((letter) => letter.textContent).join('')).toBe('CDEFGAB')
    expect(container.querySelectorAll('.key-row__black')).toHaveLength(5)
    // The arrow runs over the keys, above them.
    expect(container.querySelector('.key-row__moved path')).not.toBeNull()
  })
})
