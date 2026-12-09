import * as React from 'react'
import { noteName, pitchName } from '@motius/shared'
import { useKeyboardStore } from '@/state/keyboard-store'
import { useLearningStore, type KeyLabels } from '@/state/learning-store'
import { useViewStore } from '@/state/view-store'
import { useKeyAnnotation } from './key-annotations'
import type { KeyGeometry } from '@/lib/keyboard-layout'

/**
 * One key.
 *
 * Subscribes to its own note and nothing else. That is the whole reason the
 * active notes live in a store instead of in React state: a trill sends thirty
 * events a second, and each one has to repaint one key rather than a keyboard
 * of eighty-eight.
 */

export interface PianoKeyProps {
  geometry: KeyGeometry
  /** Height of the black keys as a percentage of the keybed. */
  blackHeightPercent: number
  keyLabels: KeyLabels
  /**
   * Whether this is the key the Tab key lands on.
   *
   * Exactly one at a time — see the roving tabindex in `PianoKeyboard`. The
   * rest are reachable with the arrow keys and are not tab stops, because
   * eighty-eight of them are eighty-eight presses to get past the piano.
   */
  tabbable: boolean
  onPress: (note: number, event: React.PointerEvent<HTMLButtonElement>) => void
  onEnter: (note: number, event: React.PointerEvent<HTMLButtonElement>) => void
  onRelease: (note: number, event: React.PointerEvent<HTMLButtonElement>) => void
  onKeyDown: (note: number, event: React.KeyboardEvent<HTMLButtonElement>) => void
  onKeyUp: (note: number, event: React.KeyboardEvent<HTMLButtonElement>) => void
}

export const PianoKey = React.memo(function PianoKey({
  geometry,
  blackHeightPercent,
  keyLabels,
  tabbable,
  onPress,
  onEnter,
  onRelease,
  onKeyDown,
  onKeyUp,
}: PianoKeyProps) {
  const { note, black } = geometry
  const active = useKeyboardStore((state) => state.active[note])
  const annotation = useKeyAnnotation(note)
  // Pressed when it was due, and still held: lit in the color of the hand that
  // plays it, as its falling note is. Only with falling notes up, whose colors
  // these are.
  const hit = useLearningStore((state) => state.hits[note])
  const falling = useViewStore((state) => state.stageView === 'falling')
  const label = noteName(note)

  // A key lit or let go is followed, two frames later, by a change no one can
  // see (`data-nudge`: a shade fainter for one frame). Some screens (an
  // Intel MacBook Pro's, filmed doing it) sleep while nothing on them changes,
  // and wake without showing the change that woke them: a key lit by a lesson
  // while the student sat still came on only as it went out, or not at all.
  // The second change brings the first through. Not on the first drawing.
  const button = React.useRef<HTMLButtonElement>(null)
  const lit = Boolean(active)
  const drawn = React.useRef(false)
  React.useEffect(() => {
    const key = button.current
    if (!drawn.current || !key) {
      drawn.current = true
      return
    }
    const frames: number[] = []
    const after = (then: () => void) => frames.push(requestAnimationFrame(then))
    after(() =>
      after(() => {
        key.dataset.nudge = ''
        after(() => delete key.dataset.nudge)
      }),
    )
    return () => {
      for (const frame of frames) cancelAnimationFrame(frame)
      delete key.dataset.nudge
    }
  }, [lit])
  // Middle C is the one landmark every player navigates from.
  const isAnchor = note === 60

  /**
   * The one thing written on this key, if anything.
   *
   * Degrees exist only for keys the exercise knows about, and fingers are drawn
   * in their own layer above the keys rather than written here. With the labels
   * on notes, every white key carries its name (the black keys' are above the
   * keyboard, `NoteNamesAbove`): the exercise's spelling where it names the key
   * by a letter, its own letter otherwise: C, with no octave number, and
   * middle C in bolder ink. A key counted in a question's answer shows its
   * count instead.
   */
  const keyText = ((): { text: string; anchor?: boolean } | null => {
    // A question's answer, whatever the labels are set to.
    if (annotation?.count) return { text: annotation.count }
    if (keyLabels === 'off' || keyLabels === 'fingers') return null
    if (keyLabels === 'degrees') return annotation?.degree ? { text: annotation.degree } : null
    const spelled = annotation?.label && /^[A-G]/.test(annotation.label) ? annotation.label : null
    if (spelled) return { text: spelled }
    if (black) return null
    return { text: pitchName(note), anchor: isAnchor }
  })()

  const style: React.CSSProperties = black
    ? {
        left: `${geometry.leftPercent}%`,
        width: `${geometry.widthPercent}%`,
        height: `${blackHeightPercent}%`,
        ...(active ? { '--key-velocity': active.velocity / 127 } : {}),
      }
    : active
      ? ({ '--key-velocity': active.velocity / 127 } as React.CSSProperties)
      : {}

  return (
    <button
      ref={button}
      type="button"
      // A key is not a toggle: aria-pressed would say it stays down. `data-active`
      // drives the paint, and the live region in the keyboard announces notes.
      aria-label={annotation?.finger ? `${label}, finger ${annotation.finger}` : label}
      tabIndex={tabbable ? 0 : -1}
      data-note={note}
      data-active={active ? 'true' : undefined}
      data-role={annotation?.role}
      data-hit={active && falling && hit ? (hit.hand ?? 'right') : undefined}
      data-hand={falling ? annotation?.hand : undefined}
      className={black ? 'piano-key piano-key--black' : 'piano-key piano-key--white'}
      style={style}
      onPointerDown={(event) => onPress(note, event)}
      onPointerEnter={(event) => onEnter(note, event)}
      onPointerUp={(event) => onRelease(note, event)}
      onPointerCancel={(event) => onRelease(note, event)}
      onKeyDown={(event) => onKeyDown(note, event)}
      onKeyUp={(event) => onKeyUp(note, event)}
      // Dragging a key would start a native drag and swallow the glissando.
      draggable={false}
    >
      {/* A key shows its letter — `E♭`, not `E♭4`, and `C`, not `C4` — because
          players read letters, not octaves. Its name, read aloud, keeps the octave. */}
      {keyText !== null && !black && (
        <span className={`piano-key__label${keyText.anchor ? ' piano-key__label--anchor' : ''}`}>
          {keyText.text}
        </span>
      )}
    </button>
  )
})
