import { StrictMode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { IDLE_SESSION, lessonExercise, loadLessons, type Exercise } from '@motius/shared'
import { buildAnnotations } from '@/state/learning-annotations'
import { useKeyboardStore } from '@/state/keyboard-store'
import { useLearningStore } from '@/state/learning-store'

/**
 * A question by ear: the app plays its notes as the step comes up, takes no
 * answer until they have sounded, and keeps the answer off the keys.
 */

const play = vi.fn(
  (_note: number, _velocity: number, _afterMs: number, _durationMs: number) => true,
)
const stopPlayed = vi.fn()

vi.mock('@/audio/AudioProvider', () => ({
  useAudio: () => ({ play, stopPlayed, noteOn: vi.fn(), noteOff: vi.fn() }),
}))

const playSoundEffect = vi.fn()
const stopSoundEffect = vi.fn()
vi.mock('@/audio/sound-effects', () => ({ playSoundEffect, stopSoundEffect }))

const { StepPrompt } = await import('@/features/areas/StepPrompt')

const MIDDLE_C = 60
let lesson: Exercise

beforeAll(async () => {
  await loadLessons('high-or-low')
  lesson = lessonExercise('high-or-low')!
})

beforeEach(() => {
  vi.useFakeTimers()
  play.mockClear()
  playSoundEffect.mockClear()
  stopSoundEffect.mockClear()
  useLearningStore.setState({
    exercise: lesson,
    mode: 'learn',
    targetBpm: 60,
    prompting: false,
    session: { ...IDLE_SESSION, status: 'running', startedAt: 0 },
  })
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const session = () => useLearningStore.getState().session

describe('a question by ear', () => {
  it('plays middle C, then the second note a beat later, as the question comes up', () => {
    render(
      <StrictMode>
        <StepPrompt />
      </StrictMode>,
    )
    const asked = play.mock.calls.slice(-2).map(([note, , after]) => [note, after])
    expect(asked).toEqual([
      [MIDDLE_C, 500],
      [lesson.steps[0]!.prompt![1], 1500],
    ])
    expect(screen.getByText('Listen')).toBeDefined()
  })

  it('takes no answer while it plays, then takes one', () => {
    render(<StepPrompt />)
    act(() => useLearningStore.getState().noteOn(MIDDLE_C + 12))
    expect(session().stepIndex).toBe(0)
    expect(session().mistakes).toBe(0)

    act(() => void vi.advanceTimersByTime(2500))
    expect(screen.getByText(/right of middle C is higher/)).toBeDefined()
    act(() => useLearningStore.getState().noteOn(MIDDLE_C + 12))
    expect(session().stepIndex).toBe(1)
  })

  it('plays it again on Hear it again, and the next question as it comes up', () => {
    render(<StepPrompt />)
    act(() => void vi.advanceTimersByTime(2500))
    play.mockClear()
    fireEvent.click(screen.getByRole('button', { name: 'Hear it again' }))
    expect(play.mock.calls.map(([note]) => note)).toEqual(lesson.steps[0]!.prompt)

    act(() => void vi.advanceTimersByTime(2500))
    play.mockClear()
    act(() => useLearningStore.getState().noteOn(MIDDLE_C + 12))
    expect(play.mock.calls.map(([note]) => note)).toEqual(lesson.steps[1]!.prompt)
  })
})

describe('a question of higher or lower, on a card', () => {
  const answers = () =>
    screen.getAllByRole('button', { name: /^(Lower|Higher)$/ }).map((button) => button.textContent)

  it('offers Lower on the left and Higher on the right, as the keys lie', () => {
    render(<StepPrompt />)
    expect(screen.getByRole('heading', { name: 'Listen, then choose' })).toBeDefined()
    expect(answers()).toEqual(['Lower', 'Higher'])
  })

  it('lights one sound while either note plays, the same for both', () => {
    render(<StepPrompt />)
    const waves = () => [...document.querySelectorAll('.heard-card__wave')]
    const lit = () => waves().map((wave) => wave.getAttribute('data-sounding') === 'true')
    expect(lit()).toEqual([false])
    act(() => void vi.advanceTimersByTime(600))
    expect(lit()).toEqual([true])
    const first = waves()[0]!.innerHTML
    act(() => void vi.advanceTimersByTime(1000))
    expect(lit()).toEqual([true])
    expect(waves()[0]!.innerHTML).toBe(first)
    act(() => void vi.advanceTimersByTime(1000))
    expect(lit()).toEqual([false])
  })

  it('answers with the buttons as a key of that side would, a wrong side marked', () => {
    render(<StepPrompt />)
    const higher = lesson.steps[0]!.answer!.from > MIDDLE_C
    act(() => void vi.advanceTimersByTime(2500))
    fireEvent.click(screen.getByRole('button', { name: higher ? 'Lower' : 'Higher' }))
    expect(session().stepIndex).toBe(0)
    expect(session().mistakes).toBe(1)
    const wrong = screen.getByRole('button', { name: higher ? 'Lower' : 'Higher' })
    expect(wrong.getAttribute('data-result')).toBe('wrong')

    fireEvent.click(screen.getByRole('button', { name: higher ? 'Higher' : 'Lower' }))
    expect(session().stepIndex).toBe(1)
    const right = screen.getByRole('button', { name: higher ? 'Higher' : 'Lower' })
    expect(right.getAttribute('data-result')).toBe('right')
  })

  it('sounds the miss cue for a wrong answer and the right answer’s for a right one, from a button or a key', () => {
    render(<StepPrompt />)
    const higher = lesson.steps[0]!.answer!.from > MIDDLE_C
    act(() => void vi.advanceTimersByTime(2500))
    fireEvent.click(screen.getByRole('button', { name: higher ? 'Lower' : 'Higher' }))
    expect(playSoundEffect.mock.calls).toEqual([['miss']])
    fireEvent.click(screen.getByRole('button', { name: higher ? 'Higher' : 'Lower' }))
    expect(playSoundEffect.mock.calls).toEqual([['miss'], ['rightAnswer']])

    act(() => void vi.advanceTimersByTime(3500))
    playSoundEffect.mockClear()
    const next = lesson.steps[1]!.answer!.from
    act(() => useLearningStore.getState().noteOn(next))
    expect(playSoundEffect).toHaveBeenCalledWith('rightAnswer')
  })

  it('leaves room for the cue before the next question, the sound faded out till it plays', () => {
    render(<StepPrompt />)
    act(() => void vi.advanceTimersByTime(2500))
    play.mockClear()
    stopSoundEffect.mockClear()
    act(() => useLearningStore.getState().noteOn(lesson.steps[0]!.answer!.from))
    expect(play.mock.calls.map(([note, , after]) => [note, after])).toEqual([
      [MIDDLE_C, 1200],
      [lesson.steps[1]!.prompt![1], 2200],
    ])
    const resting = () =>
      document.querySelector('.heard-card__wave-room')!.getAttribute('data-resting')
    expect(stopSoundEffect).not.toHaveBeenCalled()
    expect(resting()).toBe('true')
    act(() => void vi.advanceTimersByTime(1200))
    expect(stopSoundEffect).toHaveBeenCalledWith('rightAnswer')
    expect(resting()).toBe('false')
  })

  it('takes no answer from the buttons while the question plays', () => {
    render(<StepPrompt />)
    expect(screen.getByRole('button', { name: 'Higher' }).hasAttribute('disabled')).toBe(true)
    expect(screen.getByRole('button', { name: 'Hear it again' }).hasAttribute('disabled')).toBe(
      true,
    )
  })
})

describe('what to do, on the stage', () => {
  it('says Listen while the question plays, then the step’s own few words', async () => {
    await loadLessons('pitch-recognition')
    const tunes = lessonExercise('pitch-recognition')!
    act(() => useLearningStore.setState({ exercise: tunes }))
    render(<StepPrompt />)
    const said = () => document.querySelector('.step-prompt__say')!.textContent
    expect(said()).toBe('Listen')
    act(() => void vi.advanceTimersByTime(2500))
    expect(said()).toBe('Play the second note')
  })

  it('sounds the miss cue for a wrong key, and nothing for the right one', async () => {
    await loadLessons('pitch-recognition')
    const tunes = lessonExercise('pitch-recognition')!
    act(() => useLearningStore.setState({ exercise: tunes }))
    render(<StepPrompt />)
    act(() => void vi.advanceTimersByTime(2500))
    const step = useLearningStore.getState().exercise!.steps[0]!
    const right = step.answer!.from
    act(() => useLearningStore.getState().noteOn(right + 1))
    expect(playSoundEffect.mock.calls).toEqual([['miss']])
    act(() => useLearningStore.getState().noteOn(right))
    expect(playSoundEffect.mock.calls).toEqual([['miss']])
  })
})

describe('the question on the keys', () => {
  const lit = () => Object.keys(useKeyboardStore.getState().active).map(Number)

  const findTheNote = async (mode: 'learn' | 'practice') => {
    await loadLessons('pitch-recognition')
    const tunes = lessonExercise('pitch-recognition')!
    act(() => useLearningStore.setState({ exercise: tunes, mode }))
    useKeyboardStore.setState({ active: {} })
    render(<StepPrompt />)
    return tunes.steps[0]!.prompt!
  }

  it('lights each note as it plays in Lesson mode, and lets it go', async () => {
    const [first, second] = await findTheNote('learn')
    act(() => void vi.advanceTimersByTime(600))
    expect(lit()).toEqual([first])
    act(() => void vi.advanceTimersByTime(1000))
    expect(lit()).toEqual([second])
    act(() => void vi.advanceTimersByTime(1000))
    expect(lit()).toEqual([])
  })

  it('lights nothing in Practice, where the ear is left to find it', async () => {
    await findTheNote('practice')
    act(() => void vi.advanceTimersByTime(600))
    expect(lit()).toEqual([])
  })

  it('lets go of a lit key when the question stops part way', async () => {
    await findTheNote('learn')
    act(() => void vi.advanceTimersByTime(600))
    expect(lit()).toHaveLength(1)
    cleanup()
    expect(lit()).toEqual([])
  })

  it('never lights a question of which way, whose key would be its answer', () => {
    useKeyboardStore.setState({ active: {} })
    render(<StepPrompt />)
    act(() => void vi.advanceTimersByTime(600))
    expect(lit()).toEqual([])
  })
})

describe('a tune to play back', () => {
  it('is played once, as its first note is asked for, and not again for the rest', async () => {
    await loadLessons('pitch-recognition')
    const tunes = lessonExercise('pitch-recognition')!
    const first = tunes.steps.findIndex((step) => step.prompt!.length > 2)
    act(() =>
      useLearningStore.setState({
        exercise: tunes,
        session: { ...IDLE_SESSION, status: 'running', startedAt: 0, stepIndex: first },
      }),
    )
    play.mockClear()
    render(<StepPrompt />)
    const tune = tunes.steps[first]!.prompt!
    expect(play.mock.calls.map(([note]) => note)).toEqual(tune)
    act(() => void vi.advanceTimersByTime(500 + tune.length * 1000))
    play.mockClear()
    act(() => useLearningStore.getState().noteOn(tune[0]!))
    expect(useLearningStore.getState().session.stepIndex).toBe(first + 1)
    expect(play).not.toHaveBeenCalled()
  })
})

describe('the keys during a question', () => {
  it('mark middle C, and not the answer', () => {
    const marks = buildAnnotations(lesson, 'learn', { ...IDLE_SESSION, status: 'running' })
    expect(marks).toEqual({ [MIDDLE_C]: { role: 'root', label: 'C' } })
  })

  it('keep middle C marked in Practice, which hides everything else', () => {
    const marks = buildAnnotations(lesson, 'practice', { ...IDLE_SESSION, status: 'running' })
    expect(marks).toEqual({ [MIDDLE_C]: { role: 'root', label: 'C' } })
  })

  it('wash a stretch a step asks for when it is no question', () => {
    const plain: Exercise = {
      ...lesson,
      steps: [{ ...lesson.steps[0]!, prompt: undefined, answer: { from: 61, to: 64 } }],
    }
    const marks = buildAnnotations(plain, 'learn', { ...IDLE_SESSION, status: 'running' })
    expect([61, 62, 63, 64].map((note) => marks[note]?.role)).toEqual([
      'scale',
      'scale',
      'scale',
      'scale',
    ])
  })
})
