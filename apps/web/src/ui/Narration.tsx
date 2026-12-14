import * as React from 'react'
import { Pause, Volume2 } from 'lucide-react'
import { recordingUrl } from '@/lib/recordings'
import { IconButton } from '@/ui/Button'

/**
 * Words read aloud — a lesson's objective, a challenge, or a tip: played by
 * itself every time its dialog opens (the user, 2026-12-14). Paused or played
 * on from its button. The file is content, named by the lesson or the tip, and
 * fetched only when it plays.
 */
export function Narration({
  file,
  open,
  folder = 'narration',
  label = 'Read the objective aloud',
  variant = 'outlined',
}: {
  file: string
  open: boolean
  /** Which recordings it is among: a lesson's narration, or the guide's lines. */
  folder?: 'narration' | 'guide'
  /** What its play button is called. */
  label?: string
  variant?: 'outlined' | 'tonal'
}) {
  const audio = React.useRef<HTMLAudioElement | null>(null)
  // What the sound is doing, from the sound itself: a start that was cut
  // short or refused, whenever its answer comes, never says it is playing.
  const [playing, setPlaying] = React.useState(false)

  const stop = React.useCallback(() => {
    const element = audio.current
    if (!element) return
    element.pause()
    element.currentTime = 0
  }, [])

  const pause = React.useCallback(() => audio.current?.pause(), [])

  // From the start the first time and after the end; else on from the pause.
  const play = React.useCallback(() => {
    const src = recordingUrl(`${folder}/${file}`)
    if (!src) return
    if (!audio.current) {
      const element = new Audio()
      element.preload = 'none'
      element.onplaying = () => setPlaying(true)
      element.onpause = () => setPlaying(false)
      element.onended = () => setPlaying(false)
      audio.current = element
    }
    const element = audio.current
    if (!element.src.endsWith(src)) element.src = src
    else if (element.ended) element.currentTime = 0
    element.play().catch(() => {
      // The browser keeps sound for a tap or a click: with no click yet on the
      // page it refuses to start it by itself, and the button is there to ask.
      // Or a pause or a close cut the start short. Either way it is not playing.
    })
  }, [file, folder])

  // Read as the dialog opens; quiet as it closes, or as the lesson changes.
  React.useEffect(() => {
    if (!open) return
    play()
    return stop
  }, [open, play, stop])

  // A speaker, in the theme's light blue: words to hear, not a track to play (the user, 2026-12-10).
  const ink =
    variant === 'outlined'
      ? 'border-[var(--ds-info-border)] text-[var(--ds-info-text)] hover:border-[var(--ds-info-text)] hover:text-[var(--ds-info-text)]'
      : ''
  return playing ? (
    <IconButton
      label="Pause"
      icon={<Pause size={20} />}
      variant={variant}
      className={ink}
      onClick={pause}
    />
  ) : (
    <IconButton
      label={label}
      icon={<Volume2 size={20} />}
      variant={variant}
      className={ink}
      onClick={play}
    />
  )
}

/**
 * A dialog's words with their play button to the right, where they are read
 * aloud: a challenge, or which hand is which.
 */
export function NarratedText({
  file,
  open,
  children,
}: {
  file?: string
  open: boolean
  children: React.ReactNode
}) {
  return (
    <div className="narrated">
      <p className="narrated__text">{children}</p>
      {file && <Narration file={file} open={open} />}
    </div>
  )
}
