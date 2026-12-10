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
  const scales = [0, 8, 16].map((at) => lesson.steps.slice(at, at + 8))

  it('plays the one pattern up from C, G and F: C straight from the introduction, G and F each a challenge', () => {
    expect(scales.map((scale) => scale.map((step) => step.label))).toEqual([
      ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'],
      ['G', 'A', 'B', 'C', 'D', 'E', 'F♯', 'G'],
      ['F', 'G', 'A', 'B♭', 'C', 'D', 'E', 'F'],
    ])
    for (const scale of scales) {
      const notes = scale.map((step) => step.notes[0]!)
      expect(notes.slice(1).map((note, at) => note - notes[at]!)).toEqual([2, 2, 1, 2, 2, 2, 1])
    }
    // G and F each start on a challenge; every scale's thumb-under is one too.
    expect(lesson.steps.flatMap((step, at) => (step.challenge ? [at] : []))).toEqual([
      3, 8, 11, 16, 20,
    ])
    expect(lesson.steps[8]!.challenge!.text).toContain('G major uses F♯')
    expect(lesson.steps[16]!.challenge!.text).toContain('F major uses B♭')
  })

  it('draws each thumb-under and says it without naming a key, so one recording serves all', () => {
    const unders = [3, 11, 20].map((at) => lesson.steps[at]!)
    expect(unders.map((step) => step.label)).toEqual(['F', 'C', 'C'])
    for (const step of unders) {
      const { text, drawings } = step.challenge!
      expect(text).toBe(unders[0]!.challenge!.text)
      expect(text).toContain('Tuck your thumb under')
      expect(text).not.toMatch(/\b[A-G][♯♭]?\b/)
      expect(drawings[0]!.crossing!.kind).toBe('thumb-under')
    }
    // F major's comes from B♭, finger 4: the hand drawn with 1, 2 and 3 on F, G and A.
    const fromBlack = unders[2]!.challenge!.drawings[0]!.crossing!
    expect(fromBlack.fingers.map(({ key }) => fromBlack.keys[key])).toEqual(['F', 'G', 'A'])
    expect(fromBlack.keys[fromBlack.to]).toBe('C')
  })

  it('says each step on its key as it is played, and where the thumb tucks under', () => {
    const cues = (scale: (typeof scales)[number]) =>
      scale.slice(1).map((step) => step.fingers[0]!.cue)
    expect(cues(scales[0]!)).toEqual([
      'Whole step',
      'Whole step',
      'Half step, thumb under',
      'Whole step',
      'Whole step',
      'Whole step',
      'Half step',
    ])
    // F major's thumb goes under from B♭, a black key.
    expect(scales[2]![4]!.fingers[0]!.cue).toBe('Whole step, thumb under')
  })

  it('gives no key two names: F♯ and B♭ are different keys', () => {
    const names = new Map<number, Set<string>>()
    for (const step of lesson.steps)
      names.set(step.notes[0]! % 12, (names.get(step.notes[0]! % 12) ?? new Set()).add(step.label))
    for (const each of names.values()) expect(each.size).toBe(1)
  })
})

describe('D and B♭ major', () => {
  const lesson = buildLessonExercise('more-major-scales', { range })
  const at = (index: number) => lesson.steps[index]!
  const challenges = lesson.steps.flatMap((step, index) => (step.challenge ? [index] : []))

  it('plays the pattern up from D and from B♭, each key named one way', () => {
    expect(lesson.steps.map((step) => step.label)).toEqual([
      ...['D', 'E', 'F♯', 'G', 'A', 'B', 'C♯', 'D'],
      ...['B♭', 'C', 'D', 'E♭', 'F', 'G', 'A', 'B♭'],
    ])
    for (const start of [0, 8]) {
      const notes = lesson.steps.slice(start, start + 8).map((step) => step.notes[0]!)
      expect(notes.slice(1).map((note, index) => note - notes[index]!)).toEqual([
        2, 2, 1, 2, 2, 2, 1,
      ])
    }
  })

  it('starts D from the introduction, B♭ on its own challenge, and stops at every thumb-under', () => {
    expect(at(0).challenge).toBeUndefined()
    expect(at(8).challenge!.text).toContain('B♭ major uses B♭ and E♭')
    const unders = challenges.filter((index) => index !== 8)
    expect(unders.map((index) => at(index).label)).toEqual(['G', 'C', 'F'])
    for (const index of unders) expect(at(index).challenge!.narration).toBe('thumb-under.mp3')
  })

  it('draws a thumb-under from a black key with finger 3 on it', () => {
    const fromFSharp = at(3).challenge!.drawings[0]!.crossing!
    expect(fromFSharp.keys).toEqual(['D', 'E', 'F', 'G'])
    expect(fromFSharp.fingers).toEqual([
      { finger: 1, key: 0 },
      { finger: 2, key: 1 },
      { finger: 3, key: 2.5 },
    ])
    expect(fromFSharp.to).toBe(3)
    const fromEFlat = at(12).challenge!.drawings[0]!.crossing!
    expect(fromEFlat.fingers.map(({ key }) => key)).toEqual([0, 1, 1.5])
    expect(fromEFlat.keys[fromEFlat.to]).toBe('F')
  })
})
