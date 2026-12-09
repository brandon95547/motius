import * as React from 'react'
import { playSoundEffect } from '@/audio/sound-effects'
import { useLearningStore } from '@/state/learning-store'

/**
 * The miss cue for a wrong answer to a question on the stage, by a key or a
 * button: each mistake the run counts while `asking`. Played lessons leave a
 * wrong key to its red mark; a question answered wrongly is heard as one.
 */
export function useMissCue(asking: boolean) {
  const mistakes = useLearningStore((state) => state.session.mistakes)
  const counted = React.useRef(mistakes)
  React.useEffect(() => {
    if (asking && mistakes > counted.current) playSoundEffect('miss')
    counted.current = mistakes
  }, [asking, mistakes])
}
