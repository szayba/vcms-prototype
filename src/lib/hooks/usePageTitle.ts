/**
 * usePageTitle — sets document.title on mount (and when title changes).
 *
 * Usage:
 *   usePageTitle('Dashboard')
 *   usePageTitle('Visitors | VCMS')
 */
import { useEffect } from 'react'

const APP_NAME = 'VCMS'

export function usePageTitle(title: string) {
  useEffect(() => {
    const prev = document.title
    document.title = title ? `${title} | ${APP_NAME}` : APP_NAME
    return () => {
      document.title = prev
    }
  }, [title])
}
