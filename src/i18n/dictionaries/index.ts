import type { Locale } from '../config'
import fr, { type Dictionary } from './fr'
import en from './en'

const DICTIONARIES: Record<Locale, Dictionary> = { fr, en }

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale]
}

export type { Dictionary }
