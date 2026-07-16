'use client'

import { createContext, useContext } from 'react'
import type { Dictionary } from '@/i18n/dictionaries'
import type { Locale } from '@/i18n/config'

type I18nContextValue = { locale: Locale; t: Dictionary }

const I18nContext = createContext<I18nContextValue | null>(null)

export function I18nProvider({
  locale,
  dict,
  children,
}: {
  locale:   Locale
  dict:     Dictionary
  children: React.ReactNode
}) {
  return (
    <I18nContext.Provider value={{ locale, t: dict }}>
      {children}
    </I18nContext.Provider>
  )
}

// Hook pour les composants client : renvoie { locale, t }.
export function useTranslation(): I18nContextValue {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useTranslation doit être utilisé dans un <I18nProvider>')
  return ctx
}
