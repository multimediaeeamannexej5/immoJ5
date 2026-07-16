'use client'

import { useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faPaperPlane, faSpinner, faCircleCheck } from '@fortawesome/free-solid-svg-icons'
import { sendContactMessage } from '@/app/actions/forms'
import { useTranslation } from '@/components/I18nProvider'

const inputCls =
  'w-full px-4 py-3 bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl text-[var(--tx-1)] placeholder-[var(--tx-5)] focus:outline-none focus:border-accent text-sm transition-colors'

export default function ContactForm() {
  const { t } = useTranslation()
  const f = t.contact.form
  const [state, setState] = useState<'idle' | 'loading' | 'done'>('idle')
  const [error, setError] = useState('')

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setState('loading'); setError('')
    const fd = new FormData(e.currentTarget)
    const res = await sendContactMessage(fd)
    if (res.error) { setError(res.error); setState('idle'); return }
    setState('done')
  }

  if (state === 'done') {
    return (
      <div className="text-center py-10">
        <FontAwesomeIcon icon={faCircleCheck} className="text-emerald-400 text-5xl mb-4" />
        <h3 className="text-xl font-bold text-[var(--tx-1)] mb-2">{f.successTitle}</h3>
        <p className="text-[var(--tx-3)] text-sm">{f.successDesc}</p>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
          {error}
        </div>
      )}
      <div className="grid sm:grid-cols-2 gap-4">
        <input name="name"  placeholder={f.name}   className={inputCls} />
        <input name="email" type="email" placeholder={f.email} className={inputCls} />
      </div>
      <input name="subject" placeholder={f.subject} className={inputCls} />
      <textarea
        name="message"
        required
        rows={5}
        placeholder={f.message}
        className={`${inputCls} resize-none`}
      />
      <button
        type="submit"
        disabled={state === 'loading'}
        className="w-full py-3 rounded-xl bg-accent text-white font-bold text-sm hover:bg-accent-hover disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
      >
        <FontAwesomeIcon
          icon={state === 'loading' ? faSpinner : faPaperPlane}
          className={state === 'loading' ? 'animate-spin' : ''}
        />
        {state === 'loading' ? f.sending : f.send}
      </button>
    </form>
  )
}
