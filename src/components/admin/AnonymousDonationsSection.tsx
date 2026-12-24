'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  UserX, X, ExternalLink, FileText, ImageOff, Phone, Mail, Info,
  CheckCircle2, XCircle, Loader2, Plus,
} from 'lucide-react'
import { formatMAD, PAYMENT_METHOD_LABELS, STATUS_LABELS, STATUS_COLORS } from '@/lib/utils'
import { validateAnonymousDonation, rejectAnonymousDonation, recordPayment } from '@/app/admin/anonymousActions'

export type AnonymousDonationRow = {
  id:              string
  amount:          number
  payment_method:  string
  status:          string
  proof_url:       string | null
  donor_firstname: string | null
  donor_name:      string | null
  donor_contact:   string | null
  notes:           string | null
  admin_notes?:    string | null
  recorded_by?:    string | null
  created_at:      string
}

function isRenderableImage(url: string) {
  const lower = url.toLowerCase().split('?')[0]
  return /\.(jpe?g|png|webp|gif|svg)$/.test(lower)
}

function displayName(d: AnonymousDonationRow) {
  const n = [d.donor_firstname, d.donor_name].filter(Boolean).join(' ').trim()
  return n || 'Donateur anonyme'
}

/* ═══════════════════════════════════════════════════════════════════ */
export default function AnonymousDonationsSection({
  donations,
  canValidate = false,
  canRecord   = false,
}: {
  donations:    AnonymousDonationRow[]
  canValidate?: boolean
  canRecord?:   boolean
}) {
  const [selected,   setSelected]   = useState<AnonymousDonationRow | null>(null)
  const [recordOpen, setRecordOpen] = useState(false)

  return (
    <div className="max-w-4xl mx-auto mt-10">

      {/* En-tête */}
      <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-3">
        <UserX className="w-5 h-5 text-accent flex-shrink-0" />
        <h2 className="min-w-0 max-w-[80%] text-lg font-bold text-[var(--tx-1)]">Dons sans compte et paiements enregistrés</h2>
        <span className="text-[var(--tx-4)] text-sm">
          ({donations.length})
        </span>
        {canRecord && (
          <button onClick={() => setRecordOpen(true)}
            className="sm:ml-auto flex items-center gap-1.5 px-3 py-2 rounded-lg bg-accent/10 border border-accent/30 text-accent text-xs font-medium hover:bg-accent/20 transition-colors">
            <Plus className="w-3.5 h-3.5" /> Enregistrer un paiement
          </button>
        )}
      </div>
      <p className="text-[var(--tx-4)] text-xs mb-4">
        {canValidate
          ? 'Dons sans compte et paiements saisis par l\'équipe — vérifiez le reçu puis validez ou rejetez.'
          : canRecord
            ? 'Vous pouvez enregistrer un paiement reçu avec son reçu. Il sera validé par le Trésorier.'
            : 'Dons effectués sans création de compte — affichés pour information (lecture seule).'}
      </p>

      <div className="bg-[var(--bg-card)] border border-[var(--bd)] rounded-2xl overflow-hidden">
        {!donations.length ? (
          <div className="py-12 text-center">
            <UserX className="w-9 h-9 text-[var(--tx-5)] mx-auto mb-2" />
            <p className="text-[var(--tx-4)] text-sm">Aucun don sans compte pour le moment.</p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--bd)]">
            {donations.map(d => (
              <button
                key={d.id}
                onClick={() => setSelected(d)}
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-[var(--bg-hover)] transition-colors text-left group"
              >
                {/* Gauche */}
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-accent/15 border border-accent/25 flex items-center justify-center flex-shrink-0">
                    <UserX className="w-4 h-4 text-accent" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[var(--tx-1)] text-sm font-medium truncate">{displayName(d)}</div>
                    <div className="text-[var(--tx-4)] text-xs mt-0.5">
                      {PAYMENT_METHOD_LABELS[d.payment_method] ?? d.payment_method}
                      {d.recorded_by && <span className="ml-1.5 text-accent">· Saisi par l&apos;équipe</span>}
                    </div>
                  </div>
                </div>

                {/* Droite */}
                <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                  <span className={`hidden sm:inline-flex px-2.5 py-1 rounded-full text-xs font-medium border ${STATUS_COLORS[d.status] ?? ''}`}>
                    {STATUS_LABELS[d.status] ?? d.status}
                  </span>
                  <div className="text-right">
                    <div className="text-accent font-bold text-sm">{formatMAD(d.amount)}</div>
                    <div className="text-[var(--tx-5)] text-xs">
                      {new Date(d.created_at).toLocaleDateString('fr-FR')}
                    </div>
                  </div>
                  <span className="text-[var(--tx-5)] group-hover:text-accent transition-colors">›</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {recordOpen && <RecordPaymentModal onClose={() => setRecordOpen(false)} />}

      {selected && (
        <AnonymousDonationModal
          donation={selected}
          canValidate={canValidate}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════════ */
/* Modal — infos optionnelles + reçu joint + validation (si autorisé)   */
/* ═══════════════════════════════════════════════════════════════════ */
function AnonymousDonationModal({
  donation,
  canValidate,
  onClose,
}: {
  donation:    AnonymousDonationRow
  canValidate: boolean
  onClose:     () => void
}) {
  const router = useRouter()
  const [imgFailed, setImgFailed] = useState(false)
  const [note,      setNote]      = useState(donation.admin_notes ?? '')
  const [loading,   setLoading]   = useState<'validate' | 'reject' | null>(null)
  const [done,      setDone]      = useState<'validated' | 'rejected' | null>(null)
  const [error,     setError]     = useState<string | null>(null)

  function handleClose() {
    if (done) router.refresh()
    onClose()
  }

  async function act(action: 'validate' | 'reject') {
    setLoading(action)
    setError(null)
    try {
      if (action === 'validate') await validateAnonymousDonation(donation.id, note)
      else                       await rejectAnonymousDonation(donation.id, note)
      setDone(action === 'validate' ? 'validated' : 'rejected')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Une erreur est survenue.')
    } finally {
      setLoading(null)
    }
  }

  const status = done ?? donation.status

  // Proxy : masque l'URL Supabase, réservé aux admins authentifiés
  const proxyUrl   = `/api/proof?id=${donation.id}`
  const showInline = !!donation.proof_url && !imgFailed && isRenderableImage(donation.proof_url)
  const hasInfo    = donation.donor_firstname || donation.donor_name || donation.donor_contact
  const fullName   = [donation.donor_firstname, donation.donor_name].filter(Boolean).join(' ').trim()

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={handleClose} />

      <div className="relative bg-[var(--bg-card)] border border-[var(--bd)] rounded-2xl w-full max-w-md shadow-2xl max-h-[90dvh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--bd)]">
          <div>
            <h2 className="text-[var(--tx-1)] font-bold">Don sans compte</h2>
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

          {/* Statut */}
          <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium border ${STATUS_COLORS[status] ?? ''}`}>
            {STATUS_LABELS[status] ?? status}
          </span>

          {/* Montant + méthode */}
          <div className="grid grid-cols-2 gap-2">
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
          </div>

          {/* Informations optionnelles du donateur */}
          <div className="bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl p-3">
            <div className="text-[var(--tx-4)] text-xs font-semibold uppercase tracking-wider mb-2">
              Informations du donateur (optionnelles)
            </div>
            {hasInfo ? (
              <div className="space-y-2 text-sm">
                {fullName && <div className="text-[var(--tx-1)] font-medium">{fullName}</div>}
                {donation.donor_contact && (
                  <div className="flex items-center gap-2 text-[var(--tx-2)]">
                    {donation.donor_contact.includes('@')
                      ? <Mail className="w-3.5 h-3.5 text-accent flex-shrink-0" />
                      : <Phone className="w-3.5 h-3.5 text-accent flex-shrink-0" />}
                    <span className="break-all">{donation.donor_contact}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-[var(--tx-5)] text-sm italic">
                <Info className="w-3.5 h-3.5 flex-shrink-0" />
                Le donateur n&apos;a pas renseigné ses informations.
              </div>
            )}
          </div>

          {/* Reçu de paiement (image jointe) */}
          {donation.proof_url && (
            <div>
              <p className="text-[var(--tx-4)] text-xs font-semibold uppercase tracking-wider mb-1.5">
                Reçu de paiement
              </p>

              {showInline ? (
                <div className="rounded-xl overflow-hidden border border-[var(--bd)] bg-[var(--bg-base)] mb-2">
                  <img
                    src={proxyUrl}
                    alt="Reçu de paiement"
                    className="w-full max-h-56 object-contain"
                    onError={() => setImgFailed(true)}
                  />
                </div>
              ) : (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-[var(--bg-base)] border border-[var(--bd)] mb-2">
                  <ImageOff className="w-4 h-4 text-[var(--tx-4)] flex-shrink-0" />
                  <span className="text-[var(--tx-3)] text-sm">
                    {imgFailed ? 'Format non prévisualisable (PDF)' : 'Fichier non prévisualisable'}
                  </span>
                </div>
              )}

              <a href={proxyUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-2 p-2.5 rounded-xl bg-accent/10 border border-accent/25 text-accent text-sm hover:bg-accent/15 transition-colors">
                <ExternalLink className="w-4 h-4 flex-shrink-0" />
                Ouvrir dans un nouvel onglet
              </a>
            </div>
          )}

          {/* Note éventuelle */}
          {donation.notes && (
            <div className="flex items-start gap-2 p-3 bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl">
              <FileText className="w-4 h-4 text-[var(--tx-4)] flex-shrink-0 mt-0.5" />
              <span className="text-[var(--tx-3)] text-sm">{donation.notes}</span>
            </div>
          )}

          {/* Actions admin (Super Admin / Responsable financier) */}
          {canValidate && status !== 'validated' && (
            <>
              <textarea
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="Note interne (optionnel)..."
                rows={2}
                className="w-full text-sm px-3 py-2 bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl text-[var(--tx-2)] placeholder-[var(--tx-5)] focus:outline-none focus:border-accent resize-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => act('validate')} disabled={!!loading}
                  className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm font-medium hover:bg-emerald-500/20 disabled:opacity-50 transition-colors">
                  {loading === 'validate'
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : <CheckCircle2 className="w-4 h-4" />}
                  Valider
                </button>
                {status !== 'rejected' && (
                  <button onClick={() => act('reject')} disabled={!!loading}
                    className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-medium hover:bg-red-500/20 disabled:opacity-50 transition-colors">
                    {loading === 'reject'
                      ? <Loader2 className="w-4 h-4 animate-spin" />
                      : <XCircle className="w-4 h-4" />}
                    Rejeter
                  </button>
                )}
              </div>
            </>
          )}

          {error && (
            <p className="text-red-400 text-sm">{error}</p>
          )}
          {done && (
            <p className="text-emerald-400 text-sm">
              {done === 'validated' ? 'Don validé.' : 'Don rejeté.'}
            </p>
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

/* ═══════════════════════════════════════════════════════════════════ */
/* Modal — enregistrer un paiement reçu (Responsable financier)          */
/* Le paiement est créé « en attente » et validé ensuite par le Trésorier */
/* ═══════════════════════════════════════════════════════════════════ */
function RecordPaymentModal({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState<string | null>(null)
  const [done,    setDone]    = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const res = await recordPayment(new FormData(e.currentTarget))
    setLoading(false)
    if (res.error) { setError(res.error); return }
    setDone(true)
    router.refresh()
  }

  const field = 'w-full text-sm px-3 py-2 bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl text-[var(--tx-2)] placeholder-[var(--tx-5)] focus:outline-none focus:border-accent'
  const label = 'block text-[var(--tx-4)] text-xs mb-1'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[var(--bg-card)] border border-[var(--bd)] rounded-2xl w-full max-w-md shadow-2xl max-h-[90dvh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--bd)]">
          <div>
            <h2 className="text-[var(--tx-1)] font-bold">Enregistrer un paiement</h2>
            <p className="text-[var(--tx-4)] text-xs mt-0.5">Il restera en attente jusqu&apos;à validation par le Trésorier.</p>
          </div>
          <button onClick={onClose} className="text-[var(--tx-3)] hover:text-[var(--tx-1)] p-1 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {done ? (
          <div className="p-5 space-y-4">
            <p className="text-emerald-400 text-sm">Paiement enregistré. Il apparaît « En attente » dans la liste.</p>
            <button onClick={onClose}
              className="w-full py-2 text-[var(--tx-4)] hover:text-[var(--tx-2)] text-sm transition-colors">Fermer</button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="p-5 space-y-3 overflow-y-auto flex-1">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={label}>Montant (MAD) *</label>
                <input name="amount" type="number" min="1" step="0.01" required className={field} />
              </div>
              <div>
                <label className={label}>Mode de paiement *</label>
                <select name="method" required defaultValue="" className={field}>
                  <option value="" disabled>Choisir…</option>
                  {Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={label}>Prénom du donateur</label>
                <input name="firstName" className={field} />
              </div>
              <div>
                <label className={label}>Nom du donateur</label>
                <input name="lastName" className={field} />
              </div>
            </div>
            <div>
              <label className={label}>Téléphone ou email</label>
              <input name="contact" className={field} />
            </div>
            <div>
              <label className={label}>Reçu de paiement * (image ou PDF, 5 Mo max)</label>
              <input name="proof" type="file" required accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
                className="w-full text-xs text-[var(--tx-3)] file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-accent/15 file:text-accent" />
            </div>
            <div>
              <label className={label}>Note</label>
              <textarea name="notes" rows={2} className={`${field} resize-none`} />
            </div>

            {error && <p className="text-red-400 text-sm">{error}</p>}

            <button type="submit" disabled={loading}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-accent/15 border border-accent/30 text-accent text-sm font-medium hover:bg-accent/25 disabled:opacity-50 transition-colors">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Enregistrer
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
