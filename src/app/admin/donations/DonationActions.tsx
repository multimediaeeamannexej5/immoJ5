'use client'

import { useState } from 'react'
import {
  CheckCircle2, XCircle, AlertTriangle, ChevronDown,
  Loader2, FileText, ExternalLink, ImageOff,
} from 'lucide-react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCheck } from '@fortawesome/free-solid-svg-icons'
import { validateDonation, rejectDonation, markDonationOverdue } from '../actions'

type Props = {
  donationId:    string
  currentStatus: string
  adminNotes:    string
  notes:         string
  proofUrl:      string
  readOnly?:     boolean
}

/* Vérifie si l'URL pointe vers un fichier affichable dans le navigateur */
function isRenderableImage(url: string) {
  const lower = url.toLowerCase().split('?')[0]
  return /\.(jpe?g|png|webp|gif|svg)$/.test(lower)
}

export default function DonationActions({
  donationId, currentStatus, adminNotes, notes, proofUrl, readOnly,
}: Props) {
  const [open,      setOpen]      = useState(false)
  const [note,      setNote]      = useState(adminNotes)
  const [loading,   setLoading]   = useState<string | null>(null)
  const [done,      setDone]      = useState(false)
  const [imgFailed, setImgFailed] = useState(false)

  async function act(action: 'validate' | 'reject' | 'overdue') {
    setLoading(action)
    try {
      if (action === 'validate') await validateDonation(donationId, note)
      if (action === 'reject')   await rejectDonation(donationId, note)
      if (action === 'overdue')  await markDonationOverdue(donationId)
      setDone(true)
      setOpen(false)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(null)
    }
  }

  if (done) return <span className="text-[var(--tx-4)] text-xs italic">Mis à jour</span>
  if (currentStatus === 'validated') return <span className="text-emerald-400 text-xs"><FontAwesomeIcon icon={faCheck} className="mr-1" />Validé</span>

  /* ── Finance Manager : lecture seule ─────────────────────────── */
  if (readOnly) {
    return (
      <div className="flex items-center gap-2">
        {(notes || proofUrl) ? (
          <div className="flex items-center gap-1.5">
            {notes && (
              <span title={notes} className="text-[var(--tx-4)] text-xs truncate max-w-[80px]">{notes}</span>
            )}
            {proofUrl && (
              <a href={`/api/proof?id=${donationId}`} target="_blank" rel="noopener noreferrer"
                className="text-accent text-xs hover:underline flex items-center gap-0.5">
                <ExternalLink className="w-3 h-3" /> Preuve
              </a>
            )}
          </div>
        ) : (
          <span className="text-[var(--tx-5)] text-xs">—</span>
        )}
      </div>
    )
  }

  /* ── Admin : panneau complet ──────────────────────────────────── */
  /* proxyUrl masque l'URL Supabase — seul /api/proof?id=... est visible */
  const proxyUrl  = `/api/proof?id=${donationId}`
  const showInline = proofUrl && !imgFailed && isRenderableImage(proofUrl)

  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)}
        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--bg-base)] border border-[var(--bd)] text-[var(--tx-2)] text-xs hover:border-accent/40 transition-colors">
        Actions <ChevronDown className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-8 z-50 w-72 bg-[var(--bg-card)] border border-[var(--bd)] rounded-xl shadow-xl p-3">

          {/* ── Reçu de paiement ────────────────────────────────── */}
          {proofUrl && (
            <div className="mb-3">
              <p className="text-[var(--tx-4)] text-xs font-semibold uppercase tracking-wider mb-1.5">
                Reçu de paiement
              </p>

              {showInline ? (
                /* Aperçu inline via proxy — URL Supabase masquée */
                <div className="rounded-lg overflow-hidden border border-[var(--bd)] bg-[var(--bg-base)] mb-1.5">
                  <img
                    src={proxyUrl}
                    alt="Reçu de paiement"
                    className="w-full max-h-48 object-contain"
                    onError={() => setImgFailed(true)}
                  />
                </div>
              ) : proofUrl && (
                /* Fallback : PDF, HEIC sur Chrome, ou image échouée */
                <div className="flex items-center gap-2 p-2 rounded-lg bg-[var(--bg-base)] border border-[var(--bd)] mb-1.5">
                  <ImageOff className="w-4 h-4 text-[var(--tx-4)] flex-shrink-0" />
                  <span className="text-[var(--tx-3)] text-xs">
                    {imgFailed
                      ? 'Format non prévisualisable (PDF)'
                      : 'Fichier non prévisualisable'}
                  </span>
                </div>
              )}

              {/* Lien ouvrir dans un onglet — via proxy */}
              <a href={proxyUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-xs text-accent hover:underline">
                <ExternalLink className="w-3 h-3" />
                Ouvrir dans un nouvel onglet
              </a>
            </div>
          )}

          {/* ── Note donateur ────────────────────────────────────── */}
          {notes && (
            <div className="mb-3 p-2 bg-[var(--bg-base)] rounded-lg border border-[var(--bd)]">
              <div className="flex items-start gap-1.5 text-xs text-[var(--tx-3)]">
                <FileText className="w-3 h-3 flex-shrink-0 mt-0.5 text-[var(--tx-4)]" />
                <span className="break-all">{notes}</span>
              </div>
            </div>
          )}

          {/* ── Note admin ───────────────────────────────────────── */}
          <textarea
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder="Note interne (optionnel)..."
            rows={2}
            className="w-full text-xs px-2 py-1.5 bg-[var(--bg-base)] border border-[var(--bd)] rounded-lg text-[var(--tx-2)] placeholder-[var(--tx-5)] focus:outline-none focus:border-accent resize-none mb-3"
          />

          {/* ── Boutons d'action ─────────────────────────────────── */}
          <div className="grid grid-cols-3 gap-1.5">
            <button onClick={() => act('validate')} disabled={!!loading}
              className="flex flex-col items-center gap-1 p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 text-xs transition-colors disabled:opacity-50">
              {loading === 'validate'
                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                : <CheckCircle2 className="w-3.5 h-3.5" />}
              Valider
            </button>
            <button onClick={() => act('overdue')} disabled={!!loading}
              className="flex flex-col items-center gap-1 p-2 rounded-lg bg-orange-500/10 border border-orange-500/30 text-orange-400 hover:bg-orange-500/20 text-xs transition-colors disabled:opacity-50">
              {loading === 'overdue'
                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                : <AlertTriangle className="w-3.5 h-3.5" />}
              Retard
            </button>
            <button onClick={() => act('reject')} disabled={!!loading}
              className="flex flex-col items-center gap-1 p-2 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 text-xs transition-colors disabled:opacity-50">
              {loading === 'reject'
                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                : <XCircle className="w-3.5 h-3.5" />}
              Rejeter
            </button>
          </div>

          <button onClick={() => setOpen(false)}
            className="w-full mt-2 text-xs text-[var(--tx-5)] hover:text-[var(--tx-3)] transition-colors">
            Fermer
          </button>
        </div>
      )}
    </div>
  )
}
