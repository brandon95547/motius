import type { BadgeStatus } from '@/lib/achievements/badges'
import { percent } from '@/state/history-store'
import { AchievementBadge } from './AchievementBadge'
import { SegmentBar } from './SegmentBar'

/** How far along a badge is: its blocks, in the color it will be once earned, and the count in words. */
function BadgeProgress({ status: { badge, progress } }: { status: BadgeStatus }) {
  if (progress.need <= 1) return null
  return (
    <div
      className="badge-news__progress"
      data-gold={badge.gold}
      data-game={badge.game}
      data-tabular
    >
      <SegmentBar done={progress.have} total={progress.need} label={`Toward ${badge.name}`} />
      <span className="badge-news__count">
        {progress.have} of {progress.need} {badge.counts}
      </span>
    </div>
  )
}

/**
 * What a run did for the player's badges, after a lesson or a game: the ones
 * it earned, revealed; else a challenge, where a lesson's best is short of
 * what a badge asks; else the badge they are nearest to and how far along
 * they are.
 */
export function BadgeNews({
  earned,
  challenge,
  next,
}: {
  earned: readonly BadgeStatus[]
  challenge: BadgeStatus | null
  next: BadgeStatus | null
}) {
  const [first, ...more] = earned
  if (first) {
    return (
      <div
        className="badge-news"
        data-earned="true"
        data-gold={first.badge.gold === true}
        role="status"
      >
        <AchievementBadge
          icon={first.badge.icon}
          earned
          gold={first.badge.gold}
          game={first.badge.game}
          size={56}
          className="badge-news__badge"
        />
        <p className="badge-news__text">
          <span className="badge-news__title">Badge earned: {first.badge.name}</span>
          <span>
            {first.badge.takes.replace(/\.$/, '')}
            {more.length > 0 && `, and ${more.length} more on your Progress page`}.
          </span>
        </p>
      </div>
    )
  }
  if (challenge) {
    const { badge } = challenge
    return (
      <div className="badge-news" data-challenge="true">
        <AchievementBadge icon={badge.icon} game={badge.game} earned={false} size={44} />
        <p className="badge-news__text">
          <span className="badge-news__title">
            Challenge: {percent(badge.mastery!.accuracy)} or better
          </span>
          <span>
            Play this lesson at {percent(badge.mastery!.accuracy)} to count it toward {badge.name}.
          </span>
        </p>
        <BadgeProgress status={challenge} />
      </div>
    )
  }
  if (!next) return null
  return (
    <div className="badge-news">
      <AchievementBadge icon={next.badge.icon} game={next.badge.game} earned={false} size={44} />
      <p className="badge-news__text">
        <span className="badge-news__title">Next badge: {next.badge.name}</span>
        <span>{next.badge.takes}</span>
      </p>
      <BadgeProgress status={next} />
    </div>
  )
}
