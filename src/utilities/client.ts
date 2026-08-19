import { createApiClient } from '@fixedlink/api-client'

import type { SanitizedFixedLinkPluginConfig } from '../types.js'

/**
 * One client per plugin config. The key is read once, here, and never reaches
 * the admin bundle: every browser-side read goes through the plugin's own
 * endpoints instead.
 */
export const getClient = (pluginConfig: SanitizedFixedLinkPluginConfig) =>
  createApiClient({
    baseUrl: pluginConfig.baseUrl,
    getToken: () => pluginConfig.apiKey,
  })
