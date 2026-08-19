import type { CollectionAfterDeleteHook, CollectionConfig } from 'payload'

import type { FixedLinkFieldValue, SanitizedFixedLinkPluginConfig } from '../types.js'

import { getClient } from '../utilities/client.js'

interface Args {
  collection: CollectionConfig
  pluginConfig: SanitizedFixedLinkPluginConfig
}

/**
 * The document is gone. The short link probably should not be.
 *
 * Pausing is the default because a short link outlives the page it was made
 * for: it is on a poster, in an email that has already been sent, in somebody's
 * bookmarks. Deleting it turns all of those into a 404 with no way back.
 */
export const retireLink =
  ({ collection, pluginConfig }: Args): CollectionAfterDeleteHook =>
  async ({ doc, req }) => {
    const { linkId } = (doc?.[pluginConfig.fieldName] as FixedLinkFieldValue) ?? {}

    if (!linkId || pluginConfig.onDelete === 'keep') {
      return doc
    }

    const api = getClient(pluginConfig)

    try {
      if (pluginConfig.onDelete === 'delete') {
        await api.deleteLink(linkId)
      } else {
        await api.updateLink(linkId, { status: 'paused' })
      }
    } catch (error) {
      req.payload.logger.error(
        { err: error },
        `FixedLink could not retire the link for a deleted '${collection.slug}' document. It is still live at FixedLink.`,
      )
    }

    return doc
  }
