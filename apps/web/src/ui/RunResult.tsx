import { RotateCcw } from 'lucide-react'
import { BarButton } from './BarButton'

/**
 * How the run went, the moment it ends.
 *
 * It used to be a line in a card under the keyboard, which is to say nowhere a
 * player with their eyes on the music would see it. It sits on the music now,
 * with the one thing anyone wants next: to go again — or, at the end of a
 * lesson, to go on to the next (`LessonComplete`, a lesson's own). One card for
 * a song's run.
 */
export function RunResult({ detail, onAgain }: { detail: string; onAgain: () => void }) {
  return (
    <div className="run-complete" role="status">
      <div className="flex flex-col">
        <span className="run-complete__title">Complete</span>
        <span className="run-complete__detail" data-tabular>
          {detail}
        </span>
      </div>
      <BarButton
        look="start"
        label="Again"
        showLabel
        icon={<RotateCcw size={18} aria-hidden />}
        onClick={onAgain}
      />
    </div>
  )
}
