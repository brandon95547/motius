import { Music } from 'lucide-react'
import { BarButton } from '@/ui/BarButton'
import { useMusicOn } from '@/audio/background-music'

/** The bar's music button, where a game or a lesson has music: lit while it is on. */
export function MusicButton() {
  const on = useMusicOn((state) => state.on)
  const toggle = useMusicOn((state) => state.toggle)
  return (
    <BarButton
      look="icon"
      label={`Background music ${on ? 'on' : 'off'}`}
      icon={<Music />}
      aria-pressed={on}
      onClick={toggle}
    />
  )
}
