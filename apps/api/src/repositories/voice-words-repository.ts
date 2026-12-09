import type { Db } from '../db/index.js'
import type { VoiceWords } from '@motius/shared'

/**
 * What each recording says, typed by an admin (the Voices tab of the admin
 * page). A recording with no row has nothing typed.
 */
export class VoiceWordsRepository {
  constructor(private readonly db: Db) {}

  list(): VoiceWords[] {
    return this.db
      .prepare('SELECT file, words FROM voice_words ORDER BY file')
      .all() as VoiceWords[]
  }

  /** Keeps what a recording says, typed by the admin `by`; empty words clear it. */
  set({ file, words }: VoiceWords, by: string): VoiceWords {
    const typed = words.trim()
    if (!typed) {
      this.db.prepare('DELETE FROM voice_words WHERE file = ?').run(file)
      return { file, words: '' }
    }
    this.db
      .prepare(
        `INSERT INTO voice_words (file, words, updated_at, updated_by)
         VALUES (@file, @words, @at, @by)
         ON CONFLICT (file) DO UPDATE SET
           words = excluded.words,
           updated_at = excluded.updated_at,
           updated_by = excluded.updated_by`,
      )
      .run({ file, words: typed, at: new Date().toISOString(), by })
    return { file, words: typed }
  }
}
