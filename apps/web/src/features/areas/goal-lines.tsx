import * as React from 'react'
import { playSoundEffect, stopSoundEffect, type SoundEffect } from '@/audio/sound-effects'
import { challengeFor, nextBadge, type BadgeStatus } from '@/lib/achievements/badges'
import { useAchievements, useBadgeReveal } from '@/state/achievements'
import { useScoredRuns } from '@/state/history-store'
import { useLearningStore } from '@/state/learning-store'
import { BadgeNews } from '@/ui/BadgeNews'
import { keyOf, useHere } from './lesson-here'

/*
 * A finished lesson's sound and the badges its results reveal: loaded with the
 * lesson, with the badges' rules, so they add nothing to what the app loads at
 * first.
 */

/** A lesson's badges: a game's are revealed, and aimed for, at the game's end. */
const notGame = (status: BadgeStatus) => !status.badge.game

/**
 * The sound a finished lesson ends on: the gold badge's, when the run earned a
 * gold one; the badge's, when it earned another; and otherwise the streak's,
 * as in a Training Camp game — only ever one. Mounted with the lesson, so it is ready the moment
 * the run ends; the run is in the history by then, so a badge it earned is
 * already counted.
 */
export function LessonFanfare() {
  const { unseen } = useAchievements()
  const status = useLearningStore((state) => state.session.status)
  const previous = React.useRef(status)
  React.useEffect(() => {
    if (status === 'complete' && previous.current === 'running')
      playSoundEffect(fanfareFor(unseen.filter(notGame)))
    if (status === 'running') {
      stopSoundEffect('streak')
      stopSoundEffect('badge')
      stopSoundEffect('goldBadge')
    }
    previous.current = status
  }, [status, unseen])
  return null
}

function fanfareFor(earned: readonly BadgeStatus[]): SoundEffect {
  if (earned.some((status) => status.badge.gold)) return 'goldBadge'
  return earned.length > 0 ? 'badge' : 'streak'
}

/**
 * In a lesson's results: the badges the run earned, revealed, or else the one
 * the player is nearest to and how far along they are.
 */
export function LessonBadges() {
  const { badges } = useAchievements()
  const next = nextBadge(badges.filter(notGame))
  const scored = useScoredRuns()
  const here = useHere()
  const lesson = here?.lessons[here.index]
  const challenge = here && lesson ? challengeFor(keyOf(here, lesson), scored, badges) : null
  const complete = useLearningStore((state) => state.session.status === 'complete')
  const earned = useBadgeReveal(complete, notGame)
  return <BadgeNews earned={earned} challenge={challenge} next={next} />
}
