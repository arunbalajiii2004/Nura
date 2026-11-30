import { useCallback, useState } from 'react'

const KEY = 'nura-theme'

// index.html sets data-theme before first paint; read it back as the starting state.
export function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute('data-theme') || 'light')

  const toggle = useCallback(() => {
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark'
      document.documentElement.setAttribute('data-theme', next)
      try { localStorage.setItem(KEY, next) } catch { /* storage can be unavailable */ }
      return next
    })
  }, [])

  return { theme, toggle }
}
