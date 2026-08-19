import type { CollectionConfig, Field } from 'payload'

import type { SanitizedFixedLinkPluginConfig } from '../types.js'

interface Args {
  collection: CollectionConfig
  pluginConfig: SanitizedFixedLinkPluginConfig
}

/**
 * One group in the sidebar, and most of it is hidden.
 *
 * The ids and the short URL are stored rather than fetched because the sidebar
 * has to render before any request finishes, and because knowing which link
 * belongs to which document is what makes the sync idempotent.
 */
export const getFields = ({ collection, pluginConfig }: Args): Field[] => {
  const custom = {
    fixedlink: {
      baseUrl: pluginConfig.baseUrl,
      fieldName: pluginConfig.fieldName,
      routePrefix: pluginConfig.routePrefix,
    },
  }

  const group: Field = {
    name: pluginConfig.fieldName,
    type: 'group',
    admin: { position: 'sidebar' },
    fields: [
      {
        name: 'panel',
        type: 'ui',
        admin: {
          components: { Field: '@fixedlink/payload/client#ShortLinkPanel' },
          custom,
        },
      },
      {
        name: 'domainId',
        type: 'text',
        admin: {
          components: { Field: '@fixedlink/payload/client#DomainSelect' },
          custom,
        },
        label: 'Domain',
      },
      {
        name: 'disabled',
        type: 'checkbox',
        admin: {
          description: 'Leave this document out of FixedLink. An existing link stops resolving.',
        },
        label: 'No short link',
      },
      { name: 'linkId', type: 'text', admin: { hidden: true } },
      { name: 'slug', type: 'text', admin: { hidden: true } },
      { name: 'shortUrl', type: 'text', admin: { hidden: true } },
      { name: 'destination', type: 'text', admin: { hidden: true } },
    ],
    label: 'Short link',
  }

  return [...collection.fields, group]
}
