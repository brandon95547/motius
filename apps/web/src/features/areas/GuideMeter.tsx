import * as React from 'react'
import { guideAnalyser, useGuideVoice } from '@/audio/guide-voice'

/** The waveform's bars. */
const BARS = 9
/** A bar's height at rest, as a share of its full height. */
const REST = 0.15
/** The shape drawn before the first sound. */
const STILL = [0.3, 0.55, 0.8, 0.6, 1, 0.6, 0.8, 0.55, 0.3]

/**
 * A voice's waveform at the stage's top left while the guide speaks
 * (`audio/guide-voice.ts`), moving with the sound itself, so the player sees
 * that something is talking to them. No words and nothing to press (the
 * user, 2026-11-29). It moves with Reduce Motion on too, as the user asked:
 * it is the voice shown, not decoration, and moves only while it speaks.
 */
export function GuideMeter() {
  const speaking = useGuideVoice((state) => state.speaking)
  const wave = React.useRef<HTMLSpanElement>(null)

  React.useEffect(() => {
    const bars = [...(wave.current?.children ?? [])] as HTMLElement[]
    if (!speaking || typeof requestAnimationFrame !== 'function') return
    const levels = new Uint8Array(32)
    let frame = 0
    const draw = () => {
      const analyser = guideAnalyser()
      if (analyser) {
        analyser.getByteFrequencyData(levels)
        // The voice's bands, low to high, mirrored about the middle bar.
        const middle = (BARS - 1) / 2
        bars.forEach((bar, at) => {
          const band = 1 + Math.round(Math.abs(at - middle) * 2)
          const level = (levels[band] ?? 0) / 255
          bar.style.transform = `scaleY(${REST + (1 - REST) * level})`
        })
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [speaking])

  if (!speaking) return null
  return (
    <div className="guide-meter" role="status" aria-label="The guide is speaking">
      <span ref={wave} className="guide-meter__wave" aria-hidden>
        {STILL.map((height, at) => (
          <span key={at} className="guide-meter__bar" style={{ transform: `scaleY(${height})` }} />
        ))}
      </span>
    </div>
  )
}
