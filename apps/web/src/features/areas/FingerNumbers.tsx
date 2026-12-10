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
 * choosing (one of options, or Higher or Lower) has nothing to play, one with
 * a chart of names nothing to finger, and one whose keys name no finger (Half
 * steps, any finger will do) no numbers to explain.
 */
export function useFingered() {
  const here = useHere()
  const chooses = useLearningStore((state) => {
    const first = state.exercise?.steps[0]
    return Boolean(first?.choice) || directionAsked(first) !== null
  })
  const numbered = useLearningStore(
    (state) =>
      state.exercise?.steps.some((step) =>
        step.fingers.some((each) => each.finger !== undefined),
      ) ?? false,
  )
  const id = here?.lessons[here.index]?.lesson.exercise
  const about = id ? lessonAbout(id) : null
  // A chart the lesson asks for shows whatever its keys say: Pitch recognition's C position.
  return about !== null && !about.keyChart && !chooses && (about.fingerChart === true || numbered)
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
        size="notice"
        // On a phone a notice is a short card the hands do not fit in.
        fillsPhone
        footer={<Button onClick={close}>Got it</Button>}
      >
        {/* The chart, loaded the first time it opens. */}
        <OnDemand when={open}>
          <div className="finger-numbers">
            <FingerChart largeTips note={null} />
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
