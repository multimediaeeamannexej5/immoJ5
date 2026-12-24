'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react'
import { approvePackChange, rejectPackChange } from './actions'

export default function DecisionButtons({ id }: { id: string }) {
  const router = useRouter()
  const [loading, setLoading] = useState<'yes' | 'no' | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [done,    setDone]    = useState(false)

  async function decide(yes: boolean) {
    setLoading(yes ? 'yes' : 'no'); setMessage(null)
    try {
      const res = await (yes ? approvePackChange(id) : rejectPackChange(id))
      if (res.error) { setMessage(res.error); return }
      // L'email a échoué : on garde la carte affichée pour que l'équipe le voie
      if (!res.emailSent) {
        setDone(true)
        setMessage('Demande traitée, mais l’email au donateur n’est pas parti. Prévenez-le vous-même.')
        return
      }
      router.refresh()
    } catch {
      setMessage('Une erreur est survenue. Rechargez la page avant de réessayer.')
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      {!done && (
        <div className="flex gap-2">
          <button onClick={() => decide(true)} disabled={!!loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-medium hover:bg-emerald-500/20 disabled:opacity-50 transition-colors">
            {loading === 'yes' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />} Approuver
          </button>
          <button onClick={() => decide(false)} disabled={!!loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-medium hover:bg-red-500/20 disabled:opacity-50 transition-colors">
            {loading === 'no' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />} Refuser
          </button>
        </div>
      )}
      {message
        ? <p role="alert" className="text-orange-300 text-xs max-w-[240px] text-right">{message}</p>
        : <p className="text-[var(--tx-4)] text-xs">Le donateur sera prévenu par email.</p>}
    </div>
  )
}
