import type { FastifyInstance } from 'fastify'
import { describe, expect, it } from 'vitest'
import { voiceWordsSchema } from '@motius/shared'
import { createTestApp } from './helpers.js'

/** What each recording says: typed by an admin, for the admin page's Voices tab. */
const list = (app: FastifyInstance) => app.inject({ method: 'GET', url: '/api/v1/voices/words' })
const set = (app: FastifyInstance, payload: object) =>
  app.inject({ method: 'PUT', url: '/api/v1/voices/words', payload })
const GUIDE = 'guide/take-notice-of-the-hand.webm'

describe('voice words', () => {
  it('starts with none, and keeps what an admin types, trimmed', async () => {
    const admin = await createTestApp()
    expect((await list(admin)).json()).toEqual({ items: [] })
    const res = await set(admin, { file: GUIDE, words: '  Take notice of the hand.  ' })
    expect(res.statusCode).toBe(200)
    expect(voiceWordsSchema.parse(res.json())).toEqual({
      file: GUIDE,
      words: 'Take notice of the hand.',
    })
    expect((await list(admin)).json().items).toEqual([
      { file: GUIDE, words: 'Take notice of the hand.' },
    ])
  })

  it('clears a recording set back to empty', async () => {
    const admin = await createTestApp()
    await set(admin, { file: GUIDE, words: 'Something' })
    await set(admin, { file: GUIDE, words: ' ' })
    expect((await list(admin)).json().items).toEqual([])
  })

  it('refuses a player both ways, and somebody signed out', async () => {
    const player = await createTestApp({ as: 'player' })
    expect((await list(player)).statusCode).toBe(403)
    expect((await set(player, { file: GUIDE, words: 'x' })).statusCode).toBe(403)
    const nobody = await createTestApp({ as: 'nobody' })
    expect((await list(nobody)).statusCode).toBe(401)
    expect((await set(nobody, { file: GUIDE, words: 'x' })).statusCode).toBe(401)
  })

  it('refuses a file that is not a recording, and words too long', async () => {
    const admin = await createTestApp()
    for (const file of [
      '../secrets.mp3',
      'narration/x.wav',
      'other/x.webm',
      'narration/X.webm',
      'narration/x.mp3',
    ])
      expect((await set(admin, { file, words: 'x' })).statusCode, file).toBe(400)
    expect((await set(admin, { file: GUIDE, words: 'x'.repeat(2001) })).statusCode).toBe(400)
  })
})
