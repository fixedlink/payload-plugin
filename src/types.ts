import type { PayloadRequest, TypeWithID } from 'payload'

/** Everything the plugin needs to know about one synced collection. */
export interface FixedLinkCollectionConfig {
  /** Slug of the collection to sync. */
  collection: string
  /**
   * The public URL of a document. There is no canonical URL in Payload, so the
   * host app has to say. Return null to skip a document entirely.
   */
  url: (args: {
    /** Slug of the collection the document belongs to. */
    collection: string
    doc: Record<string, unknown>
    req: PayloadRequest
  }) => null | string
  /** Tags applied to every link this collection creates. */
  tags?: string[]
  /** Watch the destination and email when it stops answering. */
  monitor?: boolean
  /** Custom domain to publish on. Overridden per document by the domain picker. */
  domainId?: string
}

export interface FixedLinkPluginConfig {
  /** An API key from Dashboard, Settings, API. Keep it in an env var. */
  apiKey: string
  /** Which collections get a short link, and what URL it points at. */
  collections: FixedLinkCollectionConfig[]
  /**
   * Origin of the FixedLink deployment. Only worth setting if you are pointed
   * at a self-hosted instance.
   *
   * @default 'https://fixed.link'
   */
  baseUrl?: string
  /**
   * Turn the plugin off without uninstalling it. The fields stay on the
   * documents, so nothing is lost and nothing is written.
   *
   * @default true
   */
  enabled?: boolean
  /**
   * Name of the group field the plugin adds to each synced collection.
   *
   * @default 'fixedlink'
   */
  fieldName?: string
  /**
   * What happens to the short link when its document is deleted.
   *
   * `pause` keeps the link and stops it resolving, which is the safe default:
   * a short link may be on a poster. `delete` removes it for good. `keep`
   * leaves it pointing at a page that is no longer there.
   *
   * @default 'pause'
   */
  onDelete?: 'delete' | 'keep' | 'pause'
  /**
   * Path the plugin mounts its admin endpoints under, relative to the Payload
   * API route.
   *
   * @default '/fixedlink'
   */
  routePrefix?: string
}

export type SanitizedFixedLinkPluginConfig = Required<
  Omit<FixedLinkPluginConfig, 'collections'>
> & {
  collections: FixedLinkCollectionConfig[]
}

/** What the plugin stores on a synced document. */
export interface FixedLinkFieldValue {
  linkId?: null | string
  slug?: null | string
  shortUrl?: null | string
  /** The URL the link currently points at, so an unchanged save costs no call. */
  destination?: null | string
  domainId?: null | string
  disabled?: boolean | null
}

export type SyncedDocument = TypeWithID & Record<string, unknown>
