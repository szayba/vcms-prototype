/**
 * format.ts — VCM shared formatting utilities
 */

const DATE_FMT = new Intl.DateTimeFormat('en-AU', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

const DATETIME_FMT = new Intl.DateTimeFormat('en-AU', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

/**
 * Format an ISO date string as "29 Jun 2026"
 */
export function formatDate(iso: string): string {
  if (!iso) return '—'
  try {
    return DATE_FMT.format(new Date(iso))
  } catch {
    return iso
  }
}

/**
 * Format an ISO date string as "29 Jun 2026, 2:34 PM"
 */
export function formatDateTime(iso: string): string {
  if (!iso) return '—'
  try {
    return DATETIME_FMT.format(new Date(iso))
  } catch {
    return iso
  }
}

/**
 * Format an ISO date string as a relative time string.
 * e.g. "just now", "2 minutes ago", "3 hours ago", "2 days ago", "4 weeks ago", "6 months ago", "2 years ago"
 */
export function formatRelative(iso: string): string {
  if (!iso) return '—'
  try {
    const date = new Date(iso)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffSec = Math.floor(diffMs / 1000)

    if (diffSec < 0) {
      // Future date — show how far ahead
      const futureSec = Math.abs(diffSec)
      if (futureSec < 60) return 'in a few seconds'
      const futureMin = Math.floor(futureSec / 60)
      if (futureMin < 60) return `in ${futureMin} minute${futureMin !== 1 ? 's' : ''}`
      const futureHr = Math.floor(futureMin / 60)
      if (futureHr < 24) return `in ${futureHr} hour${futureHr !== 1 ? 's' : ''}`
      const futureDays = Math.floor(futureHr / 24)
      if (futureDays < 7) return `in ${futureDays} day${futureDays !== 1 ? 's' : ''}`
      const futureWeeks = Math.floor(futureDays / 7)
      if (futureWeeks < 5) return `in ${futureWeeks} week${futureWeeks !== 1 ? 's' : ''}`
      const futureMonths = Math.floor(futureDays / 30)
      if (futureMonths < 12) return `in ${futureMonths} month${futureMonths !== 1 ? 's' : ''}`
      const futureYears = Math.floor(futureDays / 365)
      return `in ${futureYears} year${futureYears !== 1 ? 's' : ''}`
    }

    if (diffSec < 30) return 'just now'
    if (diffSec < 60) return `${diffSec} seconds ago`

    const diffMin = Math.floor(diffSec / 60)
    if (diffMin < 60) return `${diffMin} minute${diffMin !== 1 ? 's' : ''} ago`

    const diffHr = Math.floor(diffMin / 60)
    if (diffHr < 24) return `${diffHr} hour${diffHr !== 1 ? 's' : ''} ago`

    const diffDays = Math.floor(diffHr / 24)
    if (diffDays < 7) return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`

    const diffWeeks = Math.floor(diffDays / 7)
    if (diffWeeks < 5) return `${diffWeeks} week${diffWeeks !== 1 ? 's' : ''} ago`

    const diffMonths = Math.floor(diffDays / 30)
    if (diffMonths < 12) return `${diffMonths} month${diffMonths !== 1 ? 's' : ''} ago`

    const diffYears = Math.floor(diffDays / 365)
    return `${diffYears} year${diffYears !== 1 ? 's' : ''} ago`
  } catch {
    return iso
  }
}

/**
 * Convert a string to Title Case.
 * e.g. "john smith" → "John Smith"
 */
export function formatName(s: string): string {
  if (!s) return ''
  return s
    .toLowerCase()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

/**
 * Extract initials from a name — first letter of each word, max 2 characters, uppercase.
 * e.g. "Jordan Smith" → "JS", "Alice" → "A", "Mary Jane Watson" → "MJ"
 */
export function initials(name: string): string {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase()
}

/**
 * Capitalize the first letter of a string.
 * e.g. "hello world" → "Hello world"
 */
export function capitalize(s: string): string {
  if (!s) return ''
  return s.charAt(0).toUpperCase() + s.slice(1)
}
