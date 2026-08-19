'use client'
import type { TextFieldClientComponent } from 'payload'

import { useField, useFormFields } from '@payloadcms/ui'
import { useEffect, useState } from 'react'

import type { Domain } from '@fixedlink/api-client'

import { groupPath, readCustom, useEndpointBase } from './useFixedLink.js'

/**
 * Which domain the link is published on.
 *
 * Frozen once the link exists, because `PATCH /links/{id}` cannot move a link
 * between domains. Offering a control that silently does nothing would be
 * worse than showing the answer and refusing to change it.
 */
export const DomainSelect: TextFieldClientComponent = ({ field, path }) => {
  const custom = readCustom(field)
  const base = useEndpointBase(custom)
  const group = groupPath(path)

  const { setValue, value } = useField<string>({ path })
  const linkId = useFormFields(([fields]) => fields[`${group}.linkId`]?.value) as string | undefined

  const [domains, setDomains] = useState<Domain[] | null>(null)

  useEffect(() => {
    const abort = new AbortController()

    fetch(`${base}/domains`, { credentials: 'include', signal: abort.signal })
      .then((response) => (response.ok ? response.json() : { data: [] }))
      .then((body: { data?: Domain[] }) => setDomains(body?.data ?? []))
      .catch(() => setDomains([]))

    return () => abort.abort()
  }, [base])

  // A plan without custom domains answers 402 and the list comes back empty.
  // There is nothing to choose between, so the field does not appear at all.
  if (!domains?.length) {
    return null
  }

  const current = domains.find((domain) => domain.id === value)

  if (linkId) {
    return (
      <div className="field-type">
        <label className="field-label">Domain</label>
        <p style={{ color: 'var(--theme-elevation-500)', margin: 0 }}>
          {current?.hostname ?? 'Default'}
        </p>
      </div>
    )
  }

  return (
    <div className="field-type">
      <label className="field-label" htmlFor={path}>
        Domain
      </label>
      <select
        id={path}
        onChange={(event) => setValue(event.target.value || null)}
        value={value ?? ''}
      >
        <option value="">Default</option>
        {domains.map((domain) => (
          <option key={domain.id} value={domain.id}>
            {domain.hostname}
          </option>
        ))}
      </select>
    </div>
  )
}
