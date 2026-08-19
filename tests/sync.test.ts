import type { ApiClient, Link } from '@fixedlink/api-client'

import { ApiError } from '@fixedlink/api-client'
import { describe, expect, it, vi } from 'vitest'

import { desiredStatus } from '../src/utilities/status.js'
import { syncOne } from '../src/utilities/sync.js'

const link = (overrides: Partial<Link> = {}): Link => ({
  id: 'lnk_1',
  clicks: 0,
  category: null,
  createdAt: '2026-08-18T00:00:00.000Z',
  destination: 'https://acme.com/blog/hello',
  domain: null,
  shortUrl: 'https://fixed.link/hello',
  slug: 'hello',
  state: 'active',
  status: 'active',
  tags: [],
  updatedAt: '2026-08-18T00:00:00.000Z',
  ...overrides,
})

const client = (overrides: Partial<ApiClient> = {}) =>
  ({
    createLink: vi.fn(async () => link()),
    updateLink: vi.fn(async () => link()),
    ...overrides,
  }) as unknown as ApiClient

const syncConfig = { collection: 'posts', url: () => null }

describe('syncOne', () => {
  it('creates a link for a document that has none', async () => {
    const api = client()

    const next = await syncOne({
      api,
      destination: 'https://acme.com/blog/hello',
      state: {},
      status: 'active',
      syncConfig,
    })

    expect(api.createLink).toHaveBeenCalledWith({
      destination: 'https://acme.com/blog/hello',
      domainId: null,
      monitor: undefined,
      tags: undefined,
    })
    expect(next?.linkId).toBe('lnk_1')
    expect(next?.shortUrl).toBe('https://fixed.link/hello')
  })

  it('pauses a link created for a draft', async () => {
    const api = client({ updateLink: vi.fn(async () => link({ status: 'paused' })) })

    await syncOne({
      api,
      destination: 'https://acme.com/blog/hello',
      state: {},
      status: 'paused',
      syncConfig,
    })

    expect(api.updateLink).toHaveBeenCalledWith('lnk_1', { status: 'paused' })
  })

  it('costs nothing when the destination and the status are unchanged', async () => {
    const api = client()

    const next = await syncOne({
      api,
      destination: 'https://acme.com/blog/hello',
      state: { destination: 'https://acme.com/blog/hello', linkId: 'lnk_1' },
      status: undefined,
      syncConfig,
    })

    expect(next).toBeNull()
    expect(api.updateLink).not.toHaveBeenCalled()
  })

  it('moves the link when the document moves', async () => {
    const api = client()

    await syncOne({
      api,
      destination: 'https://acme.com/blog/hello-again',
      state: { destination: 'https://acme.com/blog/hello', linkId: 'lnk_1' },
      status: undefined,
      syncConfig,
    })

    expect(api.updateLink).toHaveBeenCalledWith('lnk_1', {
      destination: 'https://acme.com/blog/hello-again',
    })
  })

  it('forgets a link that was deleted at FixedLink', async () => {
    const api = client({
      updateLink: vi.fn(async () => {
        throw new ApiError(404, 'NOT_FOUND', 'Link not found')
      }),
    })

    const next = await syncOne({
      api,
      destination: 'https://acme.com/blog/moved',
      state: { destination: 'https://acme.com/blog/hello', linkId: 'lnk_1' },
      status: undefined,
      syncConfig,
    })

    expect(next?.linkId).toBeNull()
  })

  it('lets anything else through to the caller, which logs it', async () => {
    const api = client({
      updateLink: vi.fn(async () => {
        throw new ApiError(402, 'UPGRADE_REQUIRED', 'API access is a paid feature.')
      }),
    })

    await expect(
      syncOne({
        api,
        destination: 'https://acme.com/blog/moved',
        state: { destination: 'https://acme.com/blog/hello', linkId: 'lnk_1' },
        status: undefined,
        syncConfig,
      }),
    ).rejects.toThrow('API access is a paid feature.')
  })
})

describe('desiredStatus', () => {
  it('follows the document', () => {
    expect(desiredStatus({ _status: 'published' })).toBe('active')
    expect(desiredStatus({ _status: 'draft' })).toBe('paused')
  })

  it('leaves a collection without drafts alone', () => {
    expect(desiredStatus({})).toBeUndefined()
  })
})
