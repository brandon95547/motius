import * as React from 'react'
import { directionAsked, lessonAbout, type LearningMode } from '@motius/shared'
import { Check, Gamepad2, GraduationCap, Info, Lightbulb, Trophy, X } from 'lucide-react'
import { BarButton } from '@/ui/BarButton'
import { Button, IconButton, StartButton } from '@/ui/Button'
import { Dialog } from '@/ui/Dialog'
import { Disclosure } from '@/ui/Disclosure'
import { Drawer } from '@/ui/Drawer'
import { bestOf, percent, useScoredRuns, type Played } from '@/state/history-store'
import { introHidden, showIntroNextTime } from '@/state/lesson-intros'
import { useLearningStore } from '@/state/learning-store'
import { panelActions, usePanelStore } from '@/state/panel-store'
import {
  COMING_SOON,
  gamePlace,
  type GameId,
  type Lesson,
  type Section,
} from '@/lib/outline/outline'
import { pageActions } from '@/state/page-store'
import { FingerNumbers, FingerNumbersShown } from './FingerNumbers'
import { DrawingCards } from './DrawingCards'
import { KeyChart } from './KeyChart'
import { Narration } from '@/ui/Narration'
import { resultsActions } from './results-store'
import { chapterOf, closeLessons, go, keyOf, SectionProgress, useHere } from './lesson-here'
import { remindThenRun, useHandsReminder } from '@/state/hands-reminder'
import { requestPlay } from '@/state/play-request'
import { MODE_ICONS } from '@/ui/mode-icons'
import { create } from 'zustand'
import { askChallenge, reachedChallengeStep } from '@/state/challenges'

/**
 * A section's stage: a written lesson's introduction in a dialog, and the
 * section's lessons in a sheet from the right, opened from the bar's tools.
 *
 * The stage is where a section opens, so a player is two choices from the
 * dashboard to the keys however deep the outline goes. The topics under the
 * section are the list's chapters, not pages of cards to get through first.
 * The list slides in over the stage rather than standing beside it, so the
 * staff and the keys keep the whole width. A written lesson says what it asks
 * and plays in Listen, Learn and Practice from the bar; one not written yet
 * says so, and the keys are free to play. How a run of it went is in
 * `LessonResults`.
 */

/**
 * The lessons a chapter at a time, in the outline's order. Where a section has
 * lessons of its own among its topics, a run of them is headed with the
 * section's name, so it does not read as the end of the topic before it.
 */
function chapters(section: Section, lessons: readonly Lesson[]) {
  const topical = lessons.some((lesson) => lesson.topics.length > 0)
  const runs: { title: string; lessons: Lesson[] }[] = []
  for (const lesson of lessons) {
    const title = chapterOf(lesson) || (topical ? section.label : '')
    const last = runs[runs.length - 1]
    if (last && last.title === title) last.lessons.push(lesson)
    else runs.push({ title, lessons: [lesson] })
  }
  return runs
}

/**
 * The bar's way into the section's lessons: a cap, in the tools beside About
 * this lesson. The sheet comes in from the right, the side it is opened from.
 */
export function LessonsButton({ className }: { className?: string }) {
  const here = useHere()
  const open = usePanelStore((state) => state.panel === 'lessons')
  if (!here) return null
  return (
    <BarButton
      className={className}
      look="icon"
      label={`${here.section.label} lessons`}
      icon={<GraduationCap size={18} className="lessons-icon" aria-hidden />}
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={() => (open ? panelActions.close() : panelActions.open('lessons'))}
    />
  )
}

/**
 * How many lessons a list shows with every chapter open. A longer one folds
 * them, one open at a time, so it fits the sheet without a long scroll; a
 * short one is read in a glance as it is. From 11, so Keyboard Layout and
 * Fingers & Hands fold as Intervals does (the user, 2026-12-03; it was 15).
 */
const FOLD_OVER = 10

/** The section's lessons, by chapter, the one that is up marked. */
export function LessonsDrawer() {
  const here = useHere()
  const open = usePanelStore((state) => state.panel === 'lessons')
  const runs = useScoredRuns()
  const current = here?.lessons[here.index]
  const runsOf = here ? chapters(here.section, here.lessons) : []
  const folds = (here?.lessons.length ?? 0) > FOLD_OVER && runsOf.length > 1
  const upIn = runsOf.findIndex((chapter) => current && chapter.lessons.includes(current))
  // The chapter open: the one the lesson up is in, each time the sheet opens.
  const [shown, setShown] = React.useState<number | null>(upIn)
  React.useEffect(() => {
    if (open) setShown(upIn)
  }, [open, upIn])
  if (!here) return null
  const count = here.lessons.length

  const list = (lessons: readonly Lesson[]) => (
    <ol>
      {lessons.map((lesson) => (
        // Numbered through the section, not the chapter: the card says "4 of 10".
        <li key={lesson.path.join('/')}>
          <button
            type="button"
            className="lesson-list__item"
            aria-current={lesson === current ? 'step' : undefined}
            onClick={() => go(here, lesson)}
          >
            <span className="lesson-list__number" aria-hidden>
              {String(here.lessons.indexOf(lesson) + 1).padStart(2, '0')}
            </span>
            <span className="lesson-list__name">{lesson.lesson.label}</span>
            <Best record={bestOf(runs, keyOf(here, lesson))} />
          </button>
        </li>
      ))}
    </ol>
  )

  return (
    <Drawer
      side="right"
      fit
      open={open}
      onClose={closeLessons}
      title={here.section.label}
      description={`${count} ${count === 1 ? 'lesson' : 'lessons'}`}
    >
      <nav className="lesson-list" data-accent={here.section.accent} aria-label="Lessons">
        {runsOf.map((chapter, index) => {
          if (!folds) {
            return (
              <section key={index} className="lesson-list__chapter">
                {chapter.title && <h3 className="lesson-list__chapter-title">{chapter.title}</h3>}
                {list(chapter.lessons)}
              </section>
            )
          }
          const done = chapter.lessons.filter((lesson) => bestOf(runs, keyOf(here, lesson))).length
          return (
            <Disclosure
              key={index}
              className="lesson-list__chapter"
              heading="h3"
              triggerClassName="lesson-list__fold"
              label={chapter.title}
              aside={
                <span className="lesson-list__fold-count" data-tabular>
                  <span className="sr-only">, </span>
                  {done} / {chapter.lessons.length}
                  <span className="sr-only"> done</span>
                </span>
              }
              open={shown === index}
              onOpenChange={(opened) => setShown(opened ? index : null)}
            >
              {list(chapter.lessons)}
            </Disclosure>
          )
        })}
        {here.section.games?.map((game) => (
          <PlayGame key={game} game={game} />
        ))}
      </nav>
    </Drawer>
  )
}

/**
 * A game that practices the section's lessons, after them and outside their
 * chapters, a game's icon before its name (the user, 2026-12-03). It opens the
 * game where it is played, in Training Camp.
 */
function PlayGame({ game }: { game: GameId }) {
  const place = gamePlace(game)
  if (!place) return null
  return (
    <button
      type="button"
      className="lesson-list__item lesson-list__game"
      onClick={() => {
        closeLessons()
        pageActions.openLesson(place.category, place.path)
      }}
    >
      <Gamepad2 size={18} aria-hidden />
      <span className="lesson-list__name">Play {place.section.label}</span>
    </button>
  )
}

/**
 * A lesson's best score beside its name, once it has been played: a summary of
 * its history, which Progress holds whole.
 */
function Best({ record }: { record: Played | null }) {
  if (!record) return null
  return (
    <span className="lesson-list__best" data-tabular>
      <Check size={14} aria-hidden />
      <span className="sr-only">Best </span>
      {percent(record.best.accuracy)}
    </span>
  )
}

/**
 * A written lesson's introduction: what it asks, as a teacher would say it
 * before the student starts — short. The app's own dialog, in the middle of
 * the screen. It goes when it is closed or a run starts — from it or from the
 * bar — and stays gone for that lesson: from then on the staff and the keys
 * are the player's. "Show lesson instructions next time", ticked unless the player unticks it,
 * brings it back on the next visit; unticked, that lesson opens straight on
 * the stage from then on, on this device. "About this lesson" on the bar opens
 * it again whenever it is wanted, its box as the player left it. A lesson not
 * written yet has nothing to say, and is a tag in the corner of the stage that
 * says so.
 *
 * The lessons before and after are a step either side of "Lesson 2 of 10"
 * at its top (`SectionProgress`); the end of a run has its own way on
 * (`LessonResults`), and the sheet's list goes anywhere.
 */
export function LessonIntro() {
  const here = useHere()
  const running = useLearningStore((state) => state.session.status !== 'idle')
  // A run of this lesson finished, and the player still on it: its results are
  // one click away from here.
  const finished = useLearningStore((state) => state.session.status === 'complete')
  const [closed, setClosed] = React.useState<string | null>(null)
  // The exercise on the keys: the introduction is read once it has loaded.
  const onKeys = useLearningStore((state) => state.exercise !== null)
  // A lesson answered by choosing has nothing to play, so no fingers to see:
  // one of options, or of Higher or Lower (High or low?).
  const chooses = useLearningStore((state) => {
    const first = state.exercise?.steps[0]
    return Boolean(first?.choice) || directionAsked(first) !== null
  })
  const [showNext, setShowNext] = React.useState(true)
  const asked = usePanelStore((state) => state.panel === 'lesson')
  // The lesson's whole address: its category, then the way down to it.
  const path = here?.lessons[here.index]?.path
  const key = here && path ? [here.category.id, ...path].join('/') : undefined
  React.useEffect(() => {
    if (running && key) setClosed(key)
  }, [running, key])
  // The box says what the player last said for this lesson: ticked, unless
  // they unticked it.
  React.useEffect(() => {
    if (key) setShowNext(!introHidden(key))
  }, [key, asked])
  if (!here || !key) return null
  const lesson = here.lessons[here.index]!
  // Content, loaded with the lesson's section: here once its exercise is.
  const about = lesson.lesson.exercise && onKeys ? lessonAbout(lesson.lesson.exercise) : null
  if (!about) return null
  // A lesson with a chart of names, or of questions to choose, has nothing to finger.
  const fingered = !about.keyChart && !chooses
  const open = asked || (closed !== key && !introHidden(key))

  const close = () => {
    showIntroNextTime(key, showNext)
    setClosed(key)
    if (usePanelStore.getState().panel === 'lesson') panelActions.close()
  }
  // Listen has no run: the lesson begins in Lesson mode, as a teacher would
  // begin it, a step at a time.
  const start = () => {
    close()
    const learning = useLearningStore.getState()
    if (learning.mode !== 'learn') learning.setMode('learn')
    remindThenRun(() => useLearningStore.getState().start())
  }

  return (
    <>
      <IntroShown shown={open} />
      <Dialog
        open={open}
        onClose={close}
        eyebrow={chapterOf(lesson) || here.section.label}
        title={lesson.lesson.label}
        showNext={{
          label: 'Show lesson instructions next time',
          checked: showNext,
          onChange: setShowNext,
        }}
        footer={
          <>
            {finished && (
              <Button
                variant="outlined"
                startIcon={<Trophy size={18} />}
                onClick={() => {
                  close()
                  resultsActions.open()
                }}
              >
                See results
              </Button>
            )}
            {/* Read again during a run: nothing to start, only to go back to. */}
            {running && !finished ? (
              <Button onClick={close}>Close</Button>
            ) : (
              <StartButton onClick={start}>Start lesson</StartButton>
            )}
          </>
        }
      >
        <div className="lesson-intro" data-chart={about.keyChart !== undefined}>
          <SectionProgress here={here} thin />
          <section className="lesson-intro__part">
            <div className="lesson-intro__head">
              <h3 className="lesson-intro__heading">Your objective</h3>
              <div className="lesson-intro__actions">
                {/* Until every lesson has its reminder, Finger numbers waits here where one has none. */}
                {!about.remember && fingered && <FingerNumbers>Finger numbers</FingerNumbers>}
                {about.narration && <Narration file={about.narration} open={open} />}
              </div>
            </div>
            <p>{about.objective}</p>
          </section>
          {about.keyChart && <KeyChart chart={about.keyChart} />}
          {about.drawings && <DrawingCards drawings={about.drawings} />}
          {about.remember && (
            <div className="lesson-intro__remember">
              <Lightbulb size={20} aria-hidden />
              {/* Not a <p>: the finger chart opens inside it. */}
              <div>
                <strong>Remember: </strong>
                {about.remember}
                {/* What the numbers on the notes mean, for whoever looks: a link
                  to the hands, unless they are drawn below. */}
                {fingered && !about.fingerChart && (
                  <>
                    {' '}
                    See <FingerNumbers>finger numbers</FingerNumbers> here.
                  </>
                )}
              </div>
            </div>
          )}
          {fingered && about.fingerChart && <FingerNumbersShown when={open} />}
        </div>
      </Dialog>
    </>
  )
}

/** The bar's way back to a written lesson's introduction, at any time. */
/** Whether the lesson up has an introduction to open again. */
export function useHasLessonAbout() {
  const here = useHere()
  return Boolean(here?.lessons[here.index]?.lesson.exercise)
}

/**
 * Opens the lesson's introduction again; or, during a run that has reached a
 * challenge, that challenge — the part the player is on — with the
 * introduction a click from it.
 */
export function openLessonAbout() {
  const challenge = reachedChallengeStep()
  if (challenge !== null) askChallenge(challenge)
  else panelActions.open('lesson')
}

export function LessonAboutButton({ className }: { className?: string }) {
  const here = useHere()
  if (!here?.lessons[here.index]?.lesson.exercise) return null
  return (
    <BarButton
      className={className}
      look="icon"
      label="About this lesson"
      icon={<Info size={18} aria-hidden />}
      onClick={openLessonAbout}
    />
  )
}

/** A lesson not written yet, said in the corner of the stage. */
export function LessonSoon() {
  const here = useHere()
  const up = here?.lessons[here.index]?.lesson
  if (!up || up.exercise || up.game) return null
  return <span className="stage-pill lesson-soon">{COMING_SOON}</span>
}

/** Whether a lesson's introduction is up: the Start card waits behind it. */
const useIntroShown = create<{ readonly shown: boolean }>(() => ({ shown: false }))

function IntroShown({ shown }: { shown: boolean }) {
  React.useEffect(() => {
    useIntroShown.setState({ shown })
    return () => useIntroShown.setState({ shown: false })
  }, [shown])
  return null
}

/** What each mode does once started, said on the stage's Start card. */
const READY: Record<LearningMode, { title: string; text: string }> = {
  listen: { title: 'Listen', text: 'Hear the lesson played through, every note lit.' },
  learn: { title: 'Lesson', text: 'Play each step. The lesson waits for you.' },
  practice: { title: 'Practice', text: 'Play it through at the tempo while Motius keeps score.' },
}

/**
 * A written lesson's stage before anything has begun — its introduction
 * closed without Start lesson, or set not to show — says how to begin in a
 * card in the middle: the mode chosen in the bar, what it does, and Start,
 * which presses the bar's Play (`requestPlay`), so it is right for Listen,
 * Lesson and Practice alike (the user, 2026-12-04). It is not a dialog: the
 * bar stays live, and choosing another mode there changes the card. It goes
 * once a run or Listen begins; closed, it stays away until the mode or the
 * lesson changes.
 */
export function ReadyToStart() {
  const here = useHere()
  const mode = useLearningStore((state) => state.mode)
  const waiting = useLearningStore(
    (state) =>
      (state.exercise?.steps.length ?? 0) > 0 &&
      state.session.status === 'idle' &&
      state.demoStepIndex === null,
  )
  const introShown = useIntroShown((state) => state.shown)
  const reminding = useHandsReminder((state) => state.waiting !== null)
  const [closed, setClosed] = React.useState<string | null>(null)
  const up = here?.lessons[here.index]
  if (!here || !up?.lesson.exercise || !waiting || introShown || reminding) return null
  const key = `${keyOf(here, up)}|${mode}`
  if (closed === key) return null
  const ready = READY[mode]
  const Icon = MODE_ICONS[mode]
  return (
    <section className="ready-card" aria-label={`Start ${ready.title}`}>
      <header className="ready-card__head">
        <span className="ready-card__icon">
          <Icon size={20} aria-hidden />
        </span>
        <h2 className="ready-card__title">{ready.title}</h2>
        <IconButton label="Close" icon={<X />} size="sm" onClick={() => setClosed(key)} />
      </header>
      <p className="ready-card__text">{ready.text}</p>
      <div className="ready-card__foot">
        <span className="ready-card__hint">
          or press <kbd>Space</kbd>
        </span>
        <StartButton onClick={requestPlay}>Start</StartButton>
      </div>
    </section>
  )
}
