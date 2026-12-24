'use client'

import { Sun, Moon } from 'lucide-react'
import { useTheme } from './ThemeProvider'
import { useTranslation } from './I18nProvider'

const UI = {
  fr: { light: 'Clair', dark: 'Sombre', switchTo: 'Passer en mode' },
  en: { light: 'Light', dark: 'Dark',   switchTo: 'Switch to'      },
} as const

/** Bouton qui annonce le mode vers lequel on passe : « Clair » ou « Sombre » */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const { toggle } = useTheme()
  const { locale } = useTranslation()
  const ui = UI[locale]

  return (
    <button
      type="button"
      onClick={toggle}
      className={`h-10 px-3 rounded-xl border border-[var(--bd-strong)] bg-[var(--bg-card)] text-[var(--tx-1)] text-sm font-medium hover:border-accent transition-colors inline-flex items-center justify-center flex-shrink-0 ${className}`}
    >
      <span className="sr-only">{ui.switchTo} </span>
      <span className="when-dark inline-flex items-center gap-1.5"><Sun className="w-4 h-4" />{ui.light}</span>
      <span className="when-light items-center gap-1.5"><Moon className="w-4 h-4" />{ui.dark}</span>
    </button>
  )
}
