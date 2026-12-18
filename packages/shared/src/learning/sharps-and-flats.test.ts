import { describe, expect, it } from 'vitest'
import { asksOnStage } from './exercise.js'
import { INTERVAL_ABOUT } from './interval-lessons.js'
import { buildLessonExercise } from './lesson-builders.js'

const range = { low: 36, high: 96 }

describe('Sharps and flats', () => {
  const lesson = buildLessonExercise('sharps-and-flats', { range })
  const asked = lesson.steps.map((step) => step.choice!)
  const challenges = lesson.steps.flatMap((step, at) =>
    step.challenge ? [[at, step.challenge] as const] : [],
  )
  const rightOf = (at: number) => asked[at]!.options[asked[at]!.answer]

  it('asks in four challenges: sharps, flats, two names, then other octaves', () => {
    expect(asksOnStage(lesson)).toBe(true)
    expect(challenges.map(([at]) => at)).toEqual([0, 5, 10, 16])
    expect(lesson.steps).toHaveLength(22)
    expect(challenges.map(([, challenge]) => challenge.tags)).toEqual([
      ['Sharps'],
      ['Flats'],
      ['Two names'],
      ['Sharps', 'Flats'],
    ])
  })

  it("reads the first three challenges aloud, the user's recordings", () => {
    expect(challenges.map(([, challenge]) => challenge.narration)).toEqual([
      'sharps-challenge-1.webm',
      'sharps-challenge-2.webm',
      'sharps-challenge-3.webm',
      undefined,
    ])
  })

  it('marks one black key, unnamed until it is answered', () => {
    const first = asked[0]!
    expect(lesson.steps[0]!.ask).toBe('Name this key as a sharp.')
    // F♯ above middle C.
    expect(first.keys).toEqual([66])
    expect(first.names).toEqual({})
    expect(rightOf(0)).toBe('F♯')
    expect(first.counts).toEqual({ 66: 'F♯' })
    expect(first.says).toBe('F♯: F raised a half step.')
    expect(first.wrong![0]).toBe('This key is just right of F, so it is F♯.')
    expect(asked[5]!.options).toEqual(['D♭', 'E♭', 'G♭', 'A♭', 'B♭'])
    expect(asked[5]!.wrong![0]).toBe('This key is just left of B, so it is B♭.')
  })

  it('asks a key named one way for its other name', () => {
    const at = 10
    expect(lesson.steps[at]!.ask).toBe('This key is F♯. What is its flat name?')
    expect(asked[at]!.names).toEqual({ 66: 'F♯' })
    expect(rightOf(at)).toBe('G♭')
    expect(asked[at]!.says).toBe(
      'F♯ and G♭ are the same key: F raised a half step, or G lowered a half step.',
    )
  })

  it('draws each key moved from the white key beside it', () => {
    // The Two names challenge: the black key between F and G, by both its names.
    const intro = challenges[2]![1].drawings!
    expect(intro.map((drawing) => drawing.label)).toEqual([
      'F♯: F raised a half step',
      'G♭: G lowered a half step',
    ])
    // E, F, G, A: the black key after F, the arrow from F, then from G.
    expect(intro[0]!.keys).toEqual(['E', 'F', 'G', 'A'])
    expect(intro[0]!.played).toEqual([])
    expect(intro[0]!.blacks).toEqual([{ after: 1, name: 'F♯' }])
    expect(intro[0]!.moved).toEqual({ from: 1, to: 1.5 })
    expect(intro[1]!.moved).toEqual({ from: 2, to: 1.5 })
  })

  it('introduces the two names in words, and F♯ and G♭ drawn as one key', () => {
    const about = INTERVAL_ABOUT['sharps-and-flats']
    expect(about.objective).toMatch(/So every black key has two names\.$/)
    expect(about.drawings!.map((drawing) => drawing.label)).toEqual([
      'F♯: F raised a half step',
      'G♭: G lowered a half step',
    ])
  })

  it('leaves out keys off the keyboard', () => {
    const small = buildLessonExercise('sharps-and-flats', { range: { low: 48, high: 72 } })
    expect(small.steps.length).toBeLessThan(lesson.steps.length)
    expect(small.steps.every((step) => step.choice!.keys[0]! >= 48)).toBe(true)
  })
})
