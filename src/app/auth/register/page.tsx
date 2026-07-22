'use client'

import { useState, useRef } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Eye, EyeOff, Loader2, Heart, CheckCircle2, ArrowRight } from 'lucide-react'
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile'
import { registerMember } from './actions'
import { useTranslation } from '@/components/I18nProvider'

// Clé publique Turnstile — si absente, le widget n'est pas affiché
// (le honeypot protège quand même le formulaire).
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

const inputCls =
  'w-full px-4 py-3 bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl text-[var(--tx-1)] placeholder-[var(--tx-5)] focus:outline-none focus:border-accent transition-all text-sm'

export default function RegisterPage() {
  const { t } = useTranslation()
  const r = t.auth.register
  const searchParams = useSearchParams()
  const redirectTo   = searchParams.get('redirectTo') ?? '/dashboard'

  const [form,    setForm]    = useState({
    firstName: '', lastName: '', email: '', phone: '', password: '', affiliation: '',
  })
  const [honeypot,       setHoneypot]       = useState('')
  const [turnstileToken, setTurnstileToken] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')
  const [success, setSuccess] = useState(false)
  const turnstileRef = useRef<TurnstileInstance>(null)

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const result = await registerMember({
      email:          form.email,
      password:       form.password,
      firstName:      form.firstName,
      lastName:       form.lastName,
      phone:          form.phone,
      affiliation:    form.affiliation,
      turnstileToken,
      honeypot,
    })

    if (result.error) {
      // « BOT » = sentinel renvoyé par l'action → message traduit
      setError(result.error === 'BOT' ? r.errBot : result.error)
      turnstileRef.current?.reset()
      setTurnstileToken('')
      setLoading(false)
      return
    }

    setSuccess(true)
    setLoading(false)
  }

  /* ── Écran de succès ── */
  if (success) {
    return (
      <div className="text-center">
        <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="w-8 h-8 text-emerald-400" />
        </div>
        <h2 className="text-xl font-bold text-[var(--tx-1)] mb-2">{r.successTitle}</h2>
        <p className="text-[var(--tx-3)] text-sm mb-1">
          {r.successWelcome} <span className="text-[var(--tx-1)] font-medium">{form.firstName}</span> !
        </p>
        <p className="text-[var(--tx-4)] text-xs mb-2">
          {r.successEmailBefore}{' '}
          <span className="text-[var(--tx-2)]">{form.email}</span>.
        </p>
        <p className="text-[var(--tx-4)] text-xs mb-8">
          {r.successReady}
        </p>

        {redirectTo.includes('/donate') && (
          <div className="mb-6 p-3 rounded-xl bg-accent/10 border border-accent/25 text-accent text-xs">
            {r.successDonate}
          </div>
        )}

        <Link
          href={`/auth/login?redirectTo=${encodeURIComponent(redirectTo)}`}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-accent text-white font-bold text-sm hover:bg-accent-hover transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
          {r.successLogin}
        </Link>
      </div>
    )
  }

  /* ── Formulaire ── */
  return (
    <div>
      {redirectTo.includes('/donate') && (
        <div className="mb-6 p-3 rounded-xl bg-accent/10 border border-accent/25 flex items-center gap-3">
          <Heart className="w-4 h-4 text-accent fill-current flex-shrink-0" />
          <p className="text-accent text-sm">{r.finalizeDonation}</p>
        </div>
      )}

      <h1 className="text-2xl font-bold text-[var(--tx-1)] mb-1">{r.title}</h1>
      <p className="text-[var(--tx-3)] text-sm mb-8">
        {r.haveAccount}{' '}
        <Link
          href={`/auth/login${redirectTo !== '/dashboard' ? `?redirectTo=${encodeURIComponent(redirectTo)}` : ''}`}
          className="text-accent hover:underline font-medium"
        >
          {r.login}
        </Link>
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-sm">{error}</div>
        )}

        {/* Honeypot anti-robot — invisible pour un humain, rempli par les bots */}
        <div aria-hidden="true" className="absolute left-[-9999px] w-px h-px overflow-hidden opacity-0">
          <label htmlFor="website">Ne pas remplir ce champ</label>
          <input
            id="website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={e => setHoneypot(e.target.value)}
          />
        </div>

        {/* Prénom + Nom */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-[var(--tx-2)] mb-2">
              {r.firstName} <span className="text-red-400">*</span>
            </label>
            <input name="firstName" type="text" required autoComplete="given-name"
              value={form.firstName} onChange={handleChange} placeholder="Mohamed"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--tx-2)] mb-2">
              {r.lastName} <span className="text-red-400">*</span>
            </label>
            <input name="lastName" type="text" required autoComplete="family-name"
              value={form.lastName} onChange={handleChange} placeholder="El Fassi"
              className={inputCls}
            />
          </div>
        </div>

        {/* Email */}
        <div>
          <label className="block text-sm font-medium text-[var(--tx-2)] mb-2">
            {r.email} <span className="text-red-400">*</span>
          </label>
          <input name="email" type="email" required autoComplete="email"
            value={form.email} onChange={handleChange} placeholder="votre@email.com"
            className={inputCls}
          />
        </div>

        {/* Téléphone */}
        <div>
          <label className="block text-sm font-medium text-[var(--tx-2)] mb-2">
            {r.phone} <span className="text-red-400">*</span>
          </label>
          <input name="phone" type="tel" required autoComplete="tel"
            value={form.phone} onChange={handleChange} placeholder="+212 6XX XXX XXX"
            className={inputCls}
          />
        </div>

        {/* Affiliation */}
        <div>
          <label className="block text-sm font-medium text-[var(--tx-2)] mb-2">
            {r.affiliation} <span className="text-red-400">*</span>
          </label>
          <select name="affiliation" required
            value={form.affiliation} onChange={handleChange}
            className="w-full px-4 py-3 bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl text-[var(--tx-1)] focus:outline-none focus:border-accent transition-all text-sm">
            <option value="" disabled>{r.chooseAffiliation}</option>
            <option value="centrale">{r.affCentral}</option>
            <option value="j5">{r.affJ5}</option>
            <option value="diaspora">{r.affDiaspora}</option>
          </select>
        </div>

        {/* Mot de passe */}
        <div>
          <label className="block text-sm font-medium text-[var(--tx-2)] mb-2">
            {r.password} <span className="text-red-400">*</span>
          </label>
          <div className="relative">
            <input name="password" type={showPwd ? 'text' : 'password'} required minLength={8}
              autoComplete="new-password" value={form.password} onChange={handleChange}
              placeholder={r.passwordHint}
              className={`${inputCls} pr-12`}
            />
            <button type="button" onClick={() => setShowPwd(!showPwd)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--tx-4)] hover:text-[var(--tx-2)] transition-colors">
              {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {form.password.length > 0 && (
            <div className="mt-2 flex gap-1">
              {[4, 6, 8, 10].map(len => (
                <div key={len} className={`h-1 flex-1 rounded-full transition-colors ${
                  form.password.length >= len
                    ? form.password.length >= 10 ? 'bg-emerald-500'
                      : form.password.length >= 8 ? 'bg-accent'
                      : 'bg-orange-500'
                    : 'bg-[var(--bd)]'
                }`} />
              ))}
            </div>
          )}
        </div>

        {/* Anti-robot Cloudflare Turnstile (affiché si configuré) */}
        {TURNSTILE_SITE_KEY && (
          <div className="pt-1">
            <Turnstile
              ref={turnstileRef}
              siteKey={TURNSTILE_SITE_KEY}
              onSuccess={setTurnstileToken}
              onExpire={() => setTurnstileToken('')}
              onError={() => setTurnstileToken('')}
              options={{ theme: 'auto', size: 'flexible' }}
            />
          </div>
        )}

        <button type="submit" disabled={loading}
          className="w-full py-3.5 rounded-xl bg-accent text-white font-bold text-sm hover:bg-accent-hover disabled:opacity-60 transition-all shadow-lg shadow-accent/15 flex items-center justify-center gap-2 mt-2">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Heart className="w-4 h-4 fill-current" />}
          {loading ? r.submitting : r.submit}
        </button>

        <p className="text-[var(--tx-5)] text-xs text-center pt-1">
          {r.terms}
        </p>
      </form>
    </div>
  )
}
