import { create } from 'zustand'
import { recordingUrl } from '@/lib/recordings'
import { clickContext, wakeClickContext } from './click'

/**
 * A guide's voice: a short recorded line said during a lesson, by itself and
 * with no controls (the user, 2026-11-29). The stage draws its waveform moving
 * while it speaks (`GuideMeter`), from the sound itself. The files are content
 * in `src/assets/guide/`, their words on the admin page's Voices tab, fetched the
 * first time each is said and kept.
 *
 * On the click's context, as the sound effects are: woken for as long as the
 * line lasts, so it is not cut off when the context sleeps.
 */
interface GuideVoiceState {
  /** The line being said, or null when the guide is quiet. */
  readonly speaking: string | null
}

export const useGuideVoice = create<GuideVoiceState>(() => ({ speaking: null }))

const lines = new Map<string, Promise<AudioBuffer>>()
let playing: { source: AudioBufferSourceNode; analyser: AnalyserNode } | null = null
/** Counts each line asked for, so one still loading does not start after a newer one. */
let asked = 0

/** What the guide's voice is doing now, to draw: null when it is quiet. */
export const guideAnalyser = (): AnalyserNode | null => playing?.analyser ?? null

/** Stop the guide, if it is speaking. */
export function hushGuide() {
  asked++
  if (playing) {
    playing.source.onended = null
    playing.source.stop()
    playing = null
  }
  useGuideVoice.setState({ speaking: null })
}

function load(audio: AudioContext, file: string): Promise<AudioBuffer> {
  let line = lines.get(file)
  if (!line) {
    const url = recordingUrl(`guide/${file}`)
    line = (url ? fetch(url) : Promise.reject(new Error(`no recording guide/${file}`)))
      .then((reply) => {
        if (!reply.ok) throw new Error(`${reply.status}`)
        return reply.arrayBuffer()
      })
      .then((bytes) => audio.decodeAudioData(bytes))
    // A failed fetch is tried again next time.
    line.catch(() => lines.delete(file))
    lines.set(file, line)
  }
  return line
}

/** Say one of the guide's lines, `guide/<file>`, cutting off any it was saying. */
export async function sayGuide(file: string) {
  hushGuide()
  const audio = clickContext()
  if (!audio) return
  const mine = asked
  let buffer: AudioBuffer
  try {
    buffer = await load(audio, file)
  } catch (error) {
    console.warn(`The guide's recording ${file} could not be played.`, error)
    return
  }
  if (mine !== asked) return
  wakeClickContext(buffer.duration * 1000 + 200)
  const source = audio.createBufferSource()
  source.buffer = buffer
  const analyser = audio.createAnalyser()
  analyser.fftSize = 64
  analyser.smoothingTimeConstant = 0.6
  source.connect(analyser).connect(audio.destination)
  source.onended = hushGuide
  source.start()
  playing = { source, analyser }
  useGuideVoice.setState({ speaking: file })
}
