import type { Endpoint } from 'payload'

import type { FixedLinkFieldValue, SanitizedFixedLinkPluginConfig } from '../types.js'

import { getClient } from '../utilities/client.js'
import { desiredStatus } from '../utilities/status.js'
import { syncOne } from '../utilities/sync.js'
import { asResponse, forbidden, isSignedIn } from './guard.js'

/**
 * Make the link now.
 *
 * The save hook swallows its failures so a document is never blocked, which
 * leaves an editor looking at a sidebar that says the link is missing and no
 * way to do anything about it. This is that way.
 */
export const syncEndpoint = (pluginConfig: SanitizedFixedLinkPluginConfig): Endpoint => ({
  handler: async (req) => {
    if (!isSignedIn(req)) {
      return forbidden()
    }

    const collection = String(req.routeParams?.collection ?? '')
    const id = String(req.routeParams?.id ?? '')

    const syncConfig = pluginConfig.collections.find((entry) => entry.collection === collection)

    if (!syncConfig) {
      return Response.json({ error: 'That collection does not have short links.' }, { status: 404 })
    }

    const { fieldName } = pluginConfig

    try {
      // `draft: true` asks for the newest version rather than the published
      // one, which is the version the editor is looking at.
      const doc = (await req.payload.findByID({
        id,
        collection,
        depth: 0,
        draft: true,
        req,
      })) as Record<string, unknown>

      const destination = syncConfig.url({ collection, doc, req })

      if (!destination) {
        return Response.json({ error: 'This document has no public URL yet.' }, { status: 422 })
      }

      const state = (doc[fieldName] as FixedLinkFieldValue) ?? {}

      const next = await syncOne({
        api: getClient(pluginConfig),
        destination,
        state,
        status: desiredStatus(doc),
        syncConfig,
      })

      if (next) {
        await req.payload.update({
          id,
          collection,
          data: { [fieldName]: next },
          depth: 0,
          // Saving a draft as published would put an unfinished document on the
          // site, which is not what asking for a short link means.
          draft: doc._status === 'draft',
          req,
        })
      }

      return Response.json(next ?? state)
    } catch (error) {
      return asResponse(error)
    }
  },
  method: 'post',
  path: `${pluginConfig.routePrefix}/sync/:collection/:id`,
})
