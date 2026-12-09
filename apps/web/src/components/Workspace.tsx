import * as React from 'react'
import { AlertTriangle } from 'lucide-react'
import { ApiClientError } from '@/lib/api'
import { Stage } from '@/components/Stage'
import { OptionsDrawer } from '@/components/OptionsDrawer'
import { KeyboardDock } from '@/features/keyboard/KeyboardDock'
import { SongEngine } from '@/features/songs/SongControls'
import { PlayEngine } from '@/features/learning/PlayEngine'
import { LessonComplete } from '@/features/areas/LessonResults'
import { LessonIntro, LessonsDrawer, LessonSoon, ReadyToStart } from '@/features/areas/Lessons'
import { keyOf, useHere, useUpLesson } from '@/features/areas/lesson-here'
import { Button } from '@/ui/Button'
import { useLearningStore } from '@/state/learning-store'
import { lessonMusicUrl, useBackgroundMusic } from '@/audio/background-music'
import { lazyExport, OnDemand } from '@/ui/OnDemand'

/*
 * The workspace: where the music is played, its own chunk, loaded when an area
 * or a lesson first opens (and fetched early, on the way in). The dashboard
 * does not carry it, so what is added here weighs on this page alone.
 */

// The bar's controls for the music on the stage, loaded with it (`TopBar`); the
// Songs area's search is its own (`TopBar`).
export { OptionsButton } from '@/components/OptionsDrawer'
export { PlayControls } from '@/components/PlayControls'

// A lesson's challenges, loaded the first time a lesson played in them opens.
const ChallengeDialog = lazyExport(
  () => import('@/features/areas/ChallengeDialog'),
  'ChallengeDialog',
)
// A lesson's questions to choose an answer to, loaded the first time one asks them.
const StepChoice = lazyExport(() => import('@/features/areas/StepChoice'), 'StepChoice')
// A lesson's questions by ear, loaded the first time a lesson that asks them opens.
const StepPrompt = lazyExport(() => import('@/features/areas/StepPrompt'), 'StepPrompt')
// Training Camp's game, its own chunk, loaded the first time it opens.
const IntervalRush = lazyExport(
  () => import('@/features/games/interval-rush/IntervalRush'),
  'IntervalRush',
)

export interface WorkspaceProps {
  page: 'area' | 'lesson'
  /** The piano catalog's failure, if it failed: the stage says so instead. */
  catalogueError: unknown
  onRetryCatalogue: () => void
}

export function Workspace({ page, catalogueError, onRetryCatalogue }: WorkspaceProps) {
  const topic = useLearningStore((state) => state.topic)
  const ready = useLearningStore((state) => state.ready)
  const asks = useLearningStore(
    (state) => state.exercise?.steps.some((step) => step.prompt) ?? false,
  )
  const chooses = useLearningStore(
    (state) => state.exercise?.steps.some((step) => step.choice) ?? false,
  )
  const challenges = useLearningStore(
    (state) => state.exercise?.steps.some((step) => step.challenge) ?? false,
  )
  const here = useHere()
  const up = useUpLesson(here)
  // A lesson's own music, while a run of it is under way.
  const music = useLearningStore((state) =>
    page === 'lesson' && state.session.status === 'running' ? state.exercise?.music : undefined,
  )
  const musicUrl = music ? lessonMusicUrl(music) : undefined
  useBackgroundMusic(musicUrl ?? '', musicUrl !== undefined)
  // The area's builder, or the lesson's section, if this is the first time.
  React.useEffect(ready, [ready])
  return (
    <>
      <div className="workspace" data-lesson={page === 'lesson'}>
        {page === 'area' && <OptionsDrawer />}
        {catalogueError ? (
          <main className="stage stage--message">
            <CatalogueError error={catalogueError} onRetry={onRetryCatalogue} />
          </main>
        ) : (
          <>
            {here && up?.lesson.game ? (
              <Stage bare>
                <OnDemand when>
                  <IntervalRush
                    run={{
                      key: keyOf(here, up),
                      title: up.lesson.label,
                      place: here.category.label,
                    }}
                  />
                </OnDemand>
              </Stage>
            ) : page === 'lesson' ? (
              <Stage>
                <LessonSoon />
                <ReadyToStart />
                <OnDemand when={asks}>
                  <StepPrompt />
                </OnDemand>
                <OnDemand when={chooses}>
                  <StepChoice />
                </OnDemand>
              </Stage>
            ) : (
              <Stage />
            )}
            <KeyboardDock />
          </>
        )}
      </div>

      {/* The engines run for their topic whatever the bar is showing: a song
          must keep playing, and a metronome keep time, while a menu is shut.
          Leaving for the dashboard is leaving the area, and stops them. */}
      {topic !== 'songs' && <PlayEngine />}
      {page === 'area' && topic === 'songs' && <SongEngine />}

      {page === 'lesson' && (
        <>
          <LessonsDrawer />
          <LessonIntro />
          <LessonComplete />
          <OnDemand when={challenges}>
            <ChallengeDialog />
          </OnDemand>
        </>
      )}
    </>
  )
}

/** What is actually making the sound right now. */
function CatalogueError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const message =
    error instanceof ApiClientError ? error.message : 'The piano catalog could not be loaded.'

  return (
    <div className="flex flex-col items-start gap-3 rounded-[var(--radius-xl)] border border-[var(--ds-danger-border)] bg-[var(--ds-danger-subtle)] p-5">
      <div className="flex items-center gap-2 text-[var(--ds-danger-text)]">
        <AlertTriangle size={18} aria-hidden />
        <h2 className="text-h4">Could not load the pianos</h2>
      </div>
      <p className="text-body-sm text-[var(--ds-fg-secondary)]">{message}</p>
      <p className="text-caption text-[var(--ds-fg-muted)]">
        Check that the Motius API is running — <code className="font-mono">npm run dev</code> starts
        both halves.
      </p>
      <Button size="sm" variant="outlined" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}
