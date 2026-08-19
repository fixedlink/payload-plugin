'use client'
import { useConfig } from '@payloadcms/ui'

/** What `admin.custom` carries from the server config into the browser. */
export interface FixedLinkCustom {
  baseUrl: string
  fieldName: string
  routePrefix: string
}

const FALLBACK: FixedLinkCustom = {
  baseUrl: 'https://fixed.link',
  fieldName: 'fixedlink',
  routePrefix: '/fixedlink',
}

export const readCustom = (field: unknown): FixedLinkCustom => {
  const custom = (field as { admin?: { custom?: { fixedlink?: Partial<FixedLinkCustom> } } })?.admin
    ?.custom?.fixedlink

  return { ...FALLBACK, ...custom }
}

/** Where the plugin's own endpoints live, from the browser's point of view. */
export const useEndpointBase = (custom: FixedLinkCustom): string => {
  const { config } = useConfig()

  return `${config.serverURL ?? ''}${config.routes.api}${custom.routePrefix}`
}

/** `fixedlink.panel` and `fixedlink.domainId` both want `fixedlink`. */
export const groupPath = (path: string): string => path.split('.').slice(0, -1).join('.')
