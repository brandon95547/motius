import { describe, expect, it } from 'vitest'
import { buildLessonExercise } from './lesson-builders.js'
import {
  accuracy,
  currentStep,
  EARLY_GRACE_MS,
  IDLE_SESSION,
  progress,
  sessionReducer,
  tempo,
  upcomingSteps,
  type SessionEvent,
  type SessionState,
} from './session.js'

// A lesson whose every step is a different key: every C, then every F.
const exercise = buildLessonExercise('finding-c-and-f')

const run = (events: SessionEvent[], from: SessionState = IDLE_SESSION) =>
  events.reduce((state, event) => sessionReducer(state, event, exercise), from)

const started = () => run([{ type: 'start', at: 0 }])

/** Plays the exercise correctly, one note every `gap` ms. */
const playThrough = (count: number, gap = 800) => {
  const events: SessionEvent[] = [{ type: 'start', at: 0 }]
  for (let i = 0; i < count; i++) {
    events.push({ type: 'noteOn', note: exercise.steps[i]!.notes[0]!, at: (i + 1) * gap })
  }
  return run(events)
}

describe('the session engine', () => {
  it('does nothing until it is started', () => {
    const state = run([{ type: 'noteOn', note: exercise.steps[0]!.notes[0]!, at: 10 }])
    expect(state.status).toBe('idle')
    expect(state.completedSteps).toBe(0)
    expect(state.mistakes).toBe(0)
  })

  it('advances on the right note', () => {
    const state = run([{ type: 'noteOn', note: exercise.steps[0]!.notes[0]!, at: 100 }], started())
    expect(state.stepIndex).toBe(1)
    expect(state.completedSteps).toBe(1)
    expect(state.mistakes).toBe(0)
  })

  it('does not advance on a wrong note, and records it', () => {
    const wrong = exercise.steps[0]!.notes[0]! + 1
    const state = run([{ type: 'noteOn', note: wrong, at: 100 }], started())
    expect(state.stepIndex).toBe(0)
    expect(state.mistakes).toBe(1)
    expect(state.wrongNotes[wrong]).toBe(100)
  })

  it('keeps going after a mistake rather than resetting', () => {
    // A wrong note is information, not a failure state. Stopping the exercise
    // would make a five-mistake run impossible to finish.
    const state = run(
      [
        { type: 'noteOn', note: 0, at: 10 },
        { type: 'noteOn', note: exercise.steps[0]!.notes[0]!, at: 20 },
      ],
      started(),
    )
    expect(state.stepIndex).toBe(1)
    expect(state.mistakes).toBe(1)
    expect(state.completedSteps).toBe(1)
  })

  it('treats re-pressing the current note as neither progress nor a mistake', () => {
    const chord: typeof exercise = {
      ...exercise,
      steps: [{ id: 'c', notes: [60, 64, 67], fingers: [], label: 'C' }],
    }
    let state = sessionReducer(IDLE_SESSION, { type: 'start', at: 0 }, chord)
    state = sessionReducer(state, { type: 'noteOn', note: 60, at: 1 }, chord)
    const repeated = sessionReducer(state, { type: 'noteOn', note: 60, at: 2 }, chord)
    expect(repeated).toBe(state)
    expect(repeated.mistakes).toBe(0)
  })

  it('waits for every note of a chord before advancing', () => {
    // The engine is not scale-specific: a step is a SET of notes, which is what
    // lets chords and progressions reuse it untouched.
    const chord: typeof exercise = {
      ...exercise,
      steps: [
        { id: 'c', notes: [60, 64, 67], fingers: [], label: 'C' },
        { id: 'f', notes: [65, 69, 72], fingers: [], label: 'F' },
      ],
    }
    let state = sessionReducer(IDLE_SESSION, { type: 'start', at: 0 }, chord)
    for (const note of [60, 64]) {
      state = sessionReducer(state, { type: 'noteOn', note, at: 1 }, chord)
      expect(state.stepIndex).toBe(0)
    }
    state = sessionReducer(state, { type: 'noteOn', note: 67, at: 2 }, chord)
    expect(state.stepIndex).toBe(1)
    expect(state.satisfied).toEqual([])
  })

  it('asks for one press where two hands share a key', () => {
    // The first note of a scale in contrary motion: both thumbs on middle C.
    // It is listed once per hand and is one key, and waiting for it twice
    // would wait for ever — a second press of a held note is not progress.
    const unison: typeof exercise = {
      ...exercise,
      steps: [
        { id: '0', notes: [60, 60], fingers: [], label: 'C' },
        { id: '1', notes: [59, 62], fingers: [], label: 'B + D' },
      ],
    }
    let state = sessionReducer(IDLE_SESSION, { type: 'start', at: 0 }, unison)
    state = sessionReducer(state, { type: 'noteOn', note: 60, at: 1 }, unison)
    expect(state.stepIndex).toBe(1)
    expect(state.mistakes).toBe(0)
  })

  it('completes on the last step and stops advancing', () => {
    const state = playThrough(exercise.steps.length)
    expect(state.status).toBe('complete')
    expect(state.completedSteps).toBe(exercise.steps.length)
    expect(progress(exercise, state)).toBe(1)

    const after = sessionReducer(state, { type: 'noteOn', note: 60, at: 9999 }, exercise)
    expect(after).toBe(state)
  })

  it('starts over cleanly', () => {
    const played = playThrough(3)
    const restarted = sessionReducer(played, { type: 'start', at: 5000 }, exercise)
    expect(restarted.stepIndex).toBe(0)
    expect(restarted.mistakes).toBe(0)
    expect(restarted.completedSteps).toBe(0)
    expect(restarted.startedAt).toBe(5000)
  })
})

describe('accuracy', () => {
  it('is 100% before anything has been played', () => {
    // Nothing is wrong yet. Starting a player at 0% would be a lie about a
    // performance that has not happened.
    expect(accuracy(IDLE_SESSION)).toBe(1)
  })

  it('is right notes over attempts', () => {
    const state = run(
      [
        { type: 'noteOn', note: 0, at: 1 },
        { type: 'noteOn', note: exercise.steps[0]!.notes[0]!, at: 2 },
        { type: 'noteOn', note: exercise.steps[1]!.notes[0]!, at: 3 },
        { type: 'noteOn', note: exercise.steps[2]!.notes[0]!, at: 4 },
      ],
      started(),
    )
    expect(accuracy(state)).toBeCloseTo(3 / 4, 6)
  })
})

describe('tempo', () => {
  it('says nothing until there is enough to say it from', () => {
    expect(tempo(playThrough(1))).toBeNull()
    expect(tempo(playThrough(2))).toBeNull()
  })

  it('reads an even 800ms gap as 75 BPM', () => {
    expect(tempo(playThrough(6, 800))).toBe(75)
  })

  it('ignores one long pause instead of collapsing the estimate', () => {
    // A player who stops to find a note leaves one enormous gap. A mean turns
    // that into a tempo of 11 BPM that takes half a scale to recover from;
    // the median simply does not see it, which is what a listener does too.
    const events: SessionEvent[] = [{ type: 'start', at: 0 }]
    const times = [500, 1000, 1500, 2000, 12000, 12500, 13000, 13500]
    times.forEach((at, i) => {
      events.push({ type: 'noteOn', note: exercise.steps[i]!.notes[0]!, at })
    })
    expect(tempo(run(events))).toBe(120)
  })
})

describe('tempo, where the steps are not all one beat', () => {
  /** The same exercise with every step a quarter of a beat long. */
  const semiquavers: typeof exercise = {
    ...exercise,
    steps: exercise.steps.map((step) => ({ ...step, beats: 0.25 })),
  }
  const playEvery = (gapMs: number, count: number, of: typeof exercise) => {
    const events: SessionEvent[] = [{ type: 'start', at: 0 }]
    for (let i = 0; i < count; i++) {
      events.push({ type: 'noteOn', note: of.steps[i]!.notes[0]!, at: (i + 1) * gapMs })
    }
    return events.reduce((state, event) => sessionReducer(state, event, of), IDLE_SESSION)
  }

  it('reads four notes to a beat as the beat, not as four beats', () => {
    // A note every 200ms is 300 notes a minute, and 75 beats of four.
    const state = playEvery(200, 8, semiquavers)
    expect(tempo(state, semiquavers)).toBe(75)
    // Without the exercise to say so, every gap is taken for a beat.
    expect(tempo(state)).toBe(300)
  })

  it('measures each gap against the step it followed', () => {
    // A long note then short ones, played in time at 60: three beats, then
    // quarter-beats. Every gap says 60.
    const mixed: typeof exercise = {
      ...exercise,
      steps: exercise.steps.map((step, index) => ({ ...step, beats: index % 2 === 0 ? 3 : 0.5 })),
    }
    const events: SessionEvent[] = [{ type: 'start', at: 0 }]
    let at = 1000
    for (let i = 0; i < 6; i++) {
      events.push({ type: 'noteOn', note: mixed.steps[i]!.notes[0]!, at })
      at += (i % 2 === 0 ? 3 : 0.5) * 1000
    }
    const state = events.reduce((s, event) => sessionReducer(s, event, mixed), IDLE_SESSION)
    expect(tempo(state, mixed)).toBe(60)
  })
})

describe('a key played a moment early, as one is held while the next goes down', () => {
  const [first, second, third] = [0, 1, 2].map((at) => exercise.steps[at]!.notes[0]!)

  it('is right when the note waited on follows within the grace, and plays the next step', () => {
    const state = run(
      [
        { type: 'noteOn', note: second!, at: 1000 },
        { type: 'noteOn', note: first!, at: 1000 + EARLY_GRACE_MS },
      ],
      started(),
    )
    expect(state.mistakes).toBe(0)
    expect(state.wrongNotes).toEqual({})
    // Both steps played: the early key is not pressed twice.
    expect(state.stepIndex).toBe(2)
    expect(accuracy(state)).toBe(1)
    // And it is used once: the step after waits for its own key.
    expect(run([{ type: 'noteOn', note: third!, at: 1300 }], state).stepIndex).toBe(3)
  })

  it('is wrong when the note waited on comes later than that', () => {
    const state = run(
      [
        { type: 'noteOn', note: second!, at: 1000 },
        { type: 'noteOn', note: first!, at: 1001 + EARLY_GRACE_MS },
      ],
      started(),
    )
    expect(state.mistakes).toBe(1)
    expect(state.stepIndex).toBe(1)
  })

  it('is wrong when it is not the next step’s key', () => {
    const state = run(
      [
        { type: 'noteOn', note: third!, at: 1000 },
        { type: 'noteOn', note: first!, at: 1050 },
      ],
      started(),
    )
    expect(state.mistakes).toBe(1)
    expect(state.stepIndex).toBe(1)
  })
})

describe('wrong-note flashes', () => {
  it('expire without touching anything else', () => {
    const state = run(
      [
        { type: 'noteOn', note: 0, at: 100 },
        { type: 'noteOn', note: 1, at: 900 },
      ],
      started(),
    )
    expect(Object.keys(state.wrongNotes)).toHaveLength(2)

    const expired = sessionReducer(state, { type: 'expireWrong', before: 500 }, exercise)
    expect(Object.keys(expired.wrongNotes)).toEqual(['1'])
    expect(expired.mistakes).toBe(2)
  })

  it('returns the same object when there is nothing to expire', () => {
    // Cheap, and it keeps a 60Hz expiry timer from re-rendering the keyboard.
    const state = started()
    expect(sessionReducer(state, { type: 'expireWrong', before: 1 }, exercise)).toBe(state)
  })
})

describe('selectors', () => {
  it('reports the current and upcoming steps', () => {
    const state = playThrough(2)
    expect(currentStep(exercise, state)?.label).toBe(exercise.steps[2]!.label)
    expect(upcomingSteps(exercise, state, 3).map((s) => s.label)).toEqual(
      exercise.steps.slice(3, 6).map((s) => s.label),
    )
  })

  it('moves on from a step that went by unplayed, counting it missed and against accuracy', () => {
    const second = exercise.steps[1]!.notes[0]!
    const state = run(
      [
        { type: 'miss', at: 900 },
        { type: 'noteOn', note: second, at: 1700 },
      ],
      started(),
    )
    expect(state.stepIndex).toBe(2)
    expect(state.completedSteps).toBe(2)
    expect(state.missedSteps).toEqual([0])
    // Step n's time is still at stepTimes[n].
    expect(state.stepTimes).toEqual([900, 1700])
    expect(accuracy(state)).toBe(0.5)
  })

  it('ends the run when the last step goes by unplayed', () => {
    const events: SessionEvent[] = exercise.steps.map((_, i) => ({ type: 'miss', at: i * 100 }))
    const state = run(events, started())
    expect(state.status).toBe('complete')
    expect(state.missedSteps).toHaveLength(exercise.steps.length)
    expect(accuracy(state)).toBe(0)
  })

  it('goes to a step when the music is moved, starting the score again from there', () => {
    const state = run(
      [
        { type: 'noteOn', note: 0, at: 100 },
        { type: 'miss', at: 900 },
        { type: 'seek', step: 4, at: 2000 },
      ],
      started(),
    )
    expect(state).toMatchObject({ status: 'running', stepIndex: 4, completedSteps: 4, mistakes: 0 })
    expect(state.missedSteps).toEqual([])
    expect(state.startedAt).toBe(2000)
    // A run not started has nowhere to go.
    expect(run([{ type: 'seek', step: 4, at: 0 }]).status).toBe('idle')
  })
})
