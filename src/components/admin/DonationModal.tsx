'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { X, CheckCircle2, XCircle, AlertTriangle, Loader2, ExternalLink, FileText, ImageOff } from 'lucide-react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCheck } from '@fortawesome/free-solid-svg-icons'
import { formatMAD, PAYMENT_METHOD_LABELS, STATUS_LABELS, STATUS_COLORS } from '@/lib/utils'
import { validateDonation, rejectDonation, markDonationOverdue } from '@/app/admin/actions'

/** Vérifie si l'URL pointe vers un fichier affichable directement dans le navigateur */
function isRenderableImage(url: string) {
  const lower = url.toLowerCase().split('?')[0]
  return /\.(jpe?g|png|webp|gif|svg)$/.test(lower)
}

export type DonationRow = {
  id:             string
  amount:         number
  type:           string
  payment_method: string
  status:         string
  proof_url:      string | null
  notes:          string | null
  admin_notes:    string | null
  created_at:     string
  profiles:       { full_name: string | null; is_public: boolean; affiliation?: string | null } | null
  donation_packs: { name: string } | null
}

type Props = {
  donation:    DonationRow
  canValidate: boolean
  onClose:     () => void
}

export default function DonationModal({ donation, canValidate, onClose }: Props) {
  const router = useRouter()
  const [note,      setNote]      = useState(donation.admin_notes ?? '')
  const [loading,   setLoading]   = useState<string | null>(null)
  const [done,      setDone]      = useState(false)
  const [imgFailed, setImgFailed] = useState(false)

  /* Proxy URL — masque le lien Supabase, accessible aux admins authentifiés */
  const proxyUrl   = `/api/proof?id=${donation.id}`
  const showInline = !!donation.proof_url && !imgFailed && isRenderableImage(donation.proof_url)

  // Rafraîchit la page si une action a été effectuée avant de fermer
  function handleClose() {
    if (done) router.refresh()
    onClose()
  }

  async function act(action: 'validate' | 'reject' | 'overdue') {
    setLoading(action)
    try {
      if (action === 'validate') await validateDonation(donation.id, note)
      if (action === 'reject')   await rejectDonation(donation.id, note)
      if (action === 'overdue')  await markDonationOverdue(donation.id)
      setDone(true)
    } catch (e) { console.error(e) }
    finally     { setLoading(null) }
  }

  const donorName = donation.profiles?.is_public
    ? (donation.profiles.full_name ?? 'Anonyme')
    : 'Privé'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={handleClose} />

      <div className="relative bg-[var(--bg-card)] border border-[var(--bd)] rounded-2xl w-full max-w-md shadow-2xl max-h-[90dvh] flex flex-col">

        {/* ── Header ────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--bd)]">
          <div>
            <h2 className="text-[var(--tx-1)] font-bold">Détails du don</h2>
            <p className="text-[var(--tx-4)] text-xs mt-0.5">
              {new Date(donation.created_at).toLocaleDateString('fr-FR', {
                day: 'numeric', month: 'long', year: 'numeric',
              })}
            </p>
          </div>
          <button onClick={handleClose} className="text-[var(--tx-3)] hover:text-[var(--tx-1)] p-1 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">

          {/* ── Status ────────────────────────────────────────── */}
          {done ? (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm text-center font-medium">
              <FontAwesomeIcon icon={faCheck} className="mr-1" />Don mis à jour avec succès
            </div>
          ) : (
            <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium border ${STATUS_COLORS[donation.status] ?? ''}`}>
              {STATUS_LABELS[donation.status] ?? donation.status}
            </span>
          )}

          {/* ── Details grid ──────────────────────────────────── */}
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl p-3">
              <div className="text-[var(--tx-4)] text-xs mb-1">Donateur</div>
              <div className="text-[var(--tx-1)] text-sm font-medium">{donorName}</div>
            </div>
            <div className="bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl p-3">
              <div className="text-[var(--tx-4)] text-xs mb-1">Montant</div>
              <div className="text-accent text-sm font-bold">{formatMAD(donation.amount)}</div>
            </div>
            <div className="bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl p-3">
              <div className="text-[var(--tx-4)] text-xs mb-1">Méthode</div>
              <div className="text-[var(--tx-1)] text-sm">
                {PAYMENT_METHOD_LABELS[donation.payment_method] ?? donation.payment_method}
              </div>
            </div>
            <div className="bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl p-3">
              <div className="text-[var(--tx-4)] text-xs mb-1">Pack</div>
              <div className="text-[var(--tx-1)] text-sm">{donation.donation_packs?.name ?? '—'}</div>
            </div>
          </div>

          {/* ── Reçu de paiement ──────────────────────────────── */}
          {donation.proof_url && (
            <div>
              <p className="text-[var(--tx-4)] text-xs font-semibold uppercase tracking-wider mb-1.5">
                Reçu de paiement
              </p>

              {showInline ? (
                /* Aperçu inline — via proxy, URL Supabase masquée */
                <div className="rounded-xl overflow-hidden border border-[var(--bd)] bg-[var(--bg-base)] mb-2">
                  <img
                    src={proxyUrl}
                    alt="Reçu de paiement"
                    className="w-full max-h-56 object-contain"
                    onError={() => setImgFailed(true)}
                  />
                </div>
              ) : (
                /* Fallback : PDF ou image échouée */
                <div className="flex items-center gap-2 p-3 rounded-xl bg-[var(--bg-base)] border border-[var(--bd)] mb-2">
                  <ImageOff className="w-4 h-4 text-[var(--tx-4)] flex-shrink-0" />
                  <span className="text-[var(--tx-3)] text-sm">
                    {imgFailed ? 'Format non prévisualisable (PDF)' : 'Fichier non prévisualisable'}
                  </span>
                </div>
              )}

              {/* Lien d'ouverture — toujours via proxy, jamais le lien Supabase direct */}
              <a href={proxyUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-2 p-2.5 rounded-xl bg-accent/10 border border-accent/25 text-accent text-sm hover:bg-accent/15 transition-colors">
                <ExternalLink className="w-4 h-4 flex-shrink-0" />
                Ouvrir dans un nouvel onglet
              </a>
            </div>
          )}

          {/* ── Donor note ────────────────────────────────────── */}
          {donation.notes && (
            <div className="flex items-start gap-2 p-3 bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl">
              <FileText className="w-4 h-4 text-[var(--tx-4)] flex-shrink-0 mt-0.5" />
              <span className="text-[var(--tx-3)] text-sm">{donation.notes}</span>
            </div>
          )}

          {/* ── Admin actions ─────────────────────────────────── */}
          {canValidate && !done && donation.status !== 'validated' && (
            <>
              <textarea
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="Note interne (optionnel)..."
                rows={2}
                className="w-full text-sm px-3 py-2 bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl text-[var(--tx-2)] placeholder-[var(--tx-5)] focus:outline-none focus:border-accent resize-none"
              />
              <div className="grid grid-cols-3 gap-2">
                <button onClick={() => act('validate')} disabled={!!loading}
                  className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm font-medium hover:bg-emerald-500/20 disabled:opacity-50 transition-colors">
                  {loading === 'validate'
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : <CheckCircle2 className="w-4 h-4" />}
                  Valider
                </button>
                <button onClick={() => act('overdue')} disabled={!!loading}
                  className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-orange-500/10 border border-orange-500/30 text-orange-400 text-sm font-medium hover:bg-orange-500/20 disabled:opacity-50 transition-colors">
                  {loading === 'overdue'
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : <AlertTriangle className="w-4 h-4" />}
                  Retard
                </button>
                <button onClick={() => act('reject')} disabled={!!loading}
                  className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-medium hover:bg-red-500/20 disabled:opacity-50 transition-colors">
                  {loading === 'reject'
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : <XCircle className="w-4 h-4" />}
                  Rejeter
                </button>
              </div>
            </>
          )}

          <button onClick={handleClose}
            className="w-full py-2 text-[var(--tx-4)] hover:text-[var(--tx-2)] text-sm transition-colors">
            Fermer
          </button>
        </div>
      </div>
    </div>
  )
}
