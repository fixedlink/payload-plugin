import type { ApiClient, Link } from '@fixedlink/api-client'

import { ApiError } from '@fixedlink/api-client'

import type { FixedLinkCollectionConfig, FixedLinkFieldValue } from '../types.js'

/** What the group field holds after a create or an update. */
export const fromLink = (link: Link, previous: FixedLinkFieldValue): FixedLinkFieldValue => ({
  ...previous,
  destination: link.destination,
  domainId: link.domain?.id ?? null,
  linkId: link.id,
  shortUrl: link.shortUrl,
  slug: link.slug,
})

interface SyncArgs {
  api: ApiClient
  destination: string
  state: FixedLinkFieldValue
  status: 'active' | 'paused' | undefined
  syncConfig: FixedLinkCollectionConfig
}

/**
 * Create the link, or move it to where the document now lives.
 *
 * Returns the new field value, or null when there was nothing to do. Throws
 * only what the caller should log; a document is never blocked from saving
 * because the API was unreachable.
 */
export const syncOne = async ({
  api,
  destination,
  state,
  status,
  syncConfig,
}: SyncArgs): Promise<FixedLinkFieldValue | null> => {
  if (!state.linkId) {
    const created = await api.createLink({
      destination,
      domainId: state.domainId ?? syncConfig.domainId ?? null,
      monitor: syncConfig.monitor,
      tags: syncConfig.tags,
    })

    // A document created as a draft gets its short link straight away, paused.
    // Knowing the URL before you publish is most of the point of a link that
    // never changes, and `POST /links` has no status to set on the way in.
    if (status === 'paused') {
      const paused = await api.updateLink(created.id, { status: 'paused' })
      return fromLink(paused, state)
    }

    return fromLink(created, state)
  }

  const patch: Parameters<ApiClient['updateLink']>[1] = {}

  if (destination !== state.destination) {
    patch.destination = destination
  }

  if (status) {
    patch.status = status
  }

  if (Object.keys(patch).length === 0) {
    return null
  }

  try {
    return fromLink(await api.updateLink(state.linkId, patch), state)
  } catch (error) {
    // The link was deleted in the FixedLink dashboard. Forget the id so the
    // next save makes a new one, rather than failing forever against a ghost.
    if (error instanceof ApiError && error.isNotFound) {
      return { ...state, destination: null, linkId: null, shortUrl: null, slug: null }
    }

    throw error
  }
}
