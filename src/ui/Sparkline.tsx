'use client'
import React from 'react'

/**
 * Thirty numbers in eighty pixels. Not a chart, and not trying to be. It says
 * whether anything is happening, and the dashboard says the rest.
 */
export const Sparkline: React.FC<{ points: number[] }> = ({ points }) => {
  if (points.length < 2) {
    return null
  }

  const peak = Math.max(...points, 1)
  const step = 100 / (points.length - 1)

  const path = points
    .map((value, index) => `${index === 0 ? 'M' : 'L'}${index * step},${28 - (value / peak) * 26}`)
    .join(' ')

  return (
    <svg
      aria-hidden="true"
      height="28"
      preserveAspectRatio="none"
      style={{ display: 'block', width: '100%' }}
      viewBox="0 0 100 28"
    >
      <path
        d={path}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
