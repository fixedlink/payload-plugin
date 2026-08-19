import type { Endpoint } from 'payload'

import type { QrOptions } from '@fixedlink/api-client'

import type { SanitizedFixedLinkPluginConfig } from '../types.js'

import { getClient } from '../utilities/client.js'
import { asResponse, forbidden, isSignedIn } from './guard.js'

/**
 * The QR code, proxied.
 *
 * `/links/:id/qr` is authenticated, so the sidebar cannot point an `img` tag at
 * it. This route can, because it holds the key and the browser holds a Payload
 * session.
 */
export const qrEndpoint = (pluginConfig: SanitizedFixedLinkPluginConfig): Endpoint => ({
  handler: async (req) => {
    if (!isSignedIn(req)) {
      return forbidden()
    }

    const id = String(req.routeParams?.id ?? '')
    const params = new URL(req.url ?? '', 'http://localhost').searchParams

    const options: QrOptions = {
      format: params.get('format') === 'png' ? 'png' : 'svg',
    }

    const size = Number(params.get('size'))
    if (Number.isFinite(size) && size > 0) {
      options.size = size
    }

    try {
      const qr = await getClient(pluginConfig).getLinkQr(id, options)

      return new Response(qr.body, {
        headers: {
          // A QR code for a short URL never changes, and a short URL is the one
          // thing about a link that cannot be edited.
          'Cache-Control': 'private, max-age=86400',
          'Content-Type': qr.contentType,
        },
      })
    } catch (error) {
      return asResponse(error)
    }
  },
  method: 'get',
  path: `${pluginConfig.routePrefix}/links/:id/qr`,
})
