import type { Config } from 'payload'

import type { FixedLinkPluginConfig, SanitizedFixedLinkPluginConfig } from './types.js'

import { getEndpoints } from './endpoints/index.js'
import { getFields } from './fields/getFields.js'
import { retireLink } from './hooks/retireLink.js'
import { syncLink } from './hooks/syncLink.js'

export type {
  FixedLinkCollectionConfig,
  FixedLinkFieldValue,
  FixedLinkPluginConfig,
} from './types.js'

export const fixedLinkPlugin =
  (incoming: FixedLinkPluginConfig) =>
  (config: Config): Config => {
    const pluginConfig: SanitizedFixedLinkPluginConfig = {
      apiKey: incoming.apiKey,
      baseUrl: incoming.baseUrl ?? 'https://fixed.link',
      collections: incoming.collections ?? [],
      enabled: incoming.enabled ?? true,
      fieldName: incoming.fieldName ?? 'fixedlink',
      onDelete: incoming.onDelete ?? 'pause',
      routePrefix: incoming.routePrefix ?? '/fixedlink',
    }

    /**
     * No key is a warning, not a crash.
     *
     * `payload generate:types` and a docker build both run this file without
     * the runtime environment, and refusing to build there would make the
     * plugin the reason a deploy fails.
     */
    if (pluginConfig.enabled && !pluginConfig.apiKey) {
      // eslint-disable-next-line no-console
      console.warn('FixedLink: no apiKey, so nothing will be synced.')
      pluginConfig.enabled = false
    }

    const collections = (config.collections ?? []).map((collection) => {
      const syncConfig = pluginConfig.collections.find(
        (entry) => entry.collection === collection.slug,
      )

      if (!syncConfig) {
        return collection
      }

      // Fields are added even when the plugin is off. Dropping them would drop
      // the column, and with it every link id we have.
      const withFields = { ...collection, fields: getFields({ collection, pluginConfig }) }

      if (!pluginConfig.enabled) {
        return withFields
      }

      return {
        ...withFields,
        hooks: {
          ...collection.hooks,
          afterDelete: [
            ...(collection.hooks?.afterDelete ?? []),
            retireLink({ collection, pluginConfig }),
          ],
          beforeChange: [
            ...(collection.hooks?.beforeChange ?? []),
            syncLink({ collection, pluginConfig, syncConfig }),
          ],
        },
      }
    })

    return {
      ...config,
      collections,
      endpoints: pluginConfig.enabled
        ? [...(config.endpoints ?? []), ...getEndpoints(pluginConfig)]
        : config.endpoints,
    }
  }
