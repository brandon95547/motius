import { describe, expect, it } from 'vitest'
import { challengeAt, handMovesAt } from './challenges.js'
import { asksOnStage } from './exercise.js'
import { INTERVAL_ABOUT } from './interval-lessons.js'
import { buildLessonExercise } from './lesson-builders.js'
import { crossingNotes, timelineOf } from './timeline.js'

const range = { low: 36, high: 96 }
const melodic = buildLessonExercise('melodic-intervals', { range })
const harmonic = buildLessonExercise('harmonic-intervals', { range })
const challengesOf = (lesson: typeof melodic) =>
  lesson.steps.flatMap((_, at) => challengeAt(lesson, at) ?? [])
const tagsOf = (lesson: typeof melodic) => challengesOf(lesson).map((each) => each.tags.join(' '))
const pairs = Array.from({ length: melodic.steps.length / 2 }, (_, at) =>
  melodic.steps.slice(at * 2, at * 2 + 2),
)

describe('Melodic intervals', () => {
  it('plays 18 pairs, one note after the other, every one shown', () => {
    expect(asksOnStage(melodic)).toBe(false)
    expect(pairs).toHaveLength(18)
    expect(melodic.steps.every((step) => step.notes.length === 1)).toBe(true)
    expect(INTERVAL_ABOUT['melodic-intervals'].objective).toContain('one after the other')
  })

  it('brings in a size each challenge, unison to octave, then the left hand goes over them', () => {
    expect(tagsOf(melodic)).toEqual([
      'Unison 2nd',
      '2nd 3rd',
      '3rd 4th',
      '4th 5th',
      '5th 6th',
      '7th Octave',
      '3rd 5th',
      '2nd 4th',
      '6th Octave',
    ])
    const hands = pairs.map((pair) => pair[0]!.fingers[0]!.hand)
    expect(hands.slice(0, 12).every((hand) => hand === 'right')).toBe(true)
    expect(hands.slice(12).every((hand) => hand === 'left')).toBe(true)
  })

  it('says each interval as one the first time, and which hand on the left', () => {
    const [first, second, , , , sixth, seventh] = challengesOf(melodic)
    expect(first!.text).toBe(
      'Play the interval of a unison, on C twice. Then the interval of a 2nd, going up from D to E.',
    )
    expect(second!.text).toBe(
      'Play a 2nd interval going down, from G to F. Then the interval of a 3rd, going up from C to E.',
    )
    expect(sixth!.text).toBe(
      'Play the interval of a 7th, going up from C to B. Then the interval of an octave, going down from C to C.',
    )
    expect(seventh!.text).toBe(
      'With your left hand, play a 3rd interval going up, from C to E. Then a 5th going down, from G to C.',
    )
  })

  it('reads challenge 1 aloud, from its recording', () => {
    const [first, second] = challengesOf(melodic)
    expect(first!.narration).toBe('melodic-unison-and-2nd.webm')
    expect(second!.narration).toBeUndefined()
  })

  it('fingers from the thumb, stretching 1 to 5 past a 5th, and counts the letters out', () => {
    const fingers = (at: number) => pairs[at]!.map((step) => step.fingers[0]!.finger)
    expect(fingers(0)).toEqual([1, 1])
    expect(fingers(3)).toEqual([1, 3])
    expect(fingers(9)).toEqual([1, 5])
    expect(fingers(11)).toEqual([5, 1])
    // The left hand's thumb on the upper key.
    expect(fingers(12)).toEqual([3, 1])
    expect(pairs[3]![1]!.fingers[0]!.cue).toBe('C, D, E: three letters, a 3rd')
    expect(pairs[11]![1]!.fingers[0]!.cue).toBe('C, B, A, G, F, E, D, C: eight letters, an octave')
  })

  it('has no 4th from F to B nor 5th from B to F, rests after each pair, and marks no crossing', () => {
    for (const [first, second] of pairs) {
      const letters = [first!.label, second!.label].sort().join('')
      expect(letters).not.toBe('BF')
      expect(second).toMatchObject({ beats: 2, holds: [1] })
    }
    expect(crossingNotes(timelineOf(melodic).notes).size).toBe(0)
  })

  it('keeps the hand still within a pair, stretch and all, and moves it for the next', () => {
    const moves = melodic.steps.flatMap((_, at) => (handMovesAt(melodic, at) ? [at] : []))
    expect(moves.every((at) => at % 2 === 0)).toBe(true)
    expect(handMovesAt(melodic, 2)).toBe('right')
    expect(handMovesAt(melodic, 24)).toBe('left')
  })
})

describe('Harmonic intervals', () => {
  it('plays 18 pairs, both keys together, every one shown', () => {
    expect(asksOnStage(harmonic)).toBe(false)
    expect(harmonic.steps).toHaveLength(18)
    expect(harmonic.steps.every((step) => step.notes.length === 2)).toBe(true)
    expect(harmonic.steps.every((step) => step.beats === 2)).toBe(true)
    expect(INTERVAL_ABOUT['harmonic-intervals'].remember).toBe(
      'Press both keys at exactly the same time.',
    )
  })

  it('brings in a size each challenge, 2nd to octave, with no unison', () => {
    expect(tagsOf(harmonic)).toEqual([
      '2nd 3rd',
      '3rd 4th',
      '4th 5th',
      '5th 6th',
      '6th 7th',
      '7th Octave',
      '3rd 5th',
      '2nd 4th',
      '6th Octave',
    ])
  })

  it('says the keys together, and draws them without a way to go', () => {
    const [first, second, , , , , seventh] = challengesOf(harmonic)
    expect(first!.text).toBe(
      'Play the interval of a 2nd, D and E together. Then the interval of a 3rd, C and E together.',
    )
    expect(second!.text).toBe(
      'Play a 3rd interval, F and A together. Then the interval of a 4th, C and F together.',
    )
    expect(seventh!.text).toBe(
      'With your left hand, play a 3rd interval, C and E together. Then a 5th on C and G.',
    )
    expect(first!.drawings.map((drawing) => [drawing.label, drawing.way])).toEqual([
      ['Harmonic 2nd', undefined],
      ['Harmonic 3rd', undefined],
    ])
  })

  it('fingers each pair from the thumb, low to high', () => {
    const fingers = (at: number) => harmonic.steps[at]!.fingers.map((each) => each.finger)
    expect(harmonic.steps[1]!.notes).toEqual([60, 64])
    expect(fingers(1)).toEqual([1, 3])
    expect(fingers(11)).toEqual([1, 5])
    // The left hand: the thumb on the upper key.
    expect(fingers(12)).toEqual([3, 1])
    expect(harmonic.steps[11]!.fingers[0]!.cue).toBe(
      'C, D, E, F, G, A, B, C: eight letters, an octave',
    )
  })

  it('names each key its own letter, and the pair together', () => {
    expect(harmonic.steps[1]).toMatchObject({ label: 'C + E', noteLabels: ['C', 'E'] })
    expect(harmonic.steps.every((step) => step.noteLabels?.length === 2)).toBe(true)
  })
})
