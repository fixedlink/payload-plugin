import type { Endpoint } from 'payload'

import type { SanitizedFixedLinkPluginConfig } from '../types.js'

import { analyticsEndpoint } from './analytics.js'
import { domainsEndpoint } from './domains.js'
import { qrEndpoint } from './qr.js'
import { syncEndpoint } from './sync.js'

/**
 * The admin panel reads FixedLink through here, never directly.
 *
 * The API key is a server secret and the admin bundle is a browser bundle, so
 * there is no version of this where the key is handed to the client. These four
 * routes are the whole of what the sidebar is allowed to ask for, and each one
 * refuses anybody who is not signed in to Payload.
 */
export const getEndpoints = (pluginConfig: SanitizedFixedLinkPluginConfig): Endpoint[] => [
  domainsEndpoint(pluginConfig),
  analyticsEndpoint(pluginConfig),
  qrEndpoint(pluginConfig),
  syncEndpoint(pluginConfig),
]
