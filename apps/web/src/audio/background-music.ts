import * as React from 'react'
import { create } from 'zustand'

/*
 * Background music, for a Training Camp game (the user, 2026-12-02) or a
 * lesson that has some (\`Exercise.music\`, 2026-12-05): on unless the player
 * turns it off with the bar's music button, a choice kept for next time;
 * played at half volume while the game or the run is under way, round and
 * round. The choice is kept under its first name, \`motius.gameMusic\`.
 */

const STORAGE_KEY = 'motius.gameMusic'
/** How loud it plays: half, the user's choice. */
export const MUSIC_VOLUME = 0.5
/** How loud it plays while the game stops for something to read: low, not silent. */
export const DIMMED_VOLUME = 0.1
/** How long it takes to dim, or to come back up. */
export const DIM_MS = 600
/** How often the volume steps while it fades. */
const FADE_STEP_MS = 30

interface GameMusicState {
  readonly on: boolean
  readonly toggle: () => void
}

export const useMusicOn = create<GameMusicState>((set) => ({
  on: globalThis.localStorage?.getItem(STORAGE_KEY) !== 'off',
  toggle: () =>
    set((state) => {
      globalThis.localStorage?.setItem(STORAGE_KEY, state.on ? 'off' : 'on')
      return { on: !state.on }
    }),
}))

/** Fades an audio's volume to a level over `DIM_MS`; returns how to stop the fade. */
function fadeTo(audio: HTMLAudioElement, volume: number): () => void {
  const from = audio.volume
  const steps = Math.max(1, Math.round(DIM_MS / FADE_STEP_MS))
  let step = 0
  const timer = setInterval(() => {
    step += 1
    audio.volume = from + ((volume - from) * step) / steps
    if (step >= steps) clearInterval(timer)
  }, FADE_STEP_MS)
  return () => clearInterval(timer)
}

/** A lesson's music, by its file in `src/assets/music/`, asked for only when it plays. */
const LESSON_MUSIC = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('../assets/music/*.m4a', {
      eager: true,
      query: '?url',
      import: 'default',
    }),
  ).map(([path, url]) => [path.replace('../assets/music/', ''), url]),
)

/** Where a lesson's music is served: `silent-waves.m4a`. */
export const lessonMusicUrl = (file: string): string | undefined => LESSON_MUSIC[file]

/**
 * Plays music while `playing` and the music is on, dimmed while
 * `dimmed` (a hint being read, the user 2026-12-02). The file is asked for the
 * first time it is to be heard, never before Start.
 */
export function useBackgroundMusic(url: string, playing: boolean, dimmed = false) {
  const on = useMusicOn((state) => state.on)
  const audioRef = React.useRef<HTMLAudioElement | null>(null)
  React.useEffect(() => {
    if (!(playing && on)) {
      audioRef.current?.pause()
      return
    }
    if (!audioRef.current) {
      const audio = new Audio()
      audio.loop = true
      audio.volume = MUSIC_VOLUME
      audio.src = url
      audioRef.current = audio
    }
    // A browser that will not play it yet, before any tap, leaves the game silent.
    audioRef.current.play().catch(() => {})
  }, [url, playing, on])
  // Dimmed and back up, from wherever a fade left it.
  React.useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    return fadeTo(audio, dimmed ? DIMMED_VOLUME : MUSIC_VOLUME)
  }, [dimmed, playing, on])
  // Gone with the game.
  React.useEffect(
    () => () => {
      audioRef.current?.pause()
      audioRef.current = null
    },
    [],
  )
}
