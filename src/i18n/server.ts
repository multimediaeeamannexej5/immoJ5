import { cookies } from 'next/headers'
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, type Locale } from './config'
import { getDictionary } from './dictionaries'

// Lit la langue depuis le cookie (côté serveur). Défaut : français.
export async function getLocale(): Promise<Locale> {
  const store = await cookies()
  const value = store.get(LOCALE_COOKIE)?.value
  return isLocale(value) ? value : DEFAULT_LOCALE
}

// Raccourci : renvoie langue + dictionnaire pour un composant serveur.
export async function getI18n() {
  const locale = await getLocale()
  return { locale, t: getDictionary(locale) }
}
