import { pitchName } from '@motius/shared'
import type { KeyboardLayout } from '@/lib/keyboard-layout'
import { useLearningStore } from '@/state/learning-store'
import { useKeyAnnotations } from './key-annotations'

/**
 * The black keys' names, in a strip just above the keyboard, when the key
 * labels are set to notes, each over its own key. The white keys carry their
 * names on the keys (`PianoKey`); a black key is too narrow to write on. A
 * note the exercise spells its own way (`E♭`, not `D♯`) is named as the
 * exercise spells it, or a question spells it (`G♯` here, `A♭` there); any
 * other black key by its sharp. A black key counted in a question's answer
 * shows its count instead.
 *
 * A question that spells its keys names only them: G♭ among every other black
 * key named by its sharp, F♯ an octave away, was easy to miss, and the name is
 * what tells a 4th from a 5th (the user, 2026-12-07).
 */
export function NoteNamesAbove({ layout }: { layout: KeyboardLayout }) {
  const spelled = useLearningStore((state) => state.exercise?.pitchNames)
  const annotations = useKeyAnnotations()
  const asking = useLearningStore((state) =>
    Boolean(state.exercise?.steps[state.session.stepIndex]?.choice?.names),
  )
  return (
    <div className="key-names" aria-hidden>
      {layout.blackKeys.map((key) => (
        <span
          key={key.note}
          className="key-names__name"
          style={{ left: `${key.leftPercent + key.widthPercent / 2}%` }}
        >
          {annotations[key.note]?.count ??
            (asking
              ? annotations[key.note]?.label
              : (annotations[key.note]?.label ?? spelled?.[key.note % 12] ?? pitchName(key.note))
                  .replace('#', '♯')
                  .replace(/b$/, '♭'))}
        </span>
      ))}
    </div>
  )
}
