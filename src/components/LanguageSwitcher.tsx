'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslation } from '@/components/I18nProvider'
import { LOCALES, LOCALE_COOKIE, type Locale } from '@/i18n/config'

export default function LanguageSwitcher() {
  const { locale } = useTranslation()
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function switchTo(l: Locale) {
    if (l === locale) return
    document.cookie = `${LOCALE_COOKIE}=${l};path=/;max-age=31536000;samesite=lax`
    startTransition(() => router.refresh())
  }

  return (
    <div
      role="group"
      aria-label="Langue / Language"
      className="inline-flex items-center rounded-lg border border-[var(--bd)] bg-[var(--bg-card)] p-0.5"
    >
      {LOCALES.map(l => {
        const active = l === locale
        return (
          <button
            key={l}
            onClick={() => switchTo(l)}
            disabled={pending}
            aria-pressed={active}
            aria-current={active ? 'true' : undefined}
            title={l.toUpperCase()}
            className={`px-2.5 py-1 rounded-md text-xs font-bold uppercase transition-colors disabled:opacity-60 ${
              active
                ? 'bg-accent text-white shadow-sm'
                : 'text-[var(--tx-4)] hover:text-[var(--tx-1)]'
            }`}
          >
            {l}
          </button>
        )
      })}
    </div>
  )
}
