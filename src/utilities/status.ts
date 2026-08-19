/**
 * A short link is only live while its document is.
 *
 * Collections without drafts have no `_status`, and there is nothing to infer
 * from that, so those links are left alone.
 */
export const desiredStatus = (doc: Record<string, unknown>): 'active' | 'paused' | undefined => {
  if (doc._status === 'published') {
    return 'active'
  }

  if (doc._status === 'draft') {
    return 'paused'
  }

  return undefined
}
