'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, Loader2, Pencil, Plus } from 'lucide-react'
import type { DonationPack } from '@/types'
import { formatMAD } from '@/lib/utils'
import { savePack } from './actions'

const field = 'w-full text-sm px-3 py-2 bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl text-[var(--tx-2)] placeholder-[var(--tx-5)] focus:outline-none focus:border-accent'
const label = 'block text-[var(--tx-3)] text-xs mb-1'

export default function PacksManager({ packs, counts }: { packs: DonationPack[]; counts: Record<string, number> }) {
  const [editing, setEditing] = useState<string | null>(null)   // id du pack, ou 'new'
  const nextOrder = Math.max(0, ...packs.map(p => p.sort_order)) + 1

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--tx-1)]">Packs</h1>
          <p className="text-[var(--tx-3)] text-sm mt-1">Les packs proposés aux donateurs. Pour retirer un pack, masquez-le.</p>
        </div>
        <button onClick={() => setEditing('new')}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors flex-shrink-0">
          <Plus className="w-4 h-4" /> Nouveau pack
        </button>
      </div>

      <div className="bg-[var(--bg-card)] border border-[var(--bd)] rounded-2xl overflow-hidden divide-y divide-[var(--bd)]">
        {editing === 'new' && (
          <PackForm key="new" count={0} nextOrder={nextOrder} onClose={() => setEditing(null)} />
        )}
        {packs.map(p => editing === p.id ? (
          <PackForm key={p.id} pack={p} count={counts[p.id] ?? 0} nextOrder={nextOrder} onClose={() => setEditing(null)} />
        ) : (
          <div key={p.id} className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`font-medium text-sm ${p.is_active ? 'text-[var(--tx-1)]' : 'text-[var(--tx-4)]'}`}>{p.name}</span>
                {!p.is_active && (
                  <span className="px-2 py-0.5 rounded-full text-xs border border-[var(--bd)] text-[var(--tx-3)]">Masqué</span>
                )}
              </div>
              <p className="text-[var(--tx-3)] text-xs mt-1">
                {formatMAD(p.monthly_amount)} / mois · {formatMAD(p.total_cost)} au total · {counts[p.id] ?? 0} engagement(s) en cours
              </p>
            </div>
            <button onClick={() => setEditing(p.id)} aria-label={`Modifier ${p.name}`}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--bd)] text-[var(--tx-2)] text-xs hover:border-accent/50 hover:text-[var(--tx-1)] transition-colors flex-shrink-0">
              <Pencil className="w-3.5 h-3.5" /> Modifier
            </button>
          </div>
        ))}
        {!packs.length && editing !== 'new' && (
          <p className="p-10 text-center text-[var(--tx-4)] text-sm">Aucun pack pour le moment.</p>
        )}
      </div>
    </div>
  )
}

function PackForm({ pack, count, nextOrder, onClose }: {
  pack?: DonationPack; count: number; nextOrder: number; onClose: () => void
}) {
  const router = useRouter()
  const [name,     setName]     = useState(pack?.name ?? '')
  const [desc,     setDesc]     = useState(pack?.description ?? '')
  const [total,    setTotal]    = useState(pack ? String(Number(pack.total_cost)) : '')
  const [monthly,  setMonthly]  = useState(pack ? String(Number(pack.monthly_amount)) : '')
  const [expected, setExpected] = useState(pack ? String(pack.expected_donors) : '')
  const [order,    setOrder]    = useState(String(pack?.sort_order ?? nextOrder))
  const [active,   setActive]   = useState(pack?.is_active ?? true)
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState<string | null>(null)

  const objective    = Number(total) * Number(expected)
  const priceChanged = !!pack && (Number(total) !== Number(pack.total_cost) || Number(monthly) !== Number(pack.monthly_amount))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError(null)
    try {
      const res = await savePack({
        id: pack?.id, name, description: desc,
        totalCost: Number(total), monthlyAmount: Number(monthly),
        expectedDonors: Number(expected), sortOrder: Number(order), isActive: active,
      })
      if (res.error) { setError(res.error); return }
      router.refresh()
      onClose()
    } catch {
      setError('Une erreur est survenue. Réessayez.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="p-5 bg-[var(--bg-hover)] space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="pack-name" className={label}>Nom du pack</label>
          <input id="pack-name" value={name} onChange={e => setName(e.target.value)} required maxLength={100} className={field} />
        </div>
        <div>
          <label htmlFor="pack-total" className={label}>Coût total (MAD)</label>
          <input id="pack-total" type="number" min="1" step="0.01" value={total} onChange={e => setTotal(e.target.value)} required className={field} />
        </div>
        <div>
          <label htmlFor="pack-monthly" className={label}>Mensualité (MAD)</label>
          <input id="pack-monthly" type="number" min="1" step="0.01" value={monthly} onChange={e => setMonthly(e.target.value)} required className={field} />
        </div>
        <div>
          <label htmlFor="pack-expected" className={label}>Donateurs attendus</label>
          <input id="pack-expected" type="number" min="1" step="1" value={expected} onChange={e => setExpected(e.target.value)} required className={field} />
        </div>
        <div>
          <label htmlFor="pack-desc" className={label}>Description (facultatif)</label>
          <input id="pack-desc" value={desc} onChange={e => setDesc(e.target.value)} maxLength={1000} className={field} />
        </div>
        <div>
          <label htmlFor="pack-order" className={label}>Ordre d&apos;affichage (1 = en premier)</label>
          <input id="pack-order" type="number" min="0" step="1" value={order} onChange={e => setOrder(e.target.value)} required className={field} />
        </div>
      </div>

      <p className="text-[var(--tx-2)] text-sm">
        Objectif calculé : <b className="text-[var(--tx-1)]">{objective > 0 ? formatMAD(objective) : '—'}</b>
      </p>

      <label className="flex items-center gap-2 text-sm text-[var(--tx-2)] cursor-pointer">
        <input type="checkbox" checked={active} onChange={e => setActive(e.target.checked)} className="w-4 h-4 accent-red-600" />
        Visible sur le site
      </label>

      {count > 0 && (priceChanged || !active) && (
        <p className="flex items-start gap-2 text-yellow-300 text-sm">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>
            {count} donateur(s) ont ce pack.{' '}
            {priceChanged && 'Ils gardent leur montant actuel ; le nouveau prix vaut pour les prochains. '}
            {!active && 'Ils gardent leur pack, mais personne d’autre ne pourra le choisir.'}
          </span>
        </p>
      )}
      {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}

      <div className="flex gap-2">
        <button type="submit" disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-accent text-white text-sm font-semibold hover:bg-accent-hover disabled:opacity-50 transition-colors">
          {loading && <Loader2 className="w-4 h-4 animate-spin" />} Enregistrer
        </button>
        <button type="button" onClick={onClose} disabled={loading}
          className="px-4 py-2 rounded-xl border border-[var(--bd-strong)] text-[var(--tx-2)] text-sm hover:text-[var(--tx-1)] transition-colors">
          Annuler
        </button>
      </div>
    </form>
  )
}
