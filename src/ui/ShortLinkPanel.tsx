'use client'
import type { UIFieldClientComponent } from 'payload'

import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import React, { useCallback, useEffect, useState } from 'react'

import type { LinkAnalytics } from '@fixedlink/api-client'

import { Sparkline } from './Sparkline.js'
import { groupPath, readCustom, useEndpointBase } from './useFixedLink.js'

const RANGES = [
  { label: '7 days', value: '7d' },
  { label: '30 days', value: '30d' },
  { label: '90 days', value: '90d' },
  { label: '12 months', value: '365d' },
]

const row: React.CSSProperties = {
  alignItems: 'center',
  display: 'flex',
  gap: '.5rem',
  justifyContent: 'space-between',
}

export const ShortLinkPanel: UIFieldClientComponent = ({ field, path }) => {
  const custom = readCustom(field)
  const base = useEndpointBase(custom)
  const group = groupPath(path)

  const { id, collectionSlug } = useDocumentInfo()

  const shortUrl = useFormFields(([fields]) => fields[`${group}.shortUrl`]?.value) as
    | string
    | undefined
  const linkId = useFormFields(([fields]) => fields[`${group}.linkId`]?.value) as string | undefined
  const disabled = useFormFields(([fields]) => fields[`${group}.disabled`]?.value) as
    | boolean
    | undefined

  const [range, setRange] = useState('30d')
  const [stats, setStats] = useState<LinkAnalytics | null>(null)
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<null | string>(null)

  useEffect(() => {
    if (!linkId) {
      setStats(null)
      return
    }

    // Aborted on unmount and on every range change, so a slow answer for last
    // week cannot land after a fast one for yesterday.
    const abort = new AbortController()

    fetch(`${base}/links/${linkId}/analytics?range=${range}`, {
      credentials: 'include',
      signal: abort.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((body) => setStats(body as LinkAnalytics | null))
      .catch(() => {})

    return () => abort.abort()
  }, [base, linkId, range])

  const copy = useCallback(() => {
    if (!shortUrl) {
      return
    }

    void navigator.clipboard.writeText(shortUrl).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }, [shortUrl])

  const sync = useCallback(async () => {
    if (!id || !collectionSlug) {
      return
    }

    setBusy(true)
    setError(null)

    try {
      const response = await fetch(`${base}/sync/${collectionSlug}/${id}`, {
        credentials: 'include',
        method: 'POST',
      })

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null
        setError(body?.error ?? 'Could not make the link.')
        return
      }

      // The form holds the old value and the document now holds the new one.
      // Reloading is blunt and it is also the only thing that cannot disagree.
      window.location.reload()
    } catch {
      setError('Could not reach the server.')
    } finally {
      setBusy(false)
    }
  }, [base, collectionSlug, id])

  if (disabled) {
    return (
      <div className="field-type">
        <p style={{ color: 'var(--theme-elevation-500)', margin: 0 }}>
          Short links are off for this document.
        </p>
      </div>
    )
  }

  if (!shortUrl) {
    return (
      <div className="field-type">
        <p style={{ color: 'var(--theme-elevation-500)', margin: '0 0 .5rem' }}>
          {id ? 'No short link yet.' : 'Save the document to get a short link.'}
        </p>
        {id ? (
          <button
            className="btn btn--style-secondary btn--size-small"
            disabled={busy}
            onClick={() => void sync()}
            type="button"
          >
            {busy ? 'Working' : 'Make one now'}
          </button>
        ) : null}
        {error ? (
          <p style={{ color: 'var(--theme-error-500)', margin: '.5rem 0 0' }}>{error}</p>
        ) : null}
      </div>
    )
  }

  return (
    <div className="field-type">
      <div style={row}>
        <a href={shortUrl} rel="noreferrer" style={{ fontWeight: 600 }} target="_blank">
          {shortUrl.replace(/^https?:\/\//, '')}
        </a>
        <button
          className="btn btn--style-secondary btn--size-small"
          onClick={copy}
          style={{ margin: 0 }}
          type="button"
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      <div style={{ ...row, marginTop: '1rem' }}>
        <span style={{ fontSize: '1.5rem', fontWeight: 600 }}>{stats?.clicks ?? '-'}</span>
        <select
          onChange={(event) => setRange(event.target.value)}
          style={{ background: 'transparent', border: 0, color: 'inherit' }}
          value={range}
        >
          {RANGES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <p style={{ color: 'var(--theme-elevation-500)', margin: 0 }}>
        {stats ? `${stats.uniqueVisitors} visitors` : 'Loading'}
      </p>

      {stats ? <Sparkline points={stats.timeSeries.map((point) => point.count)} /> : null}

      <details style={{ marginTop: '1rem' }}>
        <summary style={{ cursor: 'pointer' }}>QR code</summary>
        <img
          alt={`QR code for ${shortUrl}`}
          src={`${base}/links/${linkId}/qr?format=svg`}
          style={{ display: 'block', marginTop: '.5rem', width: '100%' }}
        />
        <a download href={`${base}/links/${linkId}/qr?format=png&size=1024`}>
          Download PNG
        </a>
      </details>
    </div>
  )
}
