import type { CollectionBeforeChangeHook, CollectionConfig } from 'payload'

import type {
  FixedLinkCollectionConfig,
  FixedLinkFieldValue,
  SanitizedFixedLinkPluginConfig,
} from '../types.js'

import { getClient } from '../utilities/client.js'
import { desiredStatus } from '../utilities/status.js'
import { syncOne } from '../utilities/sync.js'

interface Args {
  collection: CollectionConfig
  pluginConfig: SanitizedFixedLinkPluginConfig
  syncConfig: FixedLinkCollectionConfig
}

/**
 * Keep the document's short link pointing at the document.
 *
 * `beforeChange` rather than `afterChange` on purpose. Writing the link back
 * afterwards means a second save, and on a collection with drafts that is a
 * second version for every publish. Here the result is folded into the same
 * write the editor asked for.
 *
 * A failure never blocks the save. The API being unreachable is not a reason
 * to refuse somebody's article, so it is logged and the document saves without
 * a link. The next save retries, and the sidebar offers a button that does the
 * same thing on demand.
 */
export const syncLink =
  ({ collection, pluginConfig, syncConfig }: Args): CollectionBeforeChangeHook =>
  async ({ data, originalDoc, req }) => {
    const { fieldName } = pluginConfig

    const state: FixedLinkFieldValue = {
      ...((originalDoc?.[fieldName] as FixedLinkFieldValue) ?? {}),
      ...((data[fieldName] as FixedLinkFieldValue) ?? {}),
    }

    const merged = { ...originalDoc, ...data }
    const api = getClient(pluginConfig)

    try {
      if (state.disabled) {
        // Opted out after the fact. Stop the link resolving, keep the id, so
        // ticking the box back on picks the same link up again.
        if (state.linkId && state.destination) {
          await api.updateLink(state.linkId, { status: 'paused' })
          data[fieldName] = { ...state, destination: null }
        }

        return data
      }

      const destination = syncConfig.url({ collection: collection.slug, doc: merged, req })

      if (!destination) {
        return data
      }

      const next = await syncOne({
        api,
        destination,
        state,
        status: desiredStatus(merged),
        syncConfig,
      })

      if (next) {
        data[fieldName] = next
      }
    } catch (error) {
      req.payload.logger.error(
        { err: error },
        `FixedLink could not sync a '${collection.slug}' document. Saving it anyway.`,
      )
    }

    return data
  }
