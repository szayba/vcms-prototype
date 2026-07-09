/**
 * useDebounce — delays updating a value until after `delay` ms of inactivity.
 *
 * Usage:
 *   const debouncedSearch = useDebounce(search, 300)
 */
import { useState, useEffect } from 'react'

export function useDebounce<T>(value: T, delay = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(timer)
    }
  }, [value, delay])

  return debouncedValue
}
