import badge from '@/assets/sounds/badge.m4a'
import challenge from '@/assets/sounds/challenge.m4a'
import rightAnswer from '@/assets/sounds/right-answer.m4a'
import miss from '@/assets/sounds/miss.m4a'
import streak from '@/assets/sounds/streak.m4a'
import goldBadge from '@/assets/sounds/gold-badge.m4a'
import success from '@/assets/sounds/success-2.mp3'
import { clickContext, wakeClickContext } from './click'

/**
 * The app's sound effects: short cues that answer something the player did.
 *
 * Every one is fetched and decoded when the app starts, and kept as a buffer.
 * A cue has to land on its moment — the last note of a run — and decoding an
 * mp3 on demand put a noticeable gap between the note and the answer the first
 * time it was heard, which is the time anyone notices. From a buffer it starts
 * on the next audio frame.
 *
 * On the click's context rather than the piano's, for the click's reasons: a
 * cue is not part of the performance, so the piano's volume does not turn it
 * down and an instrument reload does not cut it off.
 *
 * Adding one is an import and a line in EFFECTS; the preload picks it up.
 */
interface Effect {
  readonly url: string
  /** The file's own loudness, integrated (ITU-R BS.1770), as measured. */
  readonly lufs: number
  /** Seconds of silence at the head of the file to skip, so the sound starts on the moment. */
  readonly offset: number
}

/**
 * The loudness every effect plays at, so none stands out from the rest (the
 * user, 2026-11-28). A new one gives its measured loudness, and is levelled to
 * this.
 */
export const EFFECTS_LUFS = -20

const EFFECTS = {
  // success-2.mp3 opens on 0.13 s of silence: started on its first sound
  // rather than an eighth of a second after the last note.
  success: { url: success, lufs: -25.2, offset: 0.12 },
  // A badge earned: "Success/Finish UI Sound Effect" by nomagician on Pixabay
  // (#467873, Pixabay Content License), as AAC at 96 kbps, its 0.2 s of
  // leading silence and silent tail cut off in the file (the user, 2026-12-09).
  badge: { url: badge, lufs: -26.0, offset: 0 },
  // A gold badge earned: "Mission Successful" by rocketpancake on Freesound
  // (CC0), as AAC at 96 kbps.
  goldBadge: { url: goldBadge, lufs: -19.8, offset: 0 },
  // A lesson's challenge appearing: "notification" by nevak36 on Freesound
  // (#727989), as AAC at 96 kbps.
  challenge: { url: challenge, lufs: -13.8, offset: 0 },
  // A question on the stage answered right (`StepChoice`): "Success vibraphone
  // triad" by chisper on Pixabay (#638320, Pixabay Content License), as AAC at
  // 96 kbps (the user, 2026-12-01).
  rightAnswer: { url: rightAnswer, lufs: -20.5, offset: 0 },
  // A falling interval missed in a Training Camp game: "Error notification 04"
  // by Universfield on Pixabay (#199275, Pixabay Content License), as AAC at
  // 96 kbps (the user, 2026-12-02). It opens on 0.057 s of silence.
  miss: { url: miss, lufs: -16.6, offset: 0.05 },
  // 3, 6 and 10 in a row in a Training Camp game: "Success videogame sfx" by
  // mrstokes302 on Pixabay (#423626, Pixabay Content License), as AAC at
  // 96 kbps (the user, 2026-12-03). It opens on 0.237 s of silence.
  streak: { url: streak, lufs: -16.6, offset: 0.23 },
} as const satisfies Record<string, Effect>

/** The gain that plays an effect at `EFFECTS_LUFS`. */
export const effectGain = (name: SoundEffect) => 10 ** ((EFFECTS_LUFS - EFFECTS[name].lufs) / 20)

export type SoundEffect = keyof typeof EFFECTS

/** Fade on an early stop, so cutting a cue short does not click. */
const STOP_FADE_S = 0.15

const buffers = new Map<SoundEffect, AudioBuffer>()
const playing = new Map<SoundEffect, { source: AudioBufferSourceNode; gain: GainNode }>()
let preloading: Promise<void> | null = null

/** Fetch and decode every effect. Safe to call again: it only ever runs once. */
export function preloadSoundEffects(): Promise<void> {
  preloading ??= (async () => {
    const audio = clickContext()
    if (!audio || typeof fetch !== 'function') return
    unlockOnGesture(audio)
    await Promise.all(
      (Object.keys(EFFECTS) as SoundEffect[]).map(async (name) => {
        try {
          const response = await fetch(EFFECTS[name].url)
          if (!response.ok) return
          // Decoding works on a context that is still suspended, so this does
          // not wait for the player to touch anything.
          buffers.set(name, await audio.decodeAudioData(await response.arrayBuffer()))
        } catch {
          // A cue that will not load is a silent cue, not an error in the
          // middle of practice.
        }
      }),
    )
  })()
  return preloading
}

/** Play a cue now, from the top. A cue already playing starts again rather than doubling. */
export function playSoundEffect(name: SoundEffect) {
  const audio = clickContext()
  const buffer = buffers.get(name)
  const effect = EFFECTS[name]
  if (!audio || !buffer) return
  try {
    // Awake for as long as the cue lasts; asleep again a while after it.
    wakeClickContext(buffer.duration * 1000)
    stopSoundEffect(name)
    const source = audio.createBufferSource()
    const gain = audio.createGain()
    source.buffer = buffer
    gain.gain.value = effectGain(name)
    source.connect(gain).connect(audio.destination)
    source.onended = () => {
      if (playing.get(name)?.source === source) playing.delete(name)
    }
    source.start(0, Math.min(effect.offset, buffer.duration))
    playing.set(name, { source, gain })
  } catch {
    // Same as a cue that did not load: silence.
  }
}

/** Cut a cue short, with a quick fade. Nothing happens if it is not playing. */
export function stopSoundEffect(name: SoundEffect) {
  const audio = clickContext()
  const current = playing.get(name)
  if (!audio || !current) return
  playing.delete(name)
  try {
    const now = audio.currentTime
    current.gain.gain.setValueAtTime(current.gain.gain.value, now)
    current.gain.gain.linearRampToValueAtTime(0, now + STOP_FADE_S)
    current.source.stop(now + STOP_FADE_S)
  } catch {
    // Already finished on its own.
  }
}

/**
 * A context made before the player has touched the page starts suspended, and
 * only a gesture may start it. The piano listens for one on its own context;
 * this is the same for the cues'.
 *
 * Until it has run once, and no longer. After that a click or a cue wakes the
 * context itself when it has something to sound (`wakeClickContext`), and a
 * touch that woke it every time would keep it running for as long as anyone
 * was using the page, with nothing to play.
 */
function unlockOnGesture(audio: AudioContext) {
  const unlock = () => {
    if (audio.state === 'running') {
      globalThis.removeEventListener('pointerdown', unlock)
      globalThis.removeEventListener('keydown', unlock)
      return
    }
    wakeClickContext()
  }
  globalThis.addEventListener('pointerdown', unlock)
  globalThis.addEventListener('keydown', unlock)
}
