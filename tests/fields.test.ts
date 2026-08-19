import type { CollectionConfig } from 'payload'

import { describe, expect, it } from 'vitest'

import type { SanitizedFixedLinkPluginConfig } from '../src/types.js'

import { getFields } from '../src/fields/getFields.js'

const pluginConfig: SanitizedFixedLinkPluginConfig = {
  apiKey: 'fl_test',
  baseUrl: 'https://fixed.link',
  collections: [],
  enabled: true,
  fieldName: 'fixedlink',
  onDelete: 'pause',
  routePrefix: '/fixedlink',
}

const collection = {
  slug: 'posts',
  fields: [{ name: 'title', type: 'text' }],
} as CollectionConfig

describe('getFields', () => {
  it('keeps every field the collection already had', () => {
    const fields = getFields({ collection, pluginConfig })

    expect(fields[0]).toEqual({ name: 'title', type: 'text' })
  })

  it('adds one group, in the sidebar', () => {
    const group = getFields({ collection, pluginConfig }).at(-1)

    expect(group).toMatchObject({ name: 'fixedlink', type: 'group' })
    expect((group as { admin: { position: string } }).admin.position).toBe('sidebar')
  })

  it('hides everything the editor cannot act on', () => {
    const group = getFields({ collection, pluginConfig }).at(-1) as {
      fields: { admin?: { hidden?: boolean }; name?: string }[]
    }

    const hidden = group.fields.filter((field) => field.admin?.hidden).map((field) => field.name)

    expect(hidden).toEqual(['linkId', 'slug', 'shortUrl', 'destination'])
  })
})
