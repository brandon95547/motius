import * as React from 'react'
import { Music } from 'lucide-react'
import { challengeSteps, type ChallengeAt } from '@motius/shared'
import { playSoundEffect } from '@/audio/sound-effects'
import {
  challengeKey,
  closeChallenge,
  goToChallenge,
  useChallenge,
  useGuideWhereHandsMove,
} from '@/state/challenges'
import { useLearningStore } from '@/state/learning-store'
import { introHidden, showIntroNextTime } from '@/state/lesson-intros'
import { panelActions } from '@/state/panel-store'
import { Button, StartButton } from '@/ui/Button'
import { Dialog } from '@/ui/Dialog'
import { Chip } from '@/ui/Display'
import { Narration } from '@/ui/Narration'
import { bolded } from './bolded'
import { DrawingCards } from './DrawingCards'
import { FingerNumbers, useFingered } from './FingerNumbers'

/**
 * A lesson's challenge, before it begins (`state/challenges.ts` says when),
 * laid out as the user designed it (2026-11-28): how far through the
 * challenges the player is, what kind of challenge it is and what it is about,
 * what to do in a sentence or two, and that drawn: the keys lit in the hand's
 * color as its falling bars are, or the crossing with its hand. All of it fits
 * without scrolling: the drawings shrink where the room is short. On a phone
 * it fills the screen, as other dialogs there do. The falling notes hold until
 * it is begun, any way it closes. Opened again from the info button, it goes
 * on with Continue, and offers the lesson's introduction too. Each one's
 * recording, where it has one, is read as it appears; else a short sound
 * plays. "Show next time" at its foot is the introduction's, for this one
 * challenge (the user, 2026-12-14).
 */
export function ChallengeDialog() {
  const { challenge: due, asked } = useChallenge()
  useGuideWhereHandsMove()
  // Kept while it closes, so its words do not vanish under the animation out.
  const [shown, setShown] = React.useState<ChallengeAt | null>(due)
  if (due && due.number !== shown?.number) setShown(due)
  useChallengeSound(due && !asked ? due : null)
  const exercise = useLearningStore((state) => state.exercise)
  const steps = React.useMemo(() => challengeSteps(exercise), [exercise])
  const fingered = useFingered()
  const open = due !== null
  const key = exercise && shown ? challengeKey(exercise, shown) : null
  // The box says what the player last said for this challenge: ticked, unless they unticked it.
  const [showNext, setShowNext] = React.useState(true)
  React.useEffect(() => {
    if (open && key) setShowNext(!introHidden(key))
  }, [open, key])
  if (!shown) return null
  const close = () => {
    if (key) showIntroNextTime(key, showNext)
    closeChallenge()
  }
  const words = emphasized(shown.text, shown.tags)
  // Read again: the lesson's introduction a click away.
  const introduction = () => {
    close()
    panelActions.open('lesson')
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title={`Challenge ${shown.number} of ${shown.of}`}
      aside={<ChallengeDots at={shown.number} steps={steps} />}
      size="sm"
      flush
      showNext={{ checked: showNext, onChange: setShowNext }}
      start={fingered && <FingerNumbers />}
      footer={
        <>
          {asked && (
            <Button variant="outlined" onClick={introduction}>
              Lesson introduction
            </Button>
          )}
          <StartButton onClick={close}>{asked ? 'Continue' : 'Begin'}</StartButton>
        </>
      }
    >
      <div className="challenge">
        <div className="challenge__head">
          <span className="challenge__icon" aria-hidden>
            <Music size={30} />
          </span>
          <div className="challenge__kind">
            <h3 className="challenge__title">{shown.title}</h3>
            <div className="challenge__tags">
              {shown.tags.map((tag) => (
                <Chip key={tag} tone="accent" size="md">
                  {tag}
                </Chip>
              ))}
            </div>
          </div>
        </div>
        {/* What to do and the reminder, one paragraph; a recording's play button beside it. */}
        <div className="challenge__text">
          <p>
            {words}
            {shown.reminder && ` ${shown.reminder}`}
          </p>
          {shown.narration && (
            <Narration file={shown.narration} open={open} label="Read the challenge aloud" />
          )}
        </div>
        <DrawingCards drawings={shown.drawings} />
      </div>
    </Dialog>
  )
}

/**
 * One dot a challenge on a line: those played, the one up, and those to come.
 * The title says it in words. A played one goes back to it (`goToChallenge`);
 * those to come are reached by playing (the user, 2026-12-06).
 */
function ChallengeDots({ at, steps }: { at: number; steps: readonly number[] }) {
  return (
    <div className="challenge__dots" role="group" aria-label="Challenges">
      {steps.map((step, index) =>
        index + 1 < at ? (
          <button
            key={step}
            type="button"
            className="challenge__dot challenge__dot--back"
            data-state="done"
            aria-label={`Back to challenge ${index + 1}`}
            title={`Back to challenge ${index + 1}`}
            onClick={() => goToChallenge(step)}
          />
        ) : (
          <span
            key={step}
            className="challenge__dot"
            data-state={index + 1 === at ? 'now' : 'next'}
            aria-hidden
          />
        ),
      )}
    </div>
  )
}

/**
 * A key's name in a sentence, sharp or flat and all: `C`, `G♯`. Not the word
 * "A" that starts one, "A unison is…", which is no key (the user, 2026-12-07):
 * A is a key where a sign follows it, or where no word does but "to".
 */
const KEY_NAME = '(?:[B-G][♯♭]?|A[♯♭]|A(?! (?!to\\b)[a-z]))'

/** The sentence, its intervals and its keys' names in bold, so the eye finds them. */
export function emphasized(text: string, tags: readonly string[]): React.ReactNode[] {
  const intervals = tags.filter((tag) => /^\d/.test(tag))
  const marks = new RegExp(`(?<![\\w♯♭])(${[...intervals, KEY_NAME].join('|')})(?![\\w♯♭])`, 'u')
  return bolded(text, marks)
}

/**
 * A short sound as each challenge appears; none when one is opened again, or
 * where its recording is read.
 */
function useChallengeSound(appearing: ChallengeAt | null) {
  const number = appearing?.number
  const read = appearing?.narration !== undefined
  React.useEffect(() => {
    if (number !== undefined && !read) playSoundEffect('challenge')
  }, [number, read])
}
