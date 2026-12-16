import { describe, expect, it } from 'vitest'
import { INTERVAL_ABOUT } from './interval-lessons.js'
import { buildLessonExercise } from './lesson-builders.js'

const range = { low: 36, high: 96 }

describe('The C major scale', () => {
  const lesson = buildLessonExercise('c-major-scale', { range })
  const played = (hand: string) => lesson.steps.filter((step) => step.fingers[0]!.hand === hand)

  it('plays C to C on the white keys, each hand up and back down', () => {
    expect(played('right').map((step) => step.notes[0])).toEqual([
      60, 62, 64, 65, 67, 69, 71, 72, 71, 69, 67, 65, 64, 62, 60,
    ])
    expect(played('left').map((step) => step.notes[0])).toEqual([
      48, 50, 52, 53, 55, 57, 59, 60, 59, 57, 55, 53, 52, 50, 48,
    ])
    expect(lesson.steps.map((step) => step.label).slice(0, 8)).toEqual([
      'C',
      'D',
      'E',
      'F',
      'G',
      'A',
      'B',
      'C',
    ])
    expect(lesson.rootPitchClass).toBe(0)
    expect(lesson.keyFifths).toBe(0)
  })

  it('fingers it as C major, each key keeping its finger on the way down', () => {
    expect(played('right').map((step) => step.fingers[0]!.finger)).toEqual([
      1, 2, 3, 1, 2, 3, 4, 5, 4, 3, 2, 1, 3, 2, 1,
    ])
    expect(played('left').map((step) => step.fingers[0]!.finger)).toEqual([
      5, 4, 3, 2, 1, 3, 2, 1, 2, 3, 1, 2, 3, 4, 5,
    ])
  })

  it('is played in challenges where each hand starts and where it crosses', () => {
    const starts = lesson.steps.flatMap((step, at) => (step.challenge ? [at] : []))
    expect(starts).toEqual([0, 3, 12, 15, 20, 25])
    expect(lesson.steps[0]!.challenge!.text).toContain('thumb on middle C')
    expect(lesson.steps[3]!.challenge!.text).toContain('thumb under your fingers to play F')
    expect(lesson.steps[15]!.challenge!.text).toContain('left hand')
  })

  it('introduces the scale by its root, drawn C to C', () => {
    const about = INTERVAL_ABOUT['c-major-scale']
    expect(about.objective).toContain('its root')
    expect(about.drawings[0]!.keys).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'])
  })
})

describe('Major scale formula', () => {
  const lesson = buildLessonExercise('major-scale-formula', { range })
  const scales = [0, 8, 16, 24].map((at) => lesson.steps.slice(at, at + 8))
  const challenges = lesson.steps.flatMap((step, at) => (step.challenge ? [at] : []))

  it('plays the one pattern up from four keys: C, G, D and F', () => {
    expect(scales.map((scale) => scale.map((step) => step.label))).toEqual([
      ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'],
      ['G', 'A', 'B', 'C', 'D', 'E', 'F♯', 'G'],
      ['D', 'E', 'F♯', 'G', 'A', 'B', 'C♯', 'D'],
      ['F', 'G', 'A', 'B♭', 'C', 'D', 'E', 'F'],
    ])
    for (const scale of scales) {
      const notes = scale.map((step) => step.notes[0]!)
      expect(notes.slice(1).map((note, at) => note - notes[at]!)).toEqual([2, 2, 1, 2, 2, 2, 1])
    }
  })

  it('names each new key in its challenge; C starts from the introduction', () => {
    expect(lesson.steps[0]!.challenge).toBeUndefined()
    for (const [at, key] of [
      [8, 'G'],
      [16, 'D'],
      [24, 'F'],
    ] as const)
      expect(lesson.steps[at]!.challenge!.text).toMatch(
        new RegExp(`^This is the ${key} major scale\\.`),
      )
  })

  it('stops at every thumb-under, said without naming a key, so one recording serves all', () => {
    const unders = challenges.filter((at) => ![8, 16, 24].includes(at))
    expect(unders.map((at) => lesson.steps[at]!.label)).toEqual(['F', 'C', 'G', 'C'])
    for (const at of unders) {
      const { text, narration, drawings } = lesson.steps[at]!.challenge!
      expect(narration).toBe('thumb-under.webm')
      expect(text).toContain('Tuck your thumb under')
      expect(text).not.toMatch(/\b[A-G][♯♭]?\b/)
      expect(drawings[0]!.crossing!.kind).toBe('thumb-under')
    }
  })

  it('draws a thumb-under from a black key: finger 3 on F♯ in D major, 4 on B♭ in F major', () => {
    const fromFSharp = lesson.steps[19]!.challenge!.drawings[0]!.crossing!
    expect(fromFSharp.keys).toEqual(['D', 'E', 'F', 'G'])
    expect(fromFSharp.fingers.map(({ key }) => key)).toEqual([0, 1, 2.5])
    expect(fromFSharp.to).toBe(3)
    const fromBFlat = lesson.steps[28]!.challenge!.drawings[0]!.crossing!
    expect(fromBFlat.fingers.map(({ key }) => fromBFlat.keys[key])).toEqual(['F', 'G', 'A'])
    expect(fromBFlat.keys[fromBFlat.to]).toBe('C')
  })

  it('says each step on its key as it is played, and where the thumb tucks under', () => {
    expect(scales[0]!.slice(1).map((step) => step.fingers[0]!.cue)).toEqual([
      'Whole step',
      'Whole step',
      'Half step, thumb under',
      'Whole step',
      'Whole step',
      'Whole step',
      'Half step',
    ])
    expect(scales[3]![4]!.fingers[0]!.cue).toBe('Whole step, thumb under')
  })

  it('gives no key two names', () => {
    const names = new Map<number, Set<string>>()
    for (const step of lesson.steps)
      names.set(step.notes[0]! % 12, (names.get(step.notes[0]! % 12) ?? new Set()).add(step.label))
    for (const spelled of names.values()) expect(spelled.size).toBe(1)
  })
})
