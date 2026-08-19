import type { PayloadRequest } from 'payload'

import { ApiError } from '@fixedlink/api-client'

/** Nobody who is not signed in to Payload gets to spend our API key. */
export const forbidden = () =>
  Response.json({ error: 'You must be signed in.' }, { status: 403 })

export const isSignedIn = (req: PayloadRequest) => Boolean(req.user)

/**
 * Pass the API's own status and message through rather than flattening
 * everything to a 500. "Your plan does not include this" is worth reading.
 */
export const asResponse = (error: unknown) => {
  if (error instanceof ApiError) {
    return Response.json({ code: error.code, error: error.message }, { status: error.status || 502 })
  }

  return Response.json({ error: 'FixedLink could not be reached.' }, { status: 502 })
}
