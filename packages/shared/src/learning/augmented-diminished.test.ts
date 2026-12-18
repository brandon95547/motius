import { describe, expect, it } from 'vitest'
import { asksOnStage } from './exercise.js'
import { INTERVAL_ABOUT } from './interval-lessons.js'
import { buildLessonExercise } from './lesson-builders.js'

const range = { low: 36, high: 96 }

describe('Augmented and diminished intervals', () => {
  const lesson = buildLessonExercise('augmented-diminished', { range })
  const asked = lesson.steps.map((step) => step.choice!)
  const challenges = lesson.steps.flatMap((step, at) =>
    step.challenge ? [[at, step.challenge] as const] : [],
  )
  const rightOf = (at: number) => asked[at]!.options[asked[at]!.answer]
  /** The question about these two keys, by their names. */
  const about = (from: string, to: string) =>
    asked.find((choice) => {
      const names = choice.keys.map((key) => choice.names![key])
      return names[0] === from && (names[1] ?? names[0]) === to
    })!

  it('asks in five challenges: C major, G major, raised notes, the augmented 2nd, then all', () => {
    expect(asksOnStage(lesson)).toBe(true)
    expect(challenges.map(([at]) => at)).toEqual([0, 8, 16, 24, 31])
    expect(lesson.steps).toHaveLength(41)
    expect(challenges.map(([at]) => asked[at]!.options.length)).toEqual([4, 4, 4, 4, 9])
    // No answer offered before it is taught.
    expect(asked[0]!.options).not.toContain('Augmented 5th')
    expect(asked[16]!.options).toContain('Augmented 5th')
  })

  it("reads the first challenge aloud, the user's recording", () => {
    expect(challenges.map(([, each]) => each.narration)).toEqual([
      'augmented-4th-and-diminished-5th.webm',
      undefined,
      undefined,
      undefined,
      undefined,
    ])
  })

  it('names every black key as a sharp, so no key has two names in it', () => {
    for (const choice of asked)
      for (const name of Object.values(choice.names!)) expect(name).not.toContain('♭')
    for (const [, challenge] of challenges) {
      expect(challenge.text).not.toContain('♭')
      for (const drawing of challenge.drawings)
        for (const black of drawing.blacks ?? []) expect(black.name).not.toContain('♭')
    }
    const intro = INTERVAL_ABOUT['augmented-diminished']
    expect(intro.objective).not.toContain('♭')
    expect(intro.drawings.map((drawing) => drawing.label)).toEqual([
      'Perfect 5th: 3½ whole steps',
      'Augmented 5th: 4 whole steps',
    ])
  })

  it('plays in C major, then G major, and says so; lights the scale, naming the key only on F♯', () => {
    expect(challenges[0]![1].text).toContain("We're playing in C major")
    expect(challenges[1]![1].text).toContain("Now we're playing in G major")
    expect(lesson.steps[0]!.ask).toBe('What interval is F to B?')
    expect(
      lesson.steps.filter((step) => step.ask!.startsWith('In ')).map((step) => step.ask),
    ).toEqual([
      'In G major, what interval is C to F♯?',
      'In G major, what interval is F♯ to C?',
      'In G major, what interval is C to F♯?',
      'In G major, what interval is F♯ to C?',
    ])
    const C_MAJOR = [0, 2, 4, 5, 7, 9, 11]
    expect(lesson.steps[0]!.choice!.scale).toEqual(C_MAJOR)
    for (const step of lesson.steps.slice(8, 16))
      expect([...step.choice!.scale!].sort((a, b) => a - b)).toEqual([0, 2, 4, 6, 7, 9, 11])
    // A note raised on its way up, outside the lit scale: G♯ in C major.
    expect(lesson.steps[16]!.choice!.scale).toEqual(C_MAJOR)
    expect(C_MAJOR).not.toContain(lesson.steps[16]!.choice!.keys[1]! % 12)
  })

  it('names its keys as each question spells them, so the letters give the number', () => {
    const sharp = about('C', 'G♯')
    expect(sharp.keys).toEqual([60, 68])
    expect(rightOf(asked.indexOf(sharp))).toBe('Augmented 5th')
    expect(sharp.says).toBe('4 whole steps: an augmented 5th.')
    expect(rightOf(asked.indexOf(about('C', 'F♯')))).toBe('Augmented 4th')
    expect(rightOf(asked.indexOf(about('F♯', 'C')))).toBe('Diminished 5th')
    // The white keys' 4th one way and 5th the other.
    expect(rightOf(asked.indexOf(about('F', 'B')))).toBe('Augmented 4th')
    expect(rightOf(asked.indexOf(about('B', 'F')))).toBe('Diminished 5th')
    // A unison is one key.
    expect(about('E', 'E').keys).toEqual([64])
    expect(about('E', 'E').says).toBe('The same key: a unison.')
  })

  it('says why a wrong answer is wrong: the letters, or its size in half or whole steps', () => {
    const sharp = about('C', 'G♯')
    const wrong = (answer: string) => sharp.wrong![sharp.options.indexOf(answer)]
    expect(wrong('Perfect 5th')).toBe('C to G♯ is 4 whole steps, so this is an augmented 5th.')
    expect(wrong('Unison')).toBe('Count the letters again. C, D, E, F, G♯: five letters, a 5th.')
    const unison = about('C', 'C♯')
    expect(unison.wrong![unison.options.indexOf('Perfect 5th')]).toBe(
      'Count the letters again. C and C♯: one letter, a unison.',
    )
  })

  it('shows which key moved: F raised to F♯ in G major', () => {
    const [[, white], [, sharp]] = challenges
    expect(white.drawings.every((drawing) => !drawing.blacks?.length && !drawing.moved)).toBe(true)
    expect(sharp.drawings.map((drawing) => drawing.label)).toEqual([
      'Perfect 4th: 2½ whole steps',
      'Augmented 4th: 3 whole steps',
      'Diminished 5th: 3 whole steps',
    ])
    expect(sharp.drawings[1]!.moved).toBeDefined()
  })
})
