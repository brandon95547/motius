import * as React from 'react'
import { directionAsked, lessonAbout } from '@motius/shared'
import { Hand } from 'lucide-react'
import { useLearningStore } from '@/state/learning-store'
import { Button } from '@/ui/Button'
import { Dialog } from '@/ui/Dialog'
import { lazyExport, OnDemand } from '@/ui/OnDemand'
import { useHere } from './lesson-here'

const FingerChart = lazyExport(() => import('@/ui/FingerChart'), 'FingerChart')

/**
 * Whether the lesson up is played with numbered fingers. A lesson answered by
 * choosing (one of options, or Higher or Lower) has nothing to play, and one
 * with a chart of names nothing to finger.
 */
export function useFingered() {
  const here = useHere()
  const chooses = useLearningStore((state) => {
    const first = state.exercise?.steps[0]
    return Boolean(first?.choice) || directionAsked(first) !== null
  })
  const id = here?.lessons[here.index]?.lesson.exercise
  const about = id ? lessonAbout(id) : null
  return about !== null && !about.keyChart && !chooses
}

/**
 * What the finger numbers are, for a player who does not know them yet: both
 * hands as they rest on the keys, seen from above, each fingertip numbered —
 * 1 the thumb to 5 the little finger, the same on both hands. A button at the
 * start of a lesson's dialogs' footers (the introduction, a challenge), which
 * opens them in a dialog of their own, over the one it is in.
 */
export function FingerNumbers() {
  const [open, setOpen] = React.useState(false)
  const close = () => setOpen(false)
  return (
    <>
      <Button
        variant="text"
        startIcon={<Hand size={18} />}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        Finger numbers
      </Button>
      <Dialog
        open={open}
        onClose={close}
        title="Finger numbers"
        // Small, not a notice: on a phone a notice is a short card the hands
        // and their names do not fit in, where a small dialog fills the screen.
        size="sm"
        footer={<Button onClick={close}>Got it</Button>}
      >
        {/* The chart, loaded the first time it opens. */}
        <OnDemand when={open}>
          <div className="finger-numbers">
            <FingerChart largeTips />
          </div>
        </OnDemand>
      </Dialog>
    </>
  )
}

/** The same chart drawn in place, loaded when the dialog it is in opens. */
export function FingerNumbersShown({ when }: { when: boolean }) {
  return (
    <OnDemand when={when}>
      <div className="finger-numbers-shown">
        <FingerChart names={false} note={null} largeTips />
      </div>
    </OnDemand>
  )
}
