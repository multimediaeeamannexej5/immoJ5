'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, Loader2, Mail, Download, ShieldAlert, CheckCircle2 } from 'lucide-react'
import { requestFinanceResetCode, confirmFinanceReset } from './actions'

type Backup = { id: string; created_at: string; donations: number; anonymous: number }

export default function ResetFinances({
  counts,
  backups,
}: {
  counts:  { withAccount: number; withoutAccount: number; commitments: number }
  backups: Backup[]
}) {
  const router = useRouter()
  const [withAccount,    setWithAccount]    = useState(true)
  const [withoutAccount, setWithoutAccount] = useState(true)
  const [resetProgress,  setResetProgress]  = useState(true)
  const [commitments,    setCommitments]    = useState(true)
  const [backup,         setBackup]         = useState(true)

  const [word,        setWord]        = useState('')
  const [code,        setCode]        = useState('')
  const [step,        setStep]        = useState<1 | 2 | 3>(1)
  const [maskedEmail, setMaskedEmail] = useState('')
  const [loading,     setLoading]     = useState(false)
  const [error,       setError]       = useState<string | null>(null)
  const [result,      setResult]      = useState<{ backupId: string | null; donations: number; anonymousDonations: number; commitments: number } | null>(null)

  const nothingChosen = !withAccount && !withoutAccount && !resetProgress && !commitments
  const allChosen     = withAccount && withoutAccount && resetProgress && commitments
  function chooseAll(v: boolean) {
    setWithAccount(v); setWithoutAccount(v); setResetProgress(v); setCommitments(v)
  }

  async function sendCode() {
    setLoading(true); setError(null)
    const res = await requestFinanceResetCode(word)
    setLoading(false)
    if (res.error) { setError(res.error); return }
    setMaskedEmail(res.maskedEmail ?? '')
    setStep(2)
  }

  async function confirm() {
    setLoading(true); setError(null)
    const res = await confirmFinanceReset({ code, withAccount, withoutAccount, resetProgress, commitments, backup })
    setLoading(false)
    if (res.error) { setError(res.error); return }
    setResult(res.result ?? null)
    setStep(3)
    router.refresh()
  }

  const box   = 'bg-[var(--bg-card)] border border-[var(--bd)] rounded-2xl p-5'
  const field = 'w-full text-sm px-3 py-2.5 bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl text-[var(--tx-2)] placeholder-[var(--tx-5)] focus:outline-none focus:border-accent'

  function Option({ checked, onChange, label, hint, disabled }: {
    checked: boolean; onChange: (v: boolean) => void; label: string; hint: string; disabled?: boolean
  }) {
    return (
      <label className={`flex items-start gap-3 p-3 rounded-xl border border-[var(--bd)] bg-[var(--bg-base)] ${disabled ? 'opacity-50' : 'cursor-pointer'}`}>
        <input type="checkbox" checked={checked} disabled={disabled}
          onChange={e => onChange(e.target.checked)}
          className="mt-0.5 w-4 h-4 accent-red-500" />
        <span>
          <span className="block text-[var(--tx-1)] text-sm font-medium">{label}</span>
          <span className="block text-[var(--tx-4)] text-xs mt-0.5">{hint}</span>
        </span>
      </label>
    )
  }

  return (
    <div className="space-y-6">
      {/* Avertissement */}
      <div className="flex items-start gap-3 p-4 rounded-2xl bg-red-500/10 border border-red-500/30">
        <ShieldAlert className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
        <p className="text-red-300 text-sm leading-relaxed">
          Cette action supprime définitivement les données financières choisies. Les comptes donateurs,
          les comptes admin, les packs proposés et les actualités ne sont jamais supprimés.
        </p>
      </div>

      {step === 3 && result ? (
        <div className={box}>
          <div className="flex items-center gap-2 text-emerald-400 font-semibold mb-2">
            <CheckCircle2 className="w-5 h-5" /> Réinitialisation terminée
          </div>
          <p className="text-[var(--tx-2)] text-sm">
            Supprimé : {result.donations} paiement(s) avec compte, {result.anonymousDonations} paiement(s) sans compte,
            {' '}{result.commitments} engagement(s).{resetProgress ? ' Progression remise à zéro.' : ''}
          </p>
          {result.backupId && (
            <a href={`/api/finance-backup?id=${result.backupId}`}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-accent/10 border border-accent/30 text-accent text-sm hover:bg-accent/20">
              <Download className="w-4 h-4" /> Télécharger la sauvegarde
            </a>
          )}
        </div>
      ) : (
        <>
          {/* Choix */}
          <div className={box}>
            <h2 className="text-[var(--tx-1)] font-semibold mb-3">Que voulez-vous réinitialiser ?</h2>
            <div className="space-y-2">
              <Option checked={allChosen} onChange={chooseAll} disabled={step === 2}
                label="Tout supprimer (toutes les finances)"
                hint="Paiements avec et sans compte, engagements et progression. Les utilisateurs sont conservés." />
              <div className="h-px bg-[var(--bd)] my-1" />
              <Option checked={withAccount} onChange={setWithAccount} disabled={step === 2}
                label={`Paiements des donateurs avec compte (${counts.withAccount})`}
                hint="Tous les dons enregistrés par les donateurs inscrits." />
              <Option checked={withoutAccount} onChange={setWithoutAccount} disabled={step === 2}
                label={`Paiements sans compte (${counts.withoutAccount})`}
                hint="Dons sans compte et paiements saisis par l’équipe." />
              <Option checked={resetProgress} onChange={setResetProgress} disabled={step === 2}
                label="Remettre la barre de progression à zéro"
                hint="Montant collecté, nombre de dons, paliers et ajustements manuels." />
              <Option checked={commitments} onChange={setCommitments} disabled={step === 2}
                label={`Engagements des donateurs (${counts.commitments})`}
                hint="Les packs choisis par les donateurs. Leurs comptes restent, ils pourront choisir un nouveau pack." />
            </div>

            <h2 className="text-[var(--tx-1)] font-semibold mt-5 mb-3">Sauvegarde</h2>
            <Option checked={backup} onChange={setBackup} disabled={step === 2}
              label="Faire une sauvegarde avant de supprimer (recommandé)"
              hint={backup
                ? 'Une copie complète est gardée et téléchargeable ci-dessous. Les reçus sont conservés.'
                : 'Sans sauvegarde, les données et les reçus sont perdus définitivement.'} />
          </div>

          {/* Double vérification */}
          <div className={box}>
            {step === 1 ? (
              <>
                <h2 className="text-[var(--tx-1)] font-semibold mb-1">1. Tapez le mot de confirmation</h2>
                <p className="text-[var(--tx-4)] text-xs mb-3">
                  Écrivez <b className="text-[var(--tx-2)]">RÉINITIALISER</b> pour recevoir un code par email.
                </p>
                <input value={word} onChange={e => setWord(e.target.value)}
                  placeholder="RÉINITIALISER" className={field} autoComplete="off" />
                <button onClick={sendCode} disabled={loading || nothingChosen || !word.trim()}
                  className="mt-3 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-medium hover:bg-red-500/20 disabled:opacity-50 transition-colors">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                  Envoyer le code par email
                </button>
              </>
            ) : (
              <>
                <h2 className="text-[var(--tx-1)] font-semibold mb-1">2. Saisissez le code reçu</h2>
                <p className="text-[var(--tx-4)] text-xs mb-3">
                  Code envoyé à {maskedEmail}. Valable 10 minutes, 5 essais maximum.
                </p>
                <input value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric" placeholder="123456"
                  className={`${field} text-center tracking-[0.5em] font-mono text-lg`} autoComplete="one-time-code" />
                <button onClick={confirm} disabled={loading || code.length !== 6}
                  className="mt-3 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-500 disabled:opacity-50 transition-colors">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <AlertTriangle className="w-4 h-4" />}
                  Réinitialiser définitivement
                </button>
                <button onClick={() => { setStep(1); setCode(''); setError(null) }}
                  className="mt-2 w-full text-xs text-[var(--tx-4)] hover:text-[var(--tx-2)]">Annuler</button>
              </>
            )}
            {nothingChosen && <p className="text-orange-400 text-sm mt-3">Choisissez au moins un élément.</p>}
            {error && <p className="text-red-400 text-sm mt-3">{error}</p>}
          </div>
        </>
      )}

      {/* Sauvegardes */}
      <div className={box}>
        <h2 className="text-[var(--tx-1)] font-semibold mb-3">Sauvegardes</h2>
        {!backups.length ? (
          <p className="text-[var(--tx-4)] text-sm">Aucune sauvegarde pour le moment.</p>
        ) : (
          <div className="divide-y divide-[var(--bd)]">
            {backups.map(b => (
              <div key={b.id} className="flex items-center justify-between py-3">
                <div>
                  <div className="text-[var(--tx-1)] text-sm">
                    {new Date(b.created_at).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}
                  </div>
                  <div className="text-[var(--tx-4)] text-xs">
                    {b.donations} avec compte · {b.anonymous} sans compte
                  </div>
                </div>
                <a href={`/api/finance-backup?id=${b.id}`}
                  className="flex items-center gap-1.5 text-accent text-xs hover:underline">
                  <Download className="w-3.5 h-3.5" /> Télécharger
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
