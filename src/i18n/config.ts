export const LOCALES = ['fr', 'en'] as const
export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'fr'
export const LOCALE_COOKIE = 'locale'

export function isLocale(v: string | undefined | null): v is Locale {
  return v === 'fr' || v === 'en'
}
