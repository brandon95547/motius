import { z } from 'zod'

/**
 * A recording the app plays, by its place in the web app's `public/`: a
 * lesson's narration, or one of the guide's lines.
 */
export const recordingFileSchema = z
  .string()
  .max(120)
  .regex(/^(narration|guide)\/[a-z0-9-]+\.webm$/)

/** What a recording says, as an admin typed it. Empty clears it. */
export const voiceWordsSchema = z.object({
  file: recordingFileSchema,
  words: z.string().max(2000),
})

export type VoiceWords = z.infer<typeof voiceWordsSchema>
