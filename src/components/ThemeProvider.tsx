'use client'

import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { THEME_KEY, type Theme } from '@/lib/theme'

interface ThemeCtx {
  theme:  Theme
  toggle: () => void
}

const ThemeContext = createContext<ThemeCtx>({ theme: 'dark', toggle: () => {} })

/** Thème enregistré par le bouton, ou null si le visiteur n'a rien choisi */
function savedTheme(): Theme | null {
  try {
    const v = localStorage.getItem(THEME_KEY)
    return v === 'light' || v === 'dark' ? v : null
  } catch {
    return null
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('dark')

  const apply = useCallback((t: Theme) => {
    setTheme(t)
    document.documentElement.setAttribute('data-theme', t)
  }, [])

  useEffect(() => {
    const device = window.matchMedia('(prefers-color-scheme: light)')
    const sync   = () => apply(savedTheme() ?? (device.matches ? 'light' : 'dark'))
    sync()
    // L'appareil change de réglage (le soir, par exemple) ou un autre onglet change le thème
    device.addEventListener('change', sync)
    window.addEventListener('storage', sync)
    return () => {
      device.removeEventListener('change', sync)
      window.removeEventListener('storage', sync)
    }
  }, [apply])

  function toggle() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    try { localStorage.setItem(THEME_KEY, next) } catch { /* stockage bloqué : valable pour cette page */ }
    apply(next)
  }

  return (
    <ThemeContext.Provider value={{ theme, toggle }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}
