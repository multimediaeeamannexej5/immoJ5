'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { X, Phone, MapPin, Building2, Eye, EyeOff, ExternalLink, Trash2, AlertTriangle, Loader2 } from 'lucide-react'
import { deleteDonor } from '@/app/admin/users/actions'
import { formatMAD, PAYMENT_METHOD_LABELS, STATUS_LABELS, STATUS_COLORS } from '@/lib/utils'
import type { UserRow } from '@/app/admin/users/UsersClient'

const COUNTRY_LABELS: Record<string, string> = {
  MA: 'Maroc', FR: 'France', BE: 'Belgique', NL: 'Pays-Bas',
  DE: 'Allemagne', ES: 'Espagne', IT: 'Italie', GB: 'Royaume-Uni',
  CA: 'Canada', US: 'États-Unis', SA: 'Arabie Saoudite',
  AE: 'Émirats Arabes Unis', QA: 'Qatar', SN: 'Sénégal', CI: "Côte d'Ivoire",
}

const AFFILIATION_LABELS: Record<string, string> = {
  centrale: 'Église Centrale',
  j5:       'Annexe J5',
  diaspora: 'Diaspora',
}

type Props = {
  donor:      UserRow
  canDelete?: boolean
  onClose:    () => void
}

export default function DonorDetailModal({ donor, canDelete = false, onClose }: Props) {
  const country  = donor.country ? (COUNTRY_LABELS[donor.country] ?? donor.country) : null
  const location = [donor.city, country].filter(Boolean).join(', ')

  const sorted = [...donor.donationsList].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-[var(--bg-card)] border border-[var(--bd)] rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl">

        {/* ── Header ──────────────────────────────────────── */}
        <div className="sticky top-0 bg-[var(--bg-card)] border-b border-[var(--bd)] px-5 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-accent/20 border border-accent/30 flex items-center justify-center flex-shrink-0">
              <span className="text-accent font-bold text-sm">
                {(donor.full_name ?? '?')[0].toUpperCase()}
              </span>
            </div>
            <div>
              <h2 className="text-[var(--tx-1)] font-bold">{donor.full_name ?? 'Anonyme'}</h2>
              <p className="text-[var(--tx-4)] text-xs">
                Inscrit le {new Date(donor.created_at).toLocaleDateString('fr-FR', {
                  day: 'numeric', month: 'long', year: 'numeric',
                })}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-[var(--tx-3)] hover:text-[var(--tx-1)] p-1 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">

          {/* ── Info chips ──────────────────────────────────── */}
          <div className="flex flex-wrap gap-2">
            {donor.phone && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[var(--bg-base)] border border-[var(--bd)] rounded-lg text-[var(--tx-2)] text-xs">
                <Phone className="w-3.5 h-3.5 text-[var(--tx-4)]" />
                {donor.phone}
              </div>
            )}
            {location && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[var(--bg-base)] border border-[var(--bd)] rounded-lg text-[var(--tx-2)] text-xs">
                <MapPin className="w-3.5 h-3.5 text-[var(--tx-4)]" />
                {location}
              </div>
            )}
            {donor.affiliation && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[var(--bg-base)] border border-[var(--bd)] rounded-lg text-[var(--tx-2)] text-xs">
                <Building2 className="w-3.5 h-3.5 text-[var(--tx-4)]" />
                {AFFILIATION_LABELS[donor.affiliation] ?? donor.affiliation}
              </div>
            )}
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border ${
              donor.is_public
                ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
                : 'text-[var(--tx-4)] border-gray-600/30 bg-gray-600/10'
            }`}>
              {donor.is_public ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {donor.is_public ? 'Public' : 'Anonyme'}
            </div>
          </div>

          {/* ── Stats ───────────────────────────────────────── */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl p-3 text-center">
              <div className="text-accent font-bold text-sm">{formatMAD(donor.totalValidated)}</div>
              <div className="text-[var(--tx-4)] text-xs mt-0.5">Total validé</div>
            </div>
            <div className="bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl p-3 text-center">
              <div className="text-yellow-400 font-bold">{donor.pendingCount}</div>
              <div className="text-[var(--tx-4)] text-xs mt-0.5">En attente</div>
            </div>
            <div className="bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl p-3 text-center">
              <div className="text-red-400 font-bold">{donor.rejectedCount}</div>
              <div className="text-[var(--tx-4)] text-xs mt-0.5">Rejetés</div>
            </div>
          </div>

          {/* ── Pack progression ─────────────────────────────── */}
          {donor.packName && (
            <div className="bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[var(--tx-1)] text-sm font-medium">{donor.packName}</span>
                <span className="text-accent font-bold text-sm">{donor.progressPct ?? 0}%</span>
              </div>
              {donor.packTotal && (
                <>
                  <div className="h-1.5 bg-[var(--bd)] rounded-full overflow-hidden mb-1.5">
                    <div className="h-full bg-accent rounded-full transition-all"
                      style={{ width: `${donor.progressPct ?? 0}%` }} />
                  </div>
                  <div className="flex justify-between text-xs text-[var(--tx-4)]">
                    <span>{formatMAD(donor.totalValidated)} versés</span>
                    <span>sur {formatMAD(donor.packTotal)}</span>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ── Donation history ─────────────────────────────── */}
          <div>
            <h3 className="text-[var(--tx-1)] font-semibold text-sm mb-3">
              Historique des dons
              <span className="ml-2 text-[var(--tx-5)] font-normal text-xs">({sorted.length})</span>
            </h3>

            {sorted.length === 0 ? (
              <p className="text-[var(--tx-5)] text-sm text-center py-4">Aucun don enregistré.</p>
            ) : (
              <div className="space-y-2">
                {sorted.map(d => (
                  <div key={d.id}
                    className="flex items-center justify-between p-3 bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`px-2 py-0.5 rounded-full text-xs border flex-shrink-0 ${STATUS_COLORS[d.status] ?? ''}`}>
                        {STATUS_LABELS[d.status] ?? d.status}
                      </span>
                      <span className="text-[var(--tx-4)] text-xs truncate">
                        {PAYMENT_METHOD_LABELS[d.payment_method] ?? d.payment_method}
                      </span>
                      {d.proof_url && (
                        <a href={`/api/proof?id=${d.id}`} target="_blank" rel="noopener noreferrer"
                          title="Voir la preuve"
                          className="text-accent hover:text-accent flex-shrink-0">
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <div className="text-right flex-shrink-0 ml-3">
                      <div className="text-accent font-semibold text-sm">{formatMAD(d.amount)}</div>
                      <div className="text-[var(--tx-5)] text-xs">
                        {new Date(d.created_at).toLocaleDateString('fr-FR')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {canDelete && <DeleteDonorSection donor={donor} onDone={onClose} />}

        </div>
      </div>
    </div>
  )
}

/* ── Suppression du donateur (Super Admin) ─────────────────────────── */
function DeleteDonorSection({ donor, onDone }: { donor: UserRow; onDone: () => void }) {
  const router = useRouter()
  const [open,    setOpen]    = useState(false)
  const [name,    setName]    = useState('')
  const [reason,  setReason]  = useState('')
  const [notify,  setNotify]  = useState(true)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState<string | null>(null)

  const expected = (donor.full_name ?? '').trim() || 'SUPPRIMER'
  const field = 'w-full text-sm px-3 py-2 bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl text-[var(--tx-2)] placeholder-[var(--tx-5)] focus:outline-none focus:border-red-500/60'

  async function submit() {
    setLoading(true); setError(null)
    const res = await deleteDonor({ donorId: donor.id, confirmName: name, reason, notify })
    setLoading(false)
    if (res.error) { setError(res.error); return }
    if (notify && !res.emailSent) {
      alert('Donateur supprimé, mais l’email de notification n’a pas pu être envoyé.')
    }
    router.refresh()
    onDone()
  }

  if (!open) {
    return (
      <div className="pt-4 border-t border-[var(--bd)]">
        <button onClick={() => setOpen(true)}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm hover:bg-red-500/20 transition-colors">
          <Trash2 className="w-4 h-4" /> Supprimer ce donateur
        </button>
      </div>
    )
  }

  return (
    <div className="pt-4 border-t border-[var(--bd)] space-y-3">
      <div className="flex items-start gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/30">
        <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-red-200 space-y-1">
          <p className="font-semibold text-red-300">Suppression définitive</p>
          <p>Le compte, le profil et l’engagement de {expected || 'ce donateur'} seront supprimés. Il ne pourra plus se connecter.</p>
          <p>Ses {donor.donationsList.length} paiement(s) restent dans la comptabilité, marqués « Donateur supprimé ».</p>
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-[var(--tx-2)] cursor-pointer">
        <input type="checkbox" checked={notify} onChange={e => setNotify(e.target.checked)} className="w-4 h-4 accent-red-500" />
        Prévenir le donateur par email
      </label>

      <textarea value={reason} onChange={e => setReason(e.target.value)} rows={2}
        placeholder={notify ? 'Motif (facultatif, inclus dans l’email)' : 'Motif (facultatif)'}
        className={`${field} resize-none`} />

      <div>
        <p className="text-[var(--tx-4)] text-xs mb-1">
          Pour confirmer, tapez le nom du donateur : <b className="text-[var(--tx-2)]">{expected}</b>
        </p>
        <input value={name} onChange={e => setName(e.target.value)} className={field} autoComplete="off" />
      </div>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      <div className="flex gap-2">
        <button onClick={() => { setOpen(false); setError(null); setName('') }}
          className="flex-1 py-2 rounded-xl border border-[var(--bd)] text-[var(--tx-3)] text-sm hover:text-[var(--tx-1)]">
          Annuler
        </button>
        <button onClick={submit}
          disabled={loading || name.trim().toLowerCase() !== expected.toLowerCase()}
          className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-500 disabled:opacity-40 transition-colors">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          Supprimer définitivement
        </button>
      </div>
    </div>
  )
}
