'use client'

import { useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faPaperPlane, faCheck, faSpinner } from '@fortawesome/free-solid-svg-icons'
import { subscribeNewsletter } from '@/app/actions/forms'
import { useTranslation } from '@/components/I18nProvider'

export default function NewsletterForm() {
  const { t } = useTranslation()
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [msg,   setMsg]   = useState('')

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setState('loading'); setMsg('')
    const fd = new FormData(); fd.append('email', email)
    const res = await subscribeNewsletter(fd)
    if (res.error) { setState('error'); setMsg(res.error); return }
    setState('done'); setEmail('')
  }

  if (state === 'done') {
    return (
      <p className="text-emerald-400 text-sm flex items-center gap-2">
        <FontAwesomeIcon icon={faCheck} />
        {t.footer.newsletterThanks}
      </p>
    )
  }

  return (
    <form onSubmit={onSubmit} className="space-y-2">
      <div className="flex gap-2">
        <input
          type="email"
          required
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder={t.footer.emailPlaceholder}
          className="flex-1 min-w-0 px-3 py-2.5 bg-[var(--bg-card)] border border-[var(--bd)] rounded-xl text-[var(--tx-1)] placeholder-[var(--tx-5)] focus:outline-none focus:border-accent text-sm transition-colors"
        />
        <button
          type="submit"
          disabled={state === 'loading'}
          aria-label="S'inscrire"
          className="px-4 py-2.5 rounded-xl bg-accent text-white text-sm font-bold hover:bg-accent-hover disabled:opacity-60 transition-colors flex items-center justify-center"
        >
          <FontAwesomeIcon
            icon={state === 'loading' ? faSpinner : faPaperPlane}
            className={state === 'loading' ? 'animate-spin' : ''}
          />
        </button>
      </div>
      {state === 'error' && <p className="text-red-400 text-xs">{msg}</p>}
    </form>
  )
}
