import type { LessonExerciseId } from '@motius/shared'
import type { LearningTopic } from '@/state/learning-store'

/**
 * Where everything in the app is: eleven categories, and what is in each.
 *
 * The nine are the mock's (new dashboard.png, 2026-10-12), in its order and
 * its words, and they took the place of the four there were — Songs, Lessons,
 * Explore, Practice. Each of the nine is laid out from the outline written for
 * it, and holds that and nothing else. The tenth, Training Camp, is the
 * user's (2026-12-02): its games are played on a section's stage, as a lesson
 * is, and the bar along the bottom leads to it as Training.
 *
 * The dashboard, the pages and stages under it and the bar along the bottom
 * are all drawn from this one table, so they cannot disagree about what a
 * place is called, what it looks like, where it is or whether it is built yet.
 *
 * What is in a category is its sections, and a section may have sections of
 * its own, as far down as the subject goes: Piano Foundations has Keyboard
 * Layout, which has White and black keys, which has its three lessons.
 *
 * Only a category is a page of cards. A section opens onto the stage, with the
 * keyboard to play on and its lessons in a list beside it, the topics under it
 * as the list's chapters: a player is two choices from the dashboard to the
 * keys, however deep the outline goes. Each lesson keeps an address of its
 * own, which opens the stage on it.
 *
 * A section that is built says what it opens: the songs, or its next lesson. A category with nothing in it has a page of its own that says so —
 * the place is there, with its name on it, before what goes in it is. No
 * lesson is written yet, and the list says so of each.
 *
 * Five more places are at the top and on no card: the ones the bar along the
 * bottom leads to. Songs is the area, and Practice has the other practice
 * areas. Lessons, Progress and Search are not built, so each is a page that
 * says so.
 */

/**
 * The card accents there are. A card is given one of these; there is no
 * color of its own to give it. The first six are named for the areas they
 * were first given to, and the last three for what they are.
 */
export type Accent =
  | 'songs'
  | 'scales'
  | 'chords'
  | 'arpeggios'
  | 'progressions'
  | 'exercises'
  | 'rose'
  | 'teal'
  | 'pink'

export type CategoryId =
  | 'piano-foundations'
  | 'music-notation-and-reading'
  | 'rhythm-and-timing'
  | 'scales-intervals-and-keys'
  | 'chords-and-harmony'
  | 'piano-technique'
  | 'musical-expression'
  | 'musical-structure-and-styles'
  | 'practice-and-repertoire'
  | 'training-camp'
  | 'playing-by-ear'
  // On no card: the bar along the bottom leads to these.
  | 'lessons'
  | 'songs'
  | 'progress'
  | 'search'

/** The Training Camp games there are: each is played on its section's stage. */
export type GameId = 'interval-rush'

/** Drawn like the icon set's own: square, in the current color, at the size asked for. */
type PlaceIcon = React.ComponentType<{ size?: number }>

/** What a card opens, where what it is for has been built. */
export type Opens =
  | { readonly kind: 'area'; readonly topic: LearningTopic }
  /** The player's next unfinished lesson, in the course's order. */
  | { readonly kind: 'next-lesson' }

interface Place {
  readonly label: string
  readonly icon: PlaceIcon
  /** A line about it, for its card, where the outline gives one. */
  readonly description?: string
  readonly accent: Accent
  /** Absent for a place that is a page: of its sections, or saying it is to come. */
  readonly opens?: Opens
}

/**
 * A written lesson's introduction: what it asks, how to play it a line at a
 * time, and one thing to keep in mind. Each kept to a sentence or two.
 */

export interface Section extends Place {
  /** Its name in the address: `#/chords-and-harmony/progressions`. */
  readonly id: string
  /**
   * What a lesson plays on the stage, once it is written. Its notes and its
   * introduction are content, loaded with its section (`loadLessons`).
   */
  readonly exercise?: LessonExerciseId
  /** A Training Camp game, played on the stage in place of a lesson. */
  readonly game?: GameId
  /** Games that practice what it teaches, offered after its lessons. */
  readonly games?: readonly GameId[]
  /** What is under it, where it is a page of cards itself. */
  readonly sections?: readonly Section[]
}

export interface Category extends Place {
  readonly id: CategoryId
  readonly description: string
  /** None for a place that is itself an area — Songs — or that is not built. */
  readonly sections: readonly Section[]
  /**
   * Off the course's path, for whoever wants it: no title on the Journey page
   * asks for it (Training Camp and Playing by Ear, the user, 2026-12-16).
   */
  readonly optional?: boolean
}

/** A name as it is written in an address: `Fingers & Hand Positions` is `fingers-and-hand-positions`. */
const slug = (label: string) =>
  label
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/**
 * An outline, as the user writes one: a name, and under it more names, each of
 * which may have names of its own. A name by itself is a lesson.
 */
interface Outline {
  readonly label: string
  /**
   * Its name in the address, where that is not its label's: a lesson renamed
   * keeps the address it had, and with it the runs and settings kept under it.
   */
  readonly id?: string
  /** Its own icon and color. Without them it wears those of what it is under. */
  readonly icon?: PlaceIcon
  readonly accent?: Accent
  readonly description?: string
  readonly under?: readonly (string | Outline)[]
  /** A lesson that is written: what it plays. */
  readonly exercise?: LessonExerciseId
  /** A game, in place of a lesson. */
  readonly game?: GameId
  /** Games, in Training Camp, that practice what it teaches (the user, 2026-12-03). */
  readonly games?: readonly GameId[]
}

/**
 * The sections an outline describes, in its order and its words, each at the
 * address its name makes, or at the one it had before it was renamed.
 *
 * Nothing in an outline is written yet. So whatever has names under it is a
 * page of them, and whatever has none — every lesson — is a page that says it
 * is still to come.
 */
export const outlined = (
  of: Pick<Place, 'icon' | 'accent'>,
  items: readonly (string | Outline)[],
): Section[] =>
  items.map((item) => {
    const { label, id, description, under, exercise, game, games, ...own } =
      typeof item === 'string' ? { label: item } : item
    const look = { icon: own.icon ?? of.icon, accent: own.accent ?? of.accent }
    return {
      id: id ?? slug(label),
      label,
      ...look,
      ...(description && { description }),
      ...(exercise && { exercise }),
      ...(game && { game }),
      ...(games && { games }),
      ...(under && { sections: outlined(look, under) }),
    }
  })
