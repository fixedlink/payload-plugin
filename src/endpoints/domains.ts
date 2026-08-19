import type { Endpoint } from 'payload'

import type { SanitizedFixedLinkPluginConfig } from '../types.js'

import { getClient } from '../utilities/client.js'
import { asResponse, forbidden, isSignedIn } from './guard.js'

/** The account's verified custom domains, for the picker. */
export const domainsEndpoint = (pluginConfig: SanitizedFixedLinkPluginConfig): Endpoint => ({
  handler: async (req) => {
    if (!isSignedIn(req)) {
      return forbidden()
    }

    try {
      return Response.json(await getClient(pluginConfig).listDomains())
    } catch (error) {
      // A plan without custom domains answers 402 here, and the picker treats
      // that as "there are none" rather than as a failure.
      return asResponse(error)
    }
  },
  method: 'get',
  path: `${pluginConfig.routePrefix}/domains`,
})
