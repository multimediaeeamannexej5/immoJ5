'use client'

import { useState } from 'react'
import { Building2, Phone, MapPin, User, Copy, Check } from 'lucide-react'
import { useTranslation } from '@/components/I18nProvider'

/* ── Coordonnées bancaires (virement) ──────────────────────────────── */
const BANK = {
  accountName: 'Église évangélique au Maroc',
  rib:         '022 810 000 016 00 135668 97 23',
} as const

/* ── Contact unique (Western Union, Cash Plus, espèces, etc.) ──────── */
const CASH_CONTACT = {
  fullName: 'Lakpa Michelle Christèle Gabrielle',
  phone:    '+212 634-904551',
  address:  'Rabat, Maroc',
} as const

/**
 * method (optionnel) : le mode choisi par le donateur. Une fois choisi, on
 * n'affiche que les coordonnées utiles, mises en avant, pour qu'il ne les
 * cherche pas : RIB pour un virement, bénéficiaire pour Cash Plus, Wafacash,
 * Western Union, MoneyGram ou paiement direct.
 */
export default function PaymentContacts({ method }: { method?: string } = {}) {
  const { t } = useTranslation()
  const p = t.donate.payment
  const [copied, setCopied] = useState(false)
  const showBank = !method || method === 'bank_transfer'
  const showCash = !method || method !== 'bank_transfer'
  const methodLabel = method ? ((t.donate.methods as Record<string, string>)[method] ?? method) : ''

  async function copyRib() {
    try {
      await navigator.clipboard.writeText(BANK.rib.replace(/\s/g, ''))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* presse-papier indisponible — on ignore silencieusement */
    }
  }

  return (
    <div className="mb-5">
      <label className="block text-sm font-medium text-[var(--tx-2)] mb-3">
        {method ? `${p.title} — ${methodLabel}` : p.title}
      </label>

      <div className={`grid grid-cols-1 gap-3 ${method ? '' : 'sm:grid-cols-2'}`}>

        {/* ── Virement bancaire ──────────────────────────────────────── */}
        {showBank && (
        <div className={`bg-[var(--bg-base)] border rounded-xl p-4 ${method ? 'border-accent ring-1 ring-accent/30' : 'border-[var(--bd)]'}`}>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center flex-shrink-0">
              <Building2 className="w-4 h-4 text-accent" />
            </div>
            <p className="text-[var(--tx-1)] text-sm font-semibold leading-tight">
              {p.bankTransfer}
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <div>
              <p className="text-[var(--tx-4)] text-xs">{p.accountName}</p>
              <p className="text-[var(--tx-1)] font-medium">{BANK.accountName}</p>
            </div>
            <div>
              <p className="text-[var(--tx-4)] text-xs mb-1">{p.rib}</p>
              <div className="flex items-center gap-2">
                <span className="text-[var(--tx-1)] font-mono font-semibold tracking-wide break-all">
                  {BANK.rib}
                </span>
                <button
                  type="button"
                  onClick={copyRib}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-accent/10 border border-accent/20 text-accent text-xs font-medium hover:bg-accent/20 transition-colors flex-shrink-0"
                >
                  {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copied ? p.copied : p.copy}
                </button>
              </div>
            </div>
          </div>
        </div>
        )}

        {/* ── Western Union / Cash Plus / espèces ────────────────────── */}
        {showCash && (
        <div className={`bg-[var(--bg-base)] border rounded-xl p-4 ${method ? 'border-accent ring-1 ring-accent/30' : 'border-[var(--bd)]'}`}>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center flex-shrink-0">
              <User className="w-4 h-4 text-accent" />
            </div>
            <div className="leading-tight">
              <p className="text-[var(--tx-1)] text-sm font-semibold">
                {p.cashTitle}
              </p>
              <p className="text-[var(--tx-4)] text-xs mt-0.5">
                {p.cashSubtitle}
              </p>
            </div>
          </div>

          <div className="space-y-2.5 text-sm">
            <div>
              <p className="text-[var(--tx-4)] text-xs">{p.fullName}</p>
              <p className="text-[var(--tx-1)] font-medium">{CASH_CONTACT.fullName}</p>
            </div>
            <a
              href={`tel:${CASH_CONTACT.phone.replace(/[\s-]/g, '')}`}
              className="flex items-center gap-2 text-[var(--tx-1)] font-medium hover:text-accent transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-accent flex-shrink-0" />
              {CASH_CONTACT.phone}
            </a>
            <div className="flex items-center gap-2 text-[var(--tx-1)]">
              <MapPin className="w-3.5 h-3.5 text-accent flex-shrink-0" />
              {CASH_CONTACT.address}
            </div>
          </div>
        </div>
        )}

      </div>
    </div>
  )
}
