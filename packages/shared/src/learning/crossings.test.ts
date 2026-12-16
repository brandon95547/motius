import { describe, expect, it } from 'vitest'
import { challengeAt } from './challenges.js'
import { buildLessonExercise } from './lesson-builders.js'

/**
 * Notes A to G in its four challenges: a new one where a hand starts and where
 * it crosses, each crossing drawn with the hand as it stands just before.
 */
describe.each(['notes-a-through-g', 'repeating-note-names'] as const)('%s', (id) => {
  const lesson = buildLessonExercise(id)
  const starts = lesson.steps.flatMap((step, at) => (step.challenge ? [at] : []))
  const challenges = starts.map((at) => challengeAt(lesson, at)!)

  it('starts a challenge at each hand and each crossing, saying its notes', () => {
    expect(starts).toEqual([0, 5, 8, 11])
    expect(challenges.map((each) => each.tags.join())).toEqual([
      'Left hand',
      'Left hand',
      'Right hand',
      'Right hand',
    ])
    expect(challenges.map((each) => each.drawings[0]!.label)).toEqual([
      'Play A, B, C, D, E',
      'Play F, G, A',
      'Play A, B, C',
      'Play D, E, F, G, A',
    ])
  })

  it('says them as approved, with the user’s recordings where there are some', () => {
    expect(challenges.map((each) => each.text)).toEqual([
      'With your left hand, play the notes A, B, C, D, and E.',
      'Cross finger 3 over your thumb to play F, letting your hand follow. Watch the keyboard fingering. Finger crossings are highlighted in purple.',
      'Your right hand starts here with your thumb. The green bars represent your right hand.',
      'Tuck your thumb under your fingers to play D, letting your hand follow. Watch the keyboard fingering below and notice the purple falling bars where the change happens.',
    ])
    expect(challenges.map((each) => each.narration)).toEqual([
      undefined,
      'finger-3-over-to-f-2.webm',
      'right-hand-starts.webm',
      'thumb-under-to-d-3.webm',
    ])
  })

  it('draws the keys to play, and each crossing with its hand', () => {
    expect(challenges[0]!.drawings[0]).toMatchObject({
      keys: ['G', 'A', 'B', 'C', 'D', 'E', 'F'],
      played: [1, 2, 3, 4, 5],
    })
    // The left hand going up: 3 2 1 on C D E, 3 over the thumb to F.
    expect(challenges[1]!.drawings[0]!.crossing).toMatchObject({
      kind: 'finger-over',
      keys: ['C', 'D', 'E', 'F'],
      fingers: [
        { finger: 1, key: 2 },
        { finger: 2, key: 1 },
        { finger: 3, key: 0 },
      ],
      finger: 3,
      to: 3,
    })
    // The right: 1 2 3 on A B C, the thumb under to D.
    expect(challenges[3]!.drawings[0]!.crossing).toMatchObject({
      kind: 'thumb-under',
      keys: ['A', 'B', 'C', 'D'],
      finger: 1,
      to: 3,
    })
  })
})
