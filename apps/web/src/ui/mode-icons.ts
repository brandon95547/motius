import { GraduationCap, Headphones, Target, type LucideIcon } from 'lucide-react'
import type { LearningMode } from '@motius/shared'

/** One per mode, wherever a mode is chosen, so it looks the same everywhere. */
export const MODE_ICONS: Record<LearningMode, LucideIcon> = {
  listen: Headphones,
  learn: GraduationCap,
  practice: Target,
}
