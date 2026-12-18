import { describe, expect, it } from 'vitest'
import { asksOnStage } from './exercise.js'
import { buildLessonExercise } from './lesson-builders.js'
import { MIDDLE_C } from './lesson-keys.js'
import { IDLE_SESSION, sessionReducer, wrongHint, type SessionState } from './session.js'
import { INTERVAL_ABOUT } from './interval-lessons.js'

const range = { low: 36, high: 96 }
const lesson = buildLessonExercise('high-or-low', { range })

describe('High or low?', () => {
  it('asks eight questions by ear: middle C, then a note above or below it', () => {
    expect(lesson.steps).toHaveLength(8)
    for (const step of lesson.steps) {
      expect(step.notes).toEqual([])
      expect(step.prompt![0]).toBe(MIDDLE_C)
      expect(step.prompt).toHaveLength(2)
      expect(step.landmark).toBe(MIDDLE_C)
    }
  })

  it('takes any key on the side the second note went, and only that side', () => {
    for (const step of lesson.steps) {
      const higher = step.prompt![1]! > MIDDLE_C
      expect(step.answer).toEqual(
        higher ? { from: MIDDLE_C + 1, to: range.high } : { from: range.low, to: MIDDLE_C - 1 },
      )
    }
  })

  it('starts far apart and comes closer, up and down mixed', () => {
    const gaps = lesson.steps.map((step) => Math.abs(step.prompt![1]! - MIDDLE_C))
    expect(gaps).toEqual([...gaps].sort((a, b) => b - a))
    const ups = lesson.steps.filter((step) => step.prompt![1]! > MIDDLE_C).length
    expect(ups).toBe(4)
  })

  it('names each question by number, never by its answer', () => {
    expect(lesson.steps.map((step) => step.label)).toEqual(
      lesson.steps.map((_, index) => `Question ${index + 1}`),
    )
  })

  it('waits for each answer, and says what it asks', () => {
    expect(lesson.waits).toBe(true)
    expect(lesson.stepsAre).toBe('questions')
    expect(INTERVAL_ABOUT['high-or-low'].objective).toContain('Choose Higher or Lower')
    expect(INTERVAL_ABOUT['high-or-low'].narration).toBe('high-or-low.webm')
    expect(INTERVAL_ABOUT['pitch-recognition'].narration).toBe('pitch-recognition.webm')
  })

  it('is answered with any key of the side, and a key of the other side is a mistake', () => {
    const at = (state: SessionState, note: number) =>
      sessionReducer(state, { type: 'noteOn', note, at: 1 }, lesson)
    const started = sessionReducer(IDLE_SESSION, { type: 'start', at: 0 }, lesson)
    // The first question goes up an octave: middle C itself, and any key left of it, are wrong.
    const wrong = at(at(started, MIDDLE_C), MIDDLE_C - 5)
    expect(wrong.stepIndex).toBe(0)
    expect(wrong.mistakes).toBe(2)
    // Any key to the right answers it, not only the note that was played.
    const right = at(wrong, MIDDLE_C + 30)
    expect(right.stepIndex).toBe(1)
    expect(right.completedSteps).toBe(1)
  })
})

describe('Pitch recognition', () => {
  const lesson = buildLessonExercise('pitch-recognition', { range })
  const C_POSITION = [60, 62, 64, 65, 67]

  it('asks for five notes after middle C, then four tunes to play back, all in C position', () => {
    const finds = lesson.steps.slice(0, 5)
    for (const step of finds) {
      expect(step.prompt).toEqual([MIDDLE_C, step.answer!.from])
      expect(step.answer!.to).toBe(step.answer!.from)
    }
    expect(finds.map((step) => step.answer!.from)).toEqual([67, 64, 62, 65, 60])
    for (const step of lesson.steps) {
      expect(C_POSITION).toContain(step.answer!.from)
      expect(step.notes).toEqual([])
      expect(step.landmark).toBe(MIDDLE_C)
    }
    expect(lesson.steps).toHaveLength(5 + 3 + 3 + 3 + 5)
  })

  it('asks each tune once, for its notes in turn', () => {
    const tunes = lesson.steps.slice(5)
    // Steps of one tune share one prompt, so it is played once.
    const asked = [...new Set(tunes.map((step) => step.prompt))]
    expect(asked).toHaveLength(4)
    for (const tune of asked) {
      const steps = tunes.filter((step) => step.prompt === tune)
      expect(steps.map((step) => step.answer!.from)).toEqual(tune)
      expect(tune![0]).toBe(MIDDLE_C)
    }
  })

  it('says Higher or Lower after a wrong key, toward the note to find', () => {
    const started = sessionReducer(IDLE_SESSION, { type: 'start', at: 0 }, lesson)
    const press = (state: SessionState, note: number, at: number) =>
      sessionReducer(state, { type: 'noteOn', note, at }, lesson)
    // The first note to find is G: E is below it, A above.
    const low = press(started, 64, 1)
    expect(wrongHint(lesson, low)).toBe('Higher')
    const high = press(low, 69, 2)
    expect(wrongHint(lesson, high)).toBe('Lower')
    expect(wrongHint(lesson, press(high, 67, 3))).toBe('Lower')
    expect(press(high, 67, 3).stepIndex).toBe(1)
  })

  it('says nothing of the kind where any key of a side answers', () => {
    const highOrLow = buildLessonExercise('high-or-low', { range })
    const started = sessionReducer(IDLE_SESSION, { type: 'start', at: 0 }, highOrLow)
    const wrong = sessionReducer(started, { type: 'noteOn', note: 50, at: 1 }, highOrLow)
    expect(wrongHint(highOrLow, wrong)).toBeNull()
  })
})

describe('a lesson asked by ear', () => {
  it('has no music to show, and says what each step asks in a few words', () => {
    for (const id of ['high-or-low', 'pitch-recognition'] as const) {
      const lesson = buildLessonExercise(id, { range })
      expect(asksOnStage(lesson)).toBe(true)
      for (const step of lesson.steps) expect(step.ask!.length).toBeLessThan(60)
    }
    expect(asksOnStage(buildLessonExercise('hands-on-c', { range }))).toBe(false)
  })

  it('asks the notes to find, then each tune and its next notes', () => {
    const asks = buildLessonExercise('pitch-recognition', { range }).steps.map((step) => step.ask)
    expect(asks.slice(0, 5)).toEqual(Array(5).fill('Play the second note'))
    expect(asks.slice(5, 8)).toEqual(['Play it back', 'Next note', 'Next note'])
  })
})

describe('Half steps', () => {
  const lesson = buildLessonExercise('half-steps', { range })
  const keys = lesson.steps.map((step) => step.notes[0]!)
  const cueOn = (name: string, from: number) =>
    lesson.steps.find((step, at) => at >= from && step.label === name)!.fingers[0]!.cue

  it('is played like any lesson: one key a step, lit and falling, in the right hand', () => {
    for (const step of lesson.steps) {
      expect(step.notes).toHaveLength(1)
      expect(step.fingers).toEqual([expect.objectContaining({ hand: 'right' })])
      expect(step.answer).toBeUndefined()
      expect(step.prompt).toBeUndefined()
    }
  })

  it('names no finger: any finger will do, and nothing stops on the way', () => {
    for (const step of lesson.steps) expect(step.fingers[0]!.finger).toBeUndefined()
    expect(lesson.steps.some((step) => step.challenge)).toBe(false)
    expect(lesson.fingerings).toEqual([])
    expect(INTERVAL_ABOUT['half-steps'].how.map((line) => line.text)).toContain(
      'Use any finger: this is about the step, not the fingering.',
    )
  })

  it('walks C up to C a key at a time, then back down: every move a half step', () => {
    expect(lesson.steps.map((step) => step.label)).toEqual([
      'C',
      'C♯',
      'D',
      'D♯',
      'E',
      'F',
      'F♯',
      'G',
      'G♯',
      'A',
      'A♯',
      'B',
      'C',
      'B',
      'A♯',
      'A',
      'G♯',
      'G',
      'F♯',
      'F',
      'E',
      'D♯',
      'D',
      'C♯',
      'C',
    ])
    expect(keys[0]).toBe(MIDDLE_C)
    expect(keys[12]).toBe(MIDDLE_C + 12)
    for (let at = 1; at < keys.length; at++) expect(Math.abs(keys[at]! - keys[at - 1]!)).toBe(1)
  })

  it('says what a half step is, where the next key is white each way, and where to turn', () => {
    expect(cueOn('C', 0)).toContain('very next one')
    expect(cueOn('E', 0)).toContain('No black key')
    expect(cueOn('B', 0)).toContain('no black key')
    expect(cueOn('C', 1)).toContain('back down')
    expect(cueOn('F', 13)).toContain('F and E')
    expect(lesson.steps.at(-1)!.fingers[0]!.cue).toBeUndefined()
  })

  it('reads Harmonic intervals, the quality lessons and the major scale lessons aloud from their recordings', () => {
    for (const id of [
      'harmonic-intervals',
      'interval-qualities',
      'augmented-diminished',
      'c-major-scale',
      'major-scale-formula',
    ] as const)
      expect(INTERVAL_ABOUT[id].narration).toBe(`${id}.webm`)
  })

  it('says its walk in C, each with its recording', () => {
    for (const id of ['half-steps', 'half-steps-lower', 'half-steps-higher'] as const) {
      expect(INTERVAL_ABOUT[id].objective).toMatch(/C up to (the next C|middle C)/)
      expect(INTERVAL_ABOUT[id].narration).toBe(`${id}.webm`)
    }
  })
})

describe('Half steps, an octave lower and an octave higher', () => {
  const walk = (id: 'half-steps' | 'half-steps-lower' | 'half-steps-higher') =>
    buildLessonExercise(id, { range })

  it('is the same walk, A to G and back, twelve keys lower in the left hand and higher in the right', () => {
    const middle = walk('half-steps')
    for (const [id, by, hand] of [
      ['half-steps-lower', -12, 'left'],
      ['half-steps-higher', 12, 'right'],
    ] as const) {
      const lesson = walk(id)
      expect(lesson.id).toBe(`lesson:${id}`)
      expect(lesson.steps.map((step) => step.label)).toEqual(middle.steps.map((step) => step.label))
      expect(lesson.steps.map((step) => step.notes[0])).toEqual(
        middle.steps.map((step) => step.notes[0]! + by),
      )
      expect(lesson.steps.map((step) => step.fingers[0]!.cue)).toEqual(
        middle.steps.map((step) => step.fingers[0]!.cue),
      )
      expect(lesson.steps.every((step) => step.fingers[0]!.hand === hand)).toBe(true)
    }
    expect(
      walk('half-steps-lower').steps.every((step) => step.fingers[0]!.finger === undefined),
    ).toBe(true)
    expect(walk('half-steps-lower').title).toBe('Half steps: one octave lower')
    expect(walk('half-steps-higher').title).toBe('Half steps: one octave higher')
  })

  it('leaves out a key the keyboard does not have', () => {
    const small = buildLessonExercise('half-steps-higher', { range: { low: 48, high: 72 } })
    expect(small.steps.every((step) => step.notes[0]! <= 72)).toBe(true)
  })
})

describe('Whole steps', () => {
  const lesson = buildLessonExercise('whole-steps', { range })
  const keys = lesson.steps.map((step) => step.notes[0]!)
  const cueOn = (name: string, from: number) =>
    lesson.steps.find((step, at) => at >= from && step.label === name)!.fingers[0]!.cue

  it('walks A to G a whole step at a time, then back down: every move skips one key', () => {
    expect(lesson.steps.map((step) => step.label)).toEqual([
      'A',
      'B',
      'C♯',
      'D♯',
      'F',
      'G',
      'F',
      'D♯',
      'C♯',
      'B',
      'A',
    ])
    expect(keys[0]).toBe(MIDDLE_C - 3)
    for (let at = 1; at < keys.length; at++) expect(Math.abs(keys[at]! - keys[at - 1]!)).toBe(2)
  })

  it('names no finger in any of its three, and stops nowhere', () => {
    for (const id of ['whole-steps', 'whole-steps-lower', 'whole-steps-higher'] as const) {
      const walk = buildLessonExercise(id, { range })
      expect(walk.steps.every((step) => step.fingers[0]!.finger === undefined)).toBe(true)
      expect(walk.steps.some((step) => step.challenge)).toBe(false)
    }
  })

  it('says what a whole step is, where the key skipped is white each way, and where to turn', () => {
    expect(cueOn('A', 0)).toContain('whole step')
    expect(cueOn('B', 0)).toContain('Skip C')
    expect(cueOn('D♯', 0)).toContain('Skip E')
    expect(cueOn('G', 0)).toContain('back down')
    expect(cueOn('F', 6)).toContain('D♯')
    expect(cueOn('C♯', 6)).toContain('B')
  })

  it('has its octave lower in the left hand and its octave higher in the right', () => {
    for (const [id, by, hand, title] of [
      ['whole-steps-lower', -12, 'left', 'Whole steps: one octave lower'],
      ['whole-steps-higher', 12, 'right', 'Whole steps: one octave higher'],
    ] as const) {
      const other = buildLessonExercise(id, { range })
      expect(other.id).toBe(`lesson:${id}`)
      expect(other.title).toBe(title)
      expect(other.steps.map((step) => step.notes[0])).toEqual(keys.map((key) => key + by))
      expect(other.steps.every((step) => step.fingers[0]!.hand === hand)).toBe(true)
    }
  })

  it('introduces each of the three', () => {
    for (const id of ['whole-steps', 'whole-steps-lower', 'whole-steps-higher'] as const)
      expect(INTERVAL_ABOUT[id].objective).toContain('up to G in whole steps')
  })
})

describe('Counting intervals', () => {
  const lesson = buildLessonExercise('counting-intervals', { range })
  const choices = lesson.steps.map((step) => step.choice!)
  const start = sessionReducer(IDLE_SESSION, { type: 'start', at: 0 }, lesson)
  const choose = (state: SessionState, option: number) =>
    sessionReducer(state, { type: 'choose', option }, lesson)
  const next = (state: SessionState) => sessionReducer(state, { type: 'next', at: 1 }, lesson)

  it('reminds under every question how an interval is counted', () => {
    expect(
      choices.every(
        (choice) =>
          choice.reminder ===
          'The interval is the number of white keys it spans, counting your starting key as 1. C to E is C, D, E: a 3rd. A unison is two notes on the same key. An octave is the same note, higher or lower on the keyboard.',
      ),
    ).toBe(true)
  })

  it('asks on the stage, with nothing to play: unison to an octave, each twice', () => {
    expect(asksOnStage(lesson)).toBe(true)
    expect(lesson.steps).toHaveLength(16)
    expect(lesson.steps.every((step) => step.notes.length === 0)).toBe(true)
    expect(choices[0]!.options).toEqual([
      'Unison',
      '2nd',
      '3rd',
      '4th',
      '5th',
      '6th',
      '7th',
      'Octave',
    ])
    const asked = choices.map((choice) => choice.answer)
    expect(asked.slice(0, 8)).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
    expect([...asked.slice(8)].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
  })

  it('keeps every key within the two octaves a phone shows', () => {
    for (const note of choices.flatMap((choice) => choice.keys)) {
      expect(note).toBeGreaterThanOrEqual(MIDDLE_C - 12)
      expect(note).toBeLessThanOrEqual(MIDDLE_C + 12)
    }
  })

  it('shows every answer over its key before it starts', () => {
    const chart = INTERVAL_ABOUT['counting-intervals'].keyChart
    expect(chart.names).toEqual(choices[0]!.options)
    expect(chart.keys).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'])
  })

  it('marks the two keys, one for a unison, and counts the letters between them', () => {
    expect(choices[0]).toMatchObject({
      keys: [MIDDLE_C],
      between: [],
      says: 'C: one letter, a unison',
    })
    expect(choices[2]).toMatchObject({
      keys: [MIDDLE_C, MIDDLE_C + 4],
      between: [MIDDLE_C + 2],
      says: 'C, D, E: three letters, a 3rd',
    })
    expect(choices[7]!.says).toBe('C, D, E, F, G, A, B, C: eight letters, an octave')
    // Never named before it is answered, and never F to B, either way.
    for (const step of lesson.steps) {
      expect(step.label).toMatch(/^Question \d+$/)
      const pitches = step.choice!.keys.map((note) => note % 12).sort((a, b) => a - b)
      expect(pitches).not.toEqual([5, 11])
    }
  })

  it('keeps a question until it is answered right, counting each wrong answer', () => {
    const wrong = choose(choose(start, 3), 3)
    expect(wrong).toMatchObject({ stepIndex: 0, mistakes: 1, chosen: [3] })
    expect(next(wrong)).toBe(wrong)
    const right = choose(wrong, 0)
    expect(right).toMatchObject({ stepIndex: 0, mistakes: 1, chosen: [3, 0] })
    // Answered, it takes no more answers.
    expect(choose(right, 5)).toBe(right)
    expect(next(right)).toMatchObject({ stepIndex: 1, completedSteps: 1, chosen: [] })
  })

  it('takes no key as an answer, right or wrong', () => {
    expect(sessionReducer(start, { type: 'noteOn', note: MIDDLE_C, at: 1 }, lesson)).toBe(start)
  })

  it('ends after the last question', () => {
    const end = choices.reduce((state, choice) => next(choose(state, choice.answer)), start)
    expect(end).toMatchObject({ status: 'complete', completedSteps: 16, mistakes: 0 })
  })
})

describe('Measuring distance in half steps', () => {
  const distance = buildLessonExercise('half-step-distance', { range })
  const asked = distance.steps.map((step) => step.choice!)

  it('asks twelve on the stage, each answer from 1 to 12 once, never one more than the last', () => {
    expect(asksOnStage(distance)).toBe(true)
    expect(asked).toHaveLength(12)
    expect(asked[0]!.options).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      '10',
      '11',
      '12',
    ])
    const answers = asked.map((choice) => choice.answer)
    expect([...answers].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
    expect(answers.slice(1).every((answer, at) => answer !== answers[at]! + 1)).toBe(true)
    expect(distance.steps[5]!.ask).toBe('How many half steps from E to G?')
  })

  it('counts every key after the first, black or white, and keeps the letters on the keys', () => {
    // C to E: C sharp, D, D sharp, then E itself.
    expect(asked[3]).toMatchObject({
      keys: [MIDDLE_C, MIDDLE_C + 4],
      between: [MIDDLE_C + 1, MIDDLE_C + 2, MIDDLE_C + 3],
      says: '4 half steps: C to E.',
    })
    for (const choice of asked) expect(choice.counts).toBeUndefined()
    expect(asked[2]!.says).toBe('1 half step: E to F.')
    expect(asked[2]!.between).toEqual([])
  })

  it('marks only white keys, from middle C to the C above', () => {
    for (const note of asked.flatMap((choice) => choice.keys)) {
      expect([0, 2, 4, 5, 7, 9, 11]).toContain(note % 12)
      expect(note).toBeGreaterThanOrEqual(MIDDLE_C)
      expect(note).toBeLessThanOrEqual(MIDDLE_C + 12)
    }
  })

  it('says not to count the key started on', () => {
    expect(INTERVAL_ABOUT['half-step-distance'].remember).toBe(
      "Don't count the key you start on. Count each move to the next key.",
    )
  })
})

describe('Measuring distance in whole steps', () => {
  const distance = buildLessonExercise('whole-step-distance', { range })
  const asked = distance.steps.map((step) => step.choice!)

  it('bolds only words its objective says, in order, and has its recording', () => {
    const { objective, bold, narration } = INTERVAL_ABOUT['whole-step-distance']
    const places = bold.map((phrase) => objective.indexOf(phrase))
    expect(places[0]).toBeGreaterThanOrEqual(0)
    expect(places).toEqual([...places].sort((a, b) => a - b))
    expect(narration).toBe('whole-step-distance.webm')
  })

  it('says beside each question what a half and a whole step are, as lesson 9 does', () => {
    const half = buildLessonExercise('half-step-distance', { range })
    for (const choice of [...asked, ...half.steps.map((step) => step.choice!)]) {
      expect(choice.legendTitle).toBe('Step sizes')
      expect(choice.legend).toEqual([
        ['Half step', 'The very next key'],
        ['Whole step', '2 half steps'],
      ])
    }
  })

  it('asks twelve on the stage, each answer from ½ to 6 once, never a half more than the last', () => {
    expect(asksOnStage(distance)).toBe(true)
    expect(asked).toHaveLength(12)
    expect(asked[0]!.options).toEqual([
      '½',
      '1',
      '1½',
      '2',
      '2½',
      '3',
      '3½',
      '4',
      '4½',
      '5',
      '5½',
      '6',
    ])
    const answers = asked.map((choice) => choice.answer)
    expect([...answers].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
    expect(answers.slice(1).every((answer, at) => answer !== answers[at]! + 1)).toBe(true)
    expect(distance.steps[0]!.ask).toBe('How many whole steps from F to A?')
  })

  it('gives a key left over as its half, and keeps the letters on the keys', () => {
    // D to G: D sharp, E, F, then G, half a step past 2.
    expect(asked[2]).toMatchObject({
      keys: [MIDDLE_C + 2, MIDDLE_C + 7],
      between: [MIDDLE_C + 3, MIDDLE_C + 4, MIDDLE_C + 5, MIDDLE_C + 6],
      says: '2½ whole steps: D to G.',
    })
    for (const choice of asked) expect(choice.counts).toBeUndefined()
    expect(asked[3]!.says).toBe('½ whole step: B to C.')
    expect(asked[1]!.says).toBe('1 whole step: G to A.')
  })

  it('marks only white keys, from middle C to the C above', () => {
    for (const choice of asked) {
      for (const note of choice.keys) {
        expect([0, 2, 4, 5, 7, 9, 11]).toContain(note % 12)
        expect(note).toBeGreaterThanOrEqual(MIDDLE_C)
        expect(note).toBeLessThanOrEqual(MIDDLE_C + 12)
      }
    }
  })
})

describe('Major, minor and perfect intervals', () => {
  const lesson = buildLessonExercise('interval-qualities', { range })
  const asked = lesson.steps.map((step) => step.choice!)
  const challenges = lesson.steps.flatMap((step, at) =>
    step.challenge ? [[at, step.challenge] as const] : [],
  )
  const rightOf = (at: number) => asked[at]!.options[asked[at]!.answer]
  const labels = (at: number) => challenges[at]![1].drawings.map((drawing) => drawing.label)

  it('teaches each size after the one its rule builds on: 3rds, 2nds, perfect, perfect beside major and minor, 6ths, 7ths, then all', () => {
    expect(asksOnStage(lesson)).toBe(true)
    expect(challenges.map(([at]) => at)).toEqual([0, 4, 9, 15, 21, 26, 31])
    expect(lesson.steps).toHaveLength(38)
    expect(challenges.map(([at]) => asked[at]!.options.length)).toEqual([2, 4, 6, 7, 9, 11, 11])
    // No answer offered before it is taught.
    expect(asked[4]!.options).not.toContain('Perfect 4th')
    expect(asked[9]!.options).not.toContain('Perfect octave')
    expect(asked[21]!.options).not.toContain('Major 7th')
  })

  it('names each rule on its cards, the first challenge drawing the 3rds the introduction names', () => {
    const about = INTERVAL_ABOUT['interval-qualities']
    expect(about.objective).toContain('C, D, E make a 3rd')
    // Drawn once, in the first challenge, not in the introduction too (the user, 2026-12-16).
    expect('drawings' in about).toBe(false)
    expect(labels(0)).toEqual(['Major 3rd: 4 half steps', 'Minor 3rd: 3 half steps'])
    expect(labels(1)).toEqual(['Major 2nd: a whole step', 'Minor 2nd: a half step'])
    // Perfect: two 4ths and two 5ths, each one size whatever key it starts on.
    expect(labels(2)).toEqual([
      'Perfect 4th: 2½ whole steps',
      'Perfect 4th: 2½ whole steps',
      'Perfect 5th: 3½ whole steps',
      'Perfect 5th: 3½ whole steps',
    ])
    // Then beside 3rds, whose size changes with the key, with the octave the text names.
    expect(labels(3)).toEqual([
      'Major 3rd: 4 half steps',
      'Minor 3rd: 3 half steps',
      'Perfect 5th: 3½ whole steps',
      'Perfect octave: 6 whole steps',
    ])
    expect(labels(4)).toEqual([
      'Major 6th: a whole step above the 5th',
      'Minor 6th: a half step above the 5th',
    ])
    expect(labels(5)).toEqual([
      'Major 7th: a half step below the octave',
      'Minor 7th: a whole step below the octave',
    ])
    expect(labels(6)).toEqual([])
    // The 6ths and 7ths mark the key they are measured from: G for C to A, B for E to C.
    const marks = (at: number) =>
      challenges[at]![1].drawings.map((drawing) =>
        drawing.marked ? `${drawing.marked.label} ${drawing.keys[drawing.marked.at]}` : null,
      )
    expect(marks(4)).toEqual(['5th G', '5th B'])
    expect(marks(5)).toEqual(['Octave C', 'Octave D'])
    expect(marks(0)).toEqual([null, null])
    expect(challenges[2]![1].text).toContain('the unison, the 4th, the 5th and the octave')
    expect(challenges[3]![1].text).toContain('An octave is the same letter again')
    // The dialog bolds a key's letter: no sentence opens with the article A.
    for (const [, each] of challenges) expect(each.text).not.toMatch(/(^|\. )A /)
  })

  it('asks each challenge about both of what it taught', () => {
    expect([0, 1, 2, 3].map(rightOf)).toEqual(['Major 3rd', 'Minor 3rd', 'Minor 3rd', 'Major 3rd'])
    for (const [from, to, taught] of [
      [4, 9, '2nd'],
      [21, 26, '6th'],
      [26, 31, '7th'],
    ] as const) {
      const answers = Array.from({ length: to - from }, (_, at) => rightOf(from + at))
      expect(answers).toContain(`Major ${taught}`)
      expect(answers).toContain(`Minor ${taught}`)
    }
    // Perfect: 4ths and 5ths, then the octave beside 3rds of both sizes.
    const rights = (from: number, to: number) =>
      Array.from({ length: to - from }, (_, at) => rightOf(from + at))
    expect(rights(9, 15)).toEqual(expect.arrayContaining(['Perfect 4th', 'Perfect 5th']))
    expect(rights(15, 21)).toEqual(
      expect.arrayContaining(['Perfect octave', 'Major 3rd', 'Minor 3rd', 'Perfect 5th']),
    )
  })

  it('says the size once answered, and the rule after a wrong answer', () => {
    const why = (at: number, answer: string) =>
      asked[at]!.wrong![asked[at]!.options.indexOf(answer)]
    expect(asked[1]!.says).toBe('3 half steps: a minor 3rd.')
    // G to C: the 4th in whole steps, wherever it is named.
    expect(asked[9]!.says).toBe('2½ whole steps: a perfect 4th.')
    expect(asked[10]!.says).toBe('3½ whole steps: a perfect 5th.')
    expect(why(1, 'Major 3rd')).toBe(
      'D to F is 3 half steps, a half step less than two whole steps, so this is a minor 3rd.',
    )
    expect(why(5, 'Major 2nd')).toBe('B to C is a half step, so this is a minor 2nd.')
    expect(why(9, 'Perfect 5th')).toBe('Count the letters again. G, A, B, C: four letters, a 4th.')
    // A to F: the 5th above A is E, and F a half step above it.
    expect(why(22, 'Major 6th')).toBe(
      'Find the 5th first: A to E. F is a half step above E, so this is a minor 6th.',
    )
    // B to G: the 5th above B is a black key.
    expect(why(25, 'Major 6th')).toBe(
      'Find the 5th first: B to F#. G is a half step above F#, so this is a minor 6th.',
    )
    expect(why(27, 'Minor 7th')).toBe(
      'Find the octave first: F to F. E is a half step below it, so this is a major 7th.',
    )
    expect(asked[0]!.wrong![asked[0]!.answer]).toBeUndefined()
  })

  it('keeps a key of the answers offered, the 5th in whole steps and the 6ths and 7ths by their rules', () => {
    expect(asked[0]!.legend).toEqual([
      ['Minor 3rd', '3 half steps'],
      ['Major 3rd', '4 half steps'],
    ])
    for (const choice of asked)
      expect(choice.legend!.map(([answer]) => answer)).toEqual(choice.options)
    expect(Object.fromEntries(asked.at(-1)!.legend!)).toMatchObject({
      'Perfect 4th': '2½ whole steps',
      'Perfect 5th': '3½ whole steps',
      'Minor 6th': '5th + a half step',
      'Major 7th': 'octave − a half step',
      'Perfect octave': '6 whole steps',
    })
  })

  it("keeps the keys' letters once answered, on white keys only, from the C below middle C to the C above", () => {
    expect(asked[0]!.keys).toEqual([MIDDLE_C + 5, MIDDLE_C + 9])
    for (const choice of asked) expect(choice.counts).toBeUndefined()
    for (const note of asked.flatMap((choice) => choice.keys)) {
      expect([0, 2, 4, 5, 7, 9, 11]).toContain(note % 12)
      expect(note).toBeGreaterThanOrEqual(MIDDLE_C - 12)
      expect(note).toBeLessThanOrEqual(MIDDLE_C + 12)
    }
  })

  it('teaches the size by steps, not by the major scale', () => {
    const texts = [
      INTERVAL_ABOUT['interval-qualities'].objective,
      ...challenges.map(([, each]) => each.text),
    ]
    for (const text of texts) expect(text).not.toContain('scale')
  })
})
