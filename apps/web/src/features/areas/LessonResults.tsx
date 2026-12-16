import * as React from 'react'
import {
  ArrowRight,
  CircleSlash,
  Crosshair,
  Gauge,
  Layers,
  LibraryBig,
  RotateCcw,
  Trophy,
} from 'lucide-react'
import { accuracy, lessonAbout, stepsCalled } from '@motius/shared'
import { Button } from '@/ui/Button'
import { Dialog } from '@/ui/Dialog'
import { lazyExport, OnDemand } from '@/ui/OnDemand'
import { SegmentBar } from '@/ui/SegmentBar'
import { bestOf, percent, useScoredRuns } from '@/state/history-store'
import { useLearningStore } from '@/state/learning-store'
import { HOME } from '@/lib/outline/outline'
import { pageActions } from '@/state/page-store'
import { resultsActions, useResultsStore } from './results-store'
import { go, keyOf, useHere, useSectionPlayed, type Here } from './lesson-here'

/**
 * The end of a lesson's run, laid out as the user designed it (2026-12-14):
 * which lesson it was and how far through the section the player is in lit
 * blocks, the run's score as a ring colored by how good it is, what it was made of and the best so far, the badge to aim for, and
 * two ways on — to try again, or the next lesson; after the last, back to the
 * unit the section is in, which is where the next section starts, or, after a
 * unit's last section, back to Home, to pick the next unit. The lesson
 * before is an arrow in the introduction.
 * Closed, it stays closed until the next run ends, or the lesson's
 * introduction opens it again (See results).
 */
const LessonBadges = lazyExport(() => import('./goal-lines'), 'LessonBadges')
const LessonFanfare = lazyExport(() => import('./goal-lines'), 'LessonFanfare')

export function LessonComplete() {
  const here = useHere()
  const session = useLearningStore((state) => state.session)
  const exercise = useLearningStore((state) => state.exercise)
  const start = useLearningStore((state) => state.start)
  const runs = useScoredRuns()
  const closed = useResultsStore((state) => state.closed)
  const complete = session.status === 'complete'
  React.useEffect(() => {
    if (!complete) resultsActions.open()
  }, [complete])
  const lesson = here?.lessons[here.index]
  if (!here || !lesson || !exercise) return null
  const after = here.lessons[here.index + 1]
  const nextSection = sectionAfter(here)
  // This run is in it already: it is kept the moment it ends.
  const record = bestOf(runs, keyOf(here, lesson))
  const missed = session.missedSteps.length

  return (
    <>
      {/* The sound the lesson ends on, loaded with the lesson so it is ready. */}
      <OnDemand when>
        <LessonFanfare />
      </OnDemand>
      <Dialog
        open={complete && !closed}
        onClose={resultsActions.close}
        title={`Lesson ${here.index + 1} results`}
        description={lesson.lesson.label}
        footer={
          <>
            <Button variant="outlined" startIcon={<RotateCcw size={18} />} onClick={start}>
              Try again
            </Button>
            {after ? (
              <Button
                endIcon={<ArrowRight size={18} />}
                title={after.lesson.label}
                onClick={() => go(here, after)}
              >
                Next lesson
              </Button>
            ) : nextSection ? (
              <Button
                startIcon={<LibraryBig size={18} />}
                onClick={() => {
                  // Its unit's page points on to the section after this one,
                  // whatever was played before: that is where to go next.
                  resultsActions.pointTo(nextSection.id)
                  pageActions.openCategory(here.category)
                }}
              >
                Back to {here.category.label}
              </Button>
            ) : (
              // The unit's last section: nothing in it comes next, so Home,
              // where the player picks the next unit (the user, 2026-12-15).
              <Button startIcon={<HOME.icon size={18} />} onClick={pageActions.openDashboard}>
                Back to {HOME.label}
              </Button>
            )}
          </>
        }
      >
        <div className="lesson-results" data-tabular>
          <SectionBlocks here={here} />

          <div className="lesson-results__score">
            <AccuracyRing value={accuracy(session)} />
            <dl className="lesson-results__stats">
              <Stat
                icon={<Layers size={24} aria-hidden />}
                value={exercise.steps.length}
                label={`${capitalized(stepsCalled(exercise))} played`}
              />
              <Stat
                icon={<Crosshair size={24} aria-hidden />}
                value={session.mistakes}
                label={session.mistakes === 1 ? 'Wrong note' : 'Wrong notes'}
              />
              {missed > 0 && (
                <Stat icon={<CircleSlash size={24} aria-hidden />} value={missed} label="Missed" />
              )}
              {record && (
                <Stat
                  icon={<Trophy size={24} aria-hidden />}
                  value={percent(record.best.accuracy)}
                  label={`Your best (${record.tries}\u00a0${record.tries === 1 ? 'try' : 'tries'})`}
                />
              )}
            </dl>
          </div>

          {/* What to aim for next, side by side: a second card adds no height. */}
          <div className="lesson-results__goals">
            {/* The badges this run earned, or the next: loaded with the first results shown. */}
            <OnDemand when={complete}>
              <LessonBadges />
            </OnDemand>

            {lesson.lesson.exercise && (
              <TempoChallenge bpm={lessonAbout(lesson.lesson.exercise)?.tempoChallenge} />
            )}
          </div>
        </div>
      </Dialog>
    </>
  )
}

const capitalized = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)

/**
 * The section by name, and a block for each of its lessons: those played lit,
 * the one just finished white, so where the player is and how much is done
 * never read as one thing (the user, 2026-12-14).
 */
function SectionBlocks({ here }: { here: Here }) {
  const { done, total, played } = useSectionPlayed(here)
  return (
    <div className="lesson-results__section">
      <div className="lesson-results__section-words">
        <span className="lesson-results__section-name">{here.section.label}</span>
        <span>
          {done} of {total} played
        </span>
      </div>
      <SegmentBar
        done={done}
        total={total}
        isDone={(index) => played[index]!}
        current={here.index}
        label={`Lessons played in ${here.section.label}`}
      />
    </div>
  )
}

/** One thing the run was made of: its number large by its icon, what it counts under it. */
function Stat({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode
  value: React.ReactNode
  label: string
}) {
  return (
    <div className="lesson-results__stat">
      <dd className="lesson-results__stat-value">
        {icon}
        {value}
      </dd>
      <dt>{label}</dt>
    </div>
  )
}

/** The section after this one in its category, if there is one. */
const sectionAfter = (here: Here) => {
  const sections = here.category.sections
  return sections[sections.findIndex((each) => each.id === here.section.id) + 1]
}

/**
 * Where a lesson asks for it, a faster tempo to try next: turned on the bar's
 * Tempo, the one place it is set, then played again with Try again. Met once
 * the run was played at it or faster.
 */
function TempoChallenge({ bpm }: { bpm: number | undefined }) {
  const tempo = useLearningStore((state) => state.targetBpm)
  if (!bpm) return null
  const met = tempo >= bpm
  return (
    <div className="badge-news" data-challenge={!met} data-earned={met}>
      <Gauge size={32} aria-hidden className="shrink-0" />
      <p className="badge-news__text">
        <span className="badge-news__title">
          {met ? `Challenge met: ${bpm} BPM` : `Challenge: ${bpm} BPM`}
        </span>
        <span>
          {met ? `You played it at ${tempo} BPM.` : `Turn the tempo up to ${bpm} and try it again.`}
        </span>
      </p>
    </div>
  )
}

/** The ring's radius and its line's width, in the drawing's own units. */
const RADIUS = 59
const STROKE = 6
const AROUND = 2 * Math.PI * RADIUS

/**
 * How good a score is, for the ring's color, as a meter's (the user,
 * 2026-12-14): good from the 90% a lesson asks for to count toward its
 * section's badge (`MASTERY_ACCURACY`), low under 70%.
 */
const scoreLevel = (value: number) => (value >= 0.9 ? 'good' : value >= 0.7 ? 'fair' : 'low')

/** A run's accuracy as a ring that fills round from the top, colored by how good it is. */
function AccuracyRing({ value }: { value: number }) {
  const shown = Math.max(0, Math.min(1, value))
  return (
    <div className="lesson-results__ring" data-level={scoreLevel(shown)}>
      <svg viewBox="0 0 128 128" aria-hidden>
        <circle
          className="lesson-results__ring-track"
          cx="64"
          cy="64"
          r={RADIUS}
          strokeWidth={STROKE}
        />
        {shown > 0 && (
          <circle
            className="lesson-results__ring-fill"
            cx="64"
            cy="64"
            r={RADIUS}
            strokeWidth={STROKE}
            strokeDasharray={`${shown * AROUND} ${AROUND}`}
          />
        )}
      </svg>
      <p className="lesson-results__ring-text">
        <span className="lesson-results__percent">{percent(shown)}</span>
        <span>Accuracy</span>
      </p>
    </div>
  )
}
