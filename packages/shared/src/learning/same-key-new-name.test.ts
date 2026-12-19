import { describe, expect, it } from 'vitest'
import { asksOnStage } from './exercise.js'
import { INTERVAL_ABOUT } from './interval-lessons.js'
import { buildLessonExercise } from './lesson-builders.js'

const range = { low: 36, high: 96 }

describe('Enharmonic intervals', () => {
  const lesson = buildLessonExercise('same-key-new-name', { range })
  const asked = lesson.steps.map((step) => step.choice!)
  const challenges = lesson.steps.flatMap((step, at) =>
    step.challenge ? [[at, step.challenge] as const] : [],
  )
  const rightOf = (at: number) => asked[at]!.options[asked[at]!.answer]
  const about = (from: string, to: string) =>
    asked.find((choice) => {
      const names = choice.keys.map((key) => choice.names![key])
      return names[0] === from && names[1] === to
    })!

  it('asks in four challenges: D-flat major, lowered notes, the diminished 7th, then all', () => {
    expect(asksOnStage(lesson)).toBe(true)
    expect(challenges.map(([at]) => at)).toEqual([0, 8, 15, 22])
    expect(lesson.steps).toHaveLength(32)
    expect(challenges.map(([at]) => asked[at]!.options.length)).toEqual([4, 4, 4, 6])
  })

  it("starts from G major's F♯, the same key called G♭ in D-flat major", () => {
    const intro = INTERVAL_ABOUT['same-key-new-name']
    expect(intro.objective).toContain('In G major, the black key between F and G is called F♯')
    expect(intro.objective).toContain('D-flat major')
    expect(intro.objective).toContain('are called enharmonic')
    expect(intro.drawings.map((drawing) => drawing.blacks)).toEqual([
      [{ after: 4, name: 'F♯' }],
      [{ after: 4, name: 'G♭' }],
    ])
  })

  it('reads its first challenge aloud', () => {
    expect(challenges.map(([, each]) => each.narration)).toEqual([
      'same-key-challenge-1.webm',
      undefined,
      undefined,
      undefined,
    ])
  })

  it('names every black key in its challenges as a flat', () => {
    for (const choice of asked)
      for (const name of Object.values(choice.names!)) expect(name).not.toContain('♯')
    for (const [, challenge] of challenges) {
      expect(challenge.text).not.toContain('♯')
      for (const drawing of challenge.drawings)
        for (const black of drawing.blacks ?? []) expect(black.name).not.toContain('♯')
    }
  })

  it('lights D-flat major, names it only on G♭, and gives the answer the key gives', () => {
    for (const step of lesson.steps.slice(0, 8))
      expect([...step.choice!.scale!].sort((a, b) => a - b)).toEqual([0, 1, 3, 5, 6, 8, 10])
    expect(
      lesson.steps.filter((step) => step.ask!.startsWith('In ')).map((step) => step.ask),
    ).toEqual([
      'In D-flat major, what interval is C to G♭?',
      'In D-flat major, what interval is G♭ to C?',
      'In D-flat major, what interval is C to G♭?',
      'In D-flat major, what interval is G♭ to C?',
    ])
    expect(lesson.steps[3]!.ask).toBe('What interval is E♭ to A♭?')
    expect(lesson.steps[0]!.ask).toBe('In D-flat major, what interval is C to G♭?')
    expect(rightOf(0)).toBe('Diminished 5th')
    expect(rightOf(asked.indexOf(about('G♭', 'C')))).toBe('Augmented 4th')
    expect(rightOf(asked.indexOf(about('E', 'D♭')))).toBe('Diminished 7th')
    expect(rightOf(asked.indexOf(about('D', 'A♭')))).toBe('Diminished 5th')
    const flat = about('C', 'G♭')
    expect(flat.wrong![flat.options.indexOf('Augmented 4th')]).toBe(
      'Count the letters again. C, D, E, F, G♭: five letters, a 5th.',
    )
  })
})
