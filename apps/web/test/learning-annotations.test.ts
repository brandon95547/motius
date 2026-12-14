import { describe, expect, it } from 'vitest'
import { IDLE_SESSION, lessonExercise, loadLessons, sessionReducer } from '@motius/shared'
import { buildAnnotations } from '@/state/learning-annotations'

const C = 60
await loadLessons('half-step-distance')
const lesson = lessonExercise('half-step-distance')!
const started = sessionReducer(IDLE_SESSION, { type: 'start', at: 0 }, lesson)
// Question 4: C to E.
const atCtoE = [0, 1, 2].reduce(
  (state, at) =>
    sessionReducer(
      sessionReducer(state, { type: 'choose', option: lesson.steps[at]!.choice!.answer }, lesson),
      { type: 'next', at: 1 },
      lesson,
    ),
  started,
)

describe("a question's keys", () => {
  it('marks the two keys by name until it is answered', () => {
    const marks = buildAnnotations(lesson, 'learn', atCtoE)
    expect(marks).toEqual({
      [C]: { role: 'target', label: 'C' },
      [C + 4]: { role: 'target', label: 'E' },
    })
  })

  it('lights the keys between once answered, every key keeping its letter', () => {
    const answered = sessionReducer(atCtoE, { type: 'choose', option: 3 }, lesson)
    const marks = buildAnnotations(lesson, 'learn', answered)
    expect(Object.keys(marks).map(Number)).toEqual([C, C + 1, C + 2, C + 3, C + 4])
    expect(Object.values(marks).every((mark) => mark.count === undefined)).toBe(true)
    expect([C, C + 2, C + 4].map((note) => marks[note]!.label)).toEqual(['C', 'D', 'E'])
  })

  it('writes the name asked for on a black key once answered (Sharps and flats)', async () => {
    await loadLessons('sharps-and-flats')
    const names = lessonExercise('sharps-and-flats')!
    const begun = sessionReducer(IDLE_SESSION, { type: 'start', at: 0 }, names)
    const { answer } = names.steps[0]!.choice!
    const answered = sessionReducer(begun, { type: 'choose', option: answer }, names)
    expect(buildAnnotations(names, 'learn', begun)[C + 6]!.count).toBeUndefined()
    expect(buildAnnotations(names, 'learn', answered)[C + 6]!.count).toBe('F♯')
  })
})

describe('a question that spells its keys', () => {
  it('names a black key as the question spells it: G♯ here, where another would say A♭', async () => {
    await loadLessons('augmented-diminished')
    const spelled = lessonExercise('augmented-diminished')!
    const at = spelled.steps.findIndex((step) => step.choice?.names?.[68] === 'G♯')
    const begun = sessionReducer(IDLE_SESSION, { type: 'start', at: 0 }, spelled)
    const annotations = buildAnnotations(spelled, 'learn', begun, at)
    expect(annotations[C]).toEqual({ role: 'target', label: 'C' })
    expect(annotations[C + 8]).toEqual({ role: 'target', label: 'G♯' })
  })

  it('lights the scale it is in on every octave, and not a note raised on its way', async () => {
    await loadLessons('augmented-diminished')
    const spelled = lessonExercise('augmented-diminished')!
    const at = spelled.steps.findIndex((step) => step.choice?.names?.[68] === 'G♯')
    const begun = sessionReducer(IDLE_SESSION, { type: 'start', at: 0 }, spelled)
    const annotations = buildAnnotations(spelled, 'learn', begun, at)
    // C major: D and B in two octaves lit, G♯ in neither but the one asked.
    for (const note of [C + 2, C + 11, C - 10, C + 14])
      expect(annotations[note]).toEqual({ role: 'key' })
    expect(annotations[C - 4]).toBeUndefined()
    expect(annotations[C + 6]).toBeUndefined()
  })
})
