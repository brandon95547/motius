import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { tempo, type LessonExerciseId } from '@motius/shared'
import { useLearningStore } from '@/state/learning-store'

/**
 * The annotation map is the entire interface between the learning system and
 * the keyboard. If it is wrong, the right key does not light up — and no test
 * of the engine underneath would notice, because the engine is fine.
 */

const store = () => useLearningStore.getState()
const roles = () =>
  Object.entries(store().annotations).map(([note, annotation]) => [Number(note), annotation.role])
const roleOf = (note: number) => store().annotations[note]?.role
const notes = () => store().exercise!.notes

/** Puts a lesson on the keys, once its section has loaded, with no run going. */
const open = async (lesson: LessonExerciseId) => {
  store().setTopic('lesson')
  store().setLesson(lesson)
  await vi.waitFor(() => expect(store().exercise?.id).toBe(`lesson:${lesson}`))
}

// Notes A to G: the left hand up from A to A, then the right hand from that A
// to the next, one key a step and every finger from the fingering system.
beforeEach(async () => {
  useLearningStore.setState({ autoTempo: false })
  await open('notes-a-through-g')
  store().setMode('learn')
})

describe('learn mode', () => {
  it('marks the first step as the target and the rest as upcoming', () => {
    const [first, second] = notes()
    expect(roleOf(first!)).toBe('target')
    expect(roleOf(second!)).toBe('upcoming')
  })

  it('puts a recommended finger on every step it lights', () => {
    for (const note of notes()) {
      expect(store().annotations[note]?.finger).toBeGreaterThanOrEqual(1)
    }
  })

  it('shows the movement cue only on the key it applies to', () => {
    const cued = Object.values(store().annotations).filter((a) => a.cue)
    // Exactly one cue can be current at a time — the one on the target.
    expect(cued.length).toBeLessThanOrEqual(1)
    if (cued.length === 1) expect(cued[0]!.role).toBe('target')
  })

  it('moves the target forward as notes are played, and keeps the played ones lit', () => {
    const [first, second] = notes()
    store().start()
    store().noteOn(first!)

    expect(roleOf(second!)).toBe('target')
    // The scale does not empty out behind you: played keys stay lit, in the
    // same shade as those to come.
    expect(roleOf(first!)).toBe('upcoming')
    expect(store().annotations[first!]?.finger).toBeUndefined()
  })

  it('does not move the target on a wrong note, and flashes it instead', () => {
    const [first] = notes()
    store().start()
    store().noteOn(first! + 1)

    expect(roleOf(first!)).toBe('target')
    expect(roleOf(first! + 1)).toBe('wrong')
    expect(store().session.mistakes).toBe(1)
  })

  it('takes a key played a moment early as right: no flash, and marked played', () => {
    const [first, second, third] = notes()
    store().start()
    store().noteOn(second!)
    store().noteOn(first!)

    expect(store().session.mistakes).toBe(0)
    expect(store().hits[second!]?.step).toBe(1)
    expect(roleOf(second!)).not.toBe('wrong')
    expect(roleOf(third!)).toBe('target')
  })

  it('ignores notes before the session is started', () => {
    store().noteOn(notes()[0]!)
    expect(store().session.completedSteps).toBe(0)
  })

  it('lights only the octaves the exercise walks', () => {
    // An A an octave below the exercise is still an A, but it is not part of
    // this run — Learn is about a specific path, not about the notes in general.
    expect(roleOf(33)).toBeUndefined()
  })
})

describe('listen mode', () => {
  // Yankee Doodle: the notes of C major, with C its home.
  beforeEach(async () => {
    store().setMode('listen')
    await open('middle-c-yankee-doodle')
  })

  it('lights every octave of the notes it plays', () => {
    expect(roleOf(36)).toBe('root') // C2
    expect(roleOf(48)).toBe('root') // C3
    expect(roleOf(38)).toBe('scale') // D2
    expect(roleOf(37)).toBeUndefined() // C♯ is not in it
  })

  it('marks the tonic differently from the rest', () => {
    const rootCount = roles().filter(([, role]) => role === 'root').length
    expect(rootCount).toBeGreaterThan(4)
  })

  it('shows no target and no finger numbers', () => {
    expect(roles().some(([, role]) => role === 'target')).toBe(false)
    expect(Object.values(store().annotations).some((a) => a.finger !== undefined)).toBe(false)
  })

  it('names every lit key with its spelled note', async () => {
    await open('two-black-key-groups')
    // The group of two is C♯ and D♯ in this lesson, not D♭ and E♭.
    const names = new Set(Object.values(store().annotations).map((a) => a.label))
    expect(names).toContain('D♯')
    expect(names).not.toContain('E♭')
  })
})

describe('practice mode', () => {
  beforeEach(() => store().setMode('practice'))

  it('takes the guidance away entirely', () => {
    expect(Object.keys(store().annotations)).toHaveLength(0)
  })

  it('still keeps score', () => {
    const [first] = notes()
    store().start()
    store().noteOn(first!)
    store().noteOn(first!) // wrong now — the step has moved on
    expect(store().session.completedSteps).toBe(1)
    expect(store().session.mistakes).toBe(1)
  })

  it('shows a wrong note and nothing else', () => {
    store().start()
    store().noteOn(notes()[0]! + 1)
    expect(roles()).toEqual([[notes()[0]! + 1, 'wrong']])
  })
})

describe('changing the exercise', () => {
  it('starts over on another lesson rather than carrying the score across', async () => {
    store().start()
    store().noteOn(notes()[0]!)
    expect(store().session.completedSteps).toBe(1)

    await open('finding-c-and-f')
    expect(store().session.completedSteps).toBe(0)
    expect(store().session.stepIndex).toBe(0)
  })

  it('ends the run when the guidance level changes', () => {
    // Half a lesson learned with the answers on screen is not half a lesson
    // practised, and one score covering both would say it was.
    store().start()
    store().noteOn(notes()[0]!)
    store().setMode('practice')
    expect(store().session.status).toBe('idle')
  })

  it('builds nothing on Songs, which plays its own, and the lesson again on the way back', () => {
    store().setTopic('songs')
    expect(store().exercise).toBeNull()
    expect(Object.keys(store().annotations)).toHaveLength(0)

    store().setTopic('lesson')
    expect(store().exercise?.id).toBe('lesson:notes-a-through-g')
    expect(Object.keys(store().annotations).length).toBeGreaterThan(0)
  })
})

describe('auto tempo', () => {
  // The engine reads the clock, so the clock has to be real enough to read.
  // Playing every note in the same millisecond produces no measurable tempo at
  // all — which is itself correct, and is why this needs fake timers rather
  // than a looser assertion.
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  /** Plays the whole exercise correctly, one note every `gap` ms. */
  const playCleanly = (gap: number) => {
    store().start()
    for (const note of notes()) {
      vi.advanceTimersByTime(gap)
      store().noteOn(note)
    }
  }

  it('leaves the target alone when it is off', () => {
    useLearningStore.setState({ autoTempo: false, targetBpm: 72 })
    playCleanly(500)
    expect(store().targetBpm).toBe(72)
  })

  it('raises the target after a clean run at or above it', () => {
    // 500ms a note is 120 BPM, comfortably past a target of 72.
    useLearningStore.setState({ autoTempo: true, targetBpm: 72 })
    playCleanly(500)
    expect(store().targetBpm).toBe(76)
  })

  it('leaves it alone after a clean run that was slower than the target', () => {
    // Clean, but at 60 BPM against a target of 120. Nothing has been earned.
    useLearningStore.setState({ autoTempo: true, targetBpm: 120 })
    playCleanly(1000)
    expect(store().targetBpm).toBe(120)
  })

  it('eases off after a scrappy run', () => {
    useLearningStore.setState({ autoTempo: true, targetBpm: 72 })
    store().start()
    for (const note of notes()) {
      vi.advanceTimersByTime(500)
      store().noteOn(note + 1) // a wrong note before every right one
      store().noteOn(note)
    }
    expect(store().targetBpm).toBe(68)
  })

  it('moves only at the end of a run, never mid-run', () => {
    useLearningStore.setState({ autoTempo: true, targetBpm: 72 })
    store().start()
    for (const note of notes().slice(0, -1)) {
      vi.advanceTimersByTime(500)
      store().noteOn(note)
    }
    expect(store().targetBpm).toBe(72)
  })
})

/**
 * A group of black keys is a step of more than one note: every key of it is
 * the target at once, each with its own finger.
 */
describe('a group of keys at once', () => {
  const step = (index: number) => store().exercise!.steps[index]!

  beforeEach(() => open('two-black-key-groups'))

  it('lights every key of the group as the target, each with its finger', () => {
    const [low, high] = step(0).notes
    expect(roleOf(low!)).toBe('target')
    expect(roleOf(high!)).toBe('target')
    // The left hand's first group: 4 on the lower key, 3 on the upper.
    expect(store().annotations[low!]?.finger).toBe(4)
    expect(store().annotations[high!]?.finger).toBe(3)
  })

  it('waits for every key of the group before moving on, in either order', () => {
    const [low, high] = step(0).notes
    store().start()

    store().noteOn(high!)
    expect(store().session.stepIndex).toBe(0)
    expect(store().session.mistakes).toBe(0)

    store().noteOn(low!)
    expect(store().session.stepIndex).toBe(1)
    expect(step(1).notes.map(roleOf)).toEqual(['target', 'target'])
  })

  it('counts running ahead to the next group as a mistake, not as progress', () => {
    store().start()
    store().noteOn(step(0).notes[1]!)
    // A key of the next group while this one is not finished.
    store().noteOn(step(1).notes[1]!)
    expect(store().session.stepIndex).toBe(0)
    expect(store().session.mistakes).toBe(1)
  })
})

/**
 * The fingering system is a setting beside the music, not part of it: it puts
 * numbers on the notes the lesson already chose.
 */
describe('the fingering system', () => {
  const fingers = () => store().exercise!.steps.map((step) => step.fingers[0]!.finger)

  it('is Traditional / Orthodox unless told otherwise', () => {
    expect(store().fingeringSystem).toBe('traditional')
  })

  it('fingers a run up the white keys as the scale it begins', () => {
    // A to G as A minor: the left hand 5 4 3 2 1, then 3 over the thumb to F;
    // the right hand from A with the thumb under to D.
    expect(fingers().join('')).toBe('5432132112312345')
    expect(store().exercise!.fingerings[0]!.source).toBe('standard')
    // And it reaches the keys: the first target carries the system's finger.
    expect(store().annotations[notes()[0]!]?.finger).toBe(5)
  })

  it('re-fingers the same notes without ending the run', () => {
    store().start()
    store().noteOn(notes()[0]!)
    const before = { notes: notes(), session: store().session }

    store().setFingeringSystem('traditional')

    expect(notes()).toEqual(before.notes)
    expect(store().session).toBe(before.session)
    expect(window.localStorage.getItem('motius.fingering.system')).toBe('traditional')
  })
})

describe('the keys the player has', () => {
  afterEach(() => store().setPlayableRange(null))

  it('leaves a run alone when the exercise has not moved', () => {
    store().start()
    store().noteOn(notes()[0]!)
    const session = store().session
    store().setPlayableRange({ low: 21, high: 108 })
    expect(store().session).toBe(session)
  })
})

describe('a lesson’s tempo', () => {
  const opened = (lesson: string) =>
    vi.waitFor(() => expect(store().exercise?.id).toBe(`lesson:${lesson}`))

  it('opens at the lesson’s own, and keeps the player’s until another lesson opens', async () => {
    store().setLesson('middle-c-yankee-doodle')
    store().setTopic('lesson')
    await opened('middle-c-yankee-doodle')
    expect(store().targetBpm).toBe(52)
    store().setTargetBpm(64)
    store().setMode('learn')
    expect(store().targetBpm).toBe(64)
    store().setLesson('right-hand-jingle-bells')
    await opened('right-hand-jingle-bells')
    expect(store().targetBpm).toBe(96)
  })
  it('measures the tempo in beats, however many notes go to one', async () => {
    await open('middle-c-yankee-doodle')
    vi.useFakeTimers()
    store().setMode('practice')
    store().start()
    // Yankee Doodle at 60: an eighth is half a second.
    const steps = store().exercise!.steps
    for (const step of steps.slice(0, 14)) {
      for (const note of step.notes) store().noteOn(note)
      vi.advanceTimersByTime((step.beats ?? 1) * 1000)
    }
    expect(tempo(store().session, store().exercise)).toBe(60)
    vi.useRealTimers()
  })
})
