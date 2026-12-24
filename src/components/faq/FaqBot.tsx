'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowRight, Bot, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useTranslation } from '@/components/I18nProvider'
import type { FaqItem } from '@/types'

const UI = {
  fr: {
    open: 'Une question ?', close: 'Fermer', title: 'Assistant J5',
    subtitle: 'Réponses aux questions fréquentes', hello: 'Bonjour ! Que souhaitez-vous savoir ?',
    others: 'Autres questions', loading: 'Chargement…',
    empty: 'Les questions ne sont pas disponibles pour le moment.', contact: 'Nous contacter', more: 'En savoir plus',
  },
  en: {
    open: 'Any questions?', close: 'Close', title: 'J5 assistant',
    subtitle: 'Answers to common questions', hello: 'Hello! What would you like to know?',
    others: 'Other questions', loading: 'Loading…',
    empty: 'Questions are not available right now.', contact: 'Contact us', more: 'Learn more',
  },
} as const

/** Petit robot du site public : questions et réponses fixes, gérées dans /admin/faq. */
export default function FaqBot() {
  const { locale } = useTranslation()
  const pathname = usePathname()
  const ui = UI[locale]
  const [open,     setOpen]     = useState(false)
  const [items,    setItems]    = useState<FaqItem[] | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const bodyRef   = useRef<HTMLDivElement>(null)

  // Les questions ne sont chargées qu'à l'ouverture
  useEffect(() => {
    if (!open || items) return
    let cancelled = false
    createClient().from('faq_items').select('*').eq('is_active', true).order('sort_order')
      .then(({ data }) => { if (!cancelled) setItems((data ?? []) as FaqItem[]) })
    return () => { cancelled = true }
  }, [open, items])

  useEffect(() => { bodyRef.current?.scrollTo({ top: 0 }) }, [selected])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  function close() {
    setOpen(false)
    // Rouvrir retentera le chargement s'il avait échoué
    setItems(prev => (prev?.length ? prev : null))
    buttonRef.current?.focus()
  }

  // Site public uniquement
  if (['/admin', '/treasurer', '/auth', '/annexeJ5'].some(p => pathname.startsWith(p))) return null

  const tr = (i: FaqItem) => {
    const en = locale === 'en' && !!i.question_en && !!i.answer_en
    return {
      question: en ? i.question_en! : i.question_fr,
      answer:   en ? i.answer_en!   : i.answer_fr,
      link:     (en ? i.link_label_en : i.link_label_fr) || ui.more,
    }
  }
  const current = items?.find(i => i.id === selected) ?? null
  const others  = (items ?? []).filter(i => i.id !== selected)

  return (
    <div className="fixed right-4 bottom-4 z-40 flex flex-col items-end gap-3">
      {open && (
        <div role="dialog" aria-label={ui.title}
          className="w-[calc(100vw-2rem)] max-w-[420px] max-h-[min(640px,calc(100dvh-7rem))] flex flex-col bg-[var(--bg-card)] border border-[var(--bd)] rounded-2xl shadow-2xl overflow-hidden">
          <div className="bg-accent text-white px-4 py-3.5 flex items-center gap-3 flex-shrink-0">
            <Bot className="w-7 h-7 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-base">{ui.title}</p>
              <p className="text-xs">{ui.subtitle}</p>
            </div>
            <button onClick={close} aria-label={ui.close} className="p-1.5 rounded-lg hover:bg-white/15 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div ref={bodyRef} className="p-4 overflow-y-auto">
            <div aria-live="polite">
              {current ? (
                <div className="space-y-2">
                  <p className="ml-auto w-fit max-w-[85%] px-3 py-2 rounded-2xl rounded-br-md bg-accent text-white text-sm">
                    {tr(current).question}
                  </p>
                  <div className="w-fit max-w-[90%] px-3 py-2 rounded-2xl rounded-bl-md bg-[var(--bg-base)] border border-[var(--bd)] text-[var(--tx-1)] text-sm leading-relaxed">
                    <p className="whitespace-pre-line">{tr(current).answer}</p>
                    {current.link_url && (
                      <Link href={current.link_url}
                        {...(current.link_url.startsWith('https://') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                        onClick={() => setOpen(false)}
                        className="mt-2 inline-flex items-center gap-1 font-semibold underline underline-offset-2">
                        {tr(current).link} <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              ) : (
                <p className="w-fit max-w-[90%] px-3 py-2 rounded-2xl rounded-bl-md bg-[var(--bg-base)] border border-[var(--bd)] text-[var(--tx-1)] text-sm">
                  {items === null ? ui.loading : items.length ? ui.hello : ui.empty}
                </p>
              )}
            </div>

            {current && others.length > 0 && (
              <p className="text-[var(--tx-4)] text-xs mt-4">{ui.others}</p>
            )}
            <div className="mt-2 flex flex-col gap-2">
              {others.map(i => (
                <button key={i.id} onClick={() => setSelected(i.id)}
                  className="text-left px-3.5 py-3 rounded-xl border border-[var(--bd)] text-[var(--tx-1)] text-sm hover:border-accent hover:bg-accent/5 transition-colors">
                  {tr(i).question}
                </button>
              ))}
              {items?.length === 0 && (
                <Link href="/contact" onClick={() => setOpen(false)}
                  className="px-3 py-2.5 rounded-xl border border-[var(--bd)] text-[var(--tx-1)] text-sm hover:border-accent">
                  {ui.contact}
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      <button ref={buttonRef} onClick={() => open ? close() : setOpen(true)}
        aria-label={open ? ui.close : ui.open} aria-expanded={open}
        className="h-14 min-w-14 sm:px-5 rounded-full text-sm font-semibold gap-2 bg-accent text-white shadow-lg flex items-center justify-center hover:bg-accent-hover transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
        {open ? <X className="w-6 h-6" /> : <><Bot className="w-7 h-7" /><span className="hidden sm:inline">{ui.open}</span></>}
      </button>
    </div>
  )
}
