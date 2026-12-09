import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { collectionSchema, voiceWordsSchema } from '@motius/shared'
import { requireAdmin } from '../plugins/auth.js'

/**
 * What each recording says, as an admin typed it, for the admin page's Voices
 * tab. Admins only, both ways: no player needs it.
 */
export const voiceRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    '/voices/words',
    {
      onRequest: requireAdmin,
      schema: {
        tags: ['voices'],
        summary: 'What each recording says, where an admin has typed it (admins only)',
        response: { 200: collectionSchema(voiceWordsSchema) },
      },
    },
    async () => ({ items: app.voiceWords.list() }),
  )

  app.put(
    '/voices/words',
    {
      onRequest: requireAdmin,
      schema: {
        tags: ['voices'],
        summary: 'Set what a recording says (admins only)',
        description: 'Empty words clear it.',
        body: voiceWordsSchema,
        response: { 200: voiceWordsSchema },
      },
    },
    async (request) => app.voiceWords.set(request.body, request.account!.email),
  )
}
