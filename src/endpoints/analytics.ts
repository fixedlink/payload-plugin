import type { Endpoint } from 'payload'

import type { SanitizedFixedLinkPluginConfig } from '../types.js'

import { getClient } from '../utilities/client.js'
import { asResponse, forbidden, isSignedIn } from './guard.js'

export const analyticsEndpoint = (pluginConfig: SanitizedFixedLinkPluginConfig): Endpoint => ({
  handler: async (req) => {
    if (!isSignedIn(req)) {
      return forbidden()
    }

    const id = String(req.routeParams?.id ?? '')
    const range = new URL(req.url ?? '', 'http://localhost').searchParams.get('range') ?? undefined

    try {
      return Response.json(await getClient(pluginConfig).getLinkAnalytics(id, { range }))
    } catch (error) {
      return asResponse(error)
    }
  },
  method: 'get',
  path: `${pluginConfig.routePrefix}/links/:id/analytics`,
})
