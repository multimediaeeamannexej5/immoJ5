'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import type { FaqItem } from '@/types'
import { saveFaq, deleteFaq } from './actions'

const field = 'w-full text-sm px-3 py-2 bg-[var(--bg-base)] border border-[var(--bd)] rounded-xl text-[var(--tx-2)] placeholder-[var(--tx-5)] focus:outline-none focus:border-accent'
const label = 'block text-[var(--tx-3)] text-xs mb-1'

export default function FaqManager({ items }: { items: FaqItem[] }) {
  const [editing, setEditing] = useState<string | null>(null)
  const nextOrder = Math.max(0, ...items.map(i => i.sort_order)) + 1
  const visible   = items.filter(i => i.is_active).length

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--tx-1)]">Questions du robot</h1>
          <p className="text-[var(--tx-3)] text-sm mt-1">
            {visible} question(s) visible(s) sur le site. Entre 6 et 8, la liste reste facile à lire.
          </p>
        </div>
        <button onClick={() => setEditing('new')}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors flex-shrink-0">
          <Plus className="w-4 h-4" /> Nouvelle question
        </button>
      </div>

      <div className="bg-[var(--bg-card)] border border-[var(--bd)] rounded-2xl overflow-hidden divide-y divide-[var(--bd)]">
        {editing === 'new' && <FaqForm key="new" nextOrder={nextOrder} onClose={() => setEditing(null)} />}
        {items.map(i => editing === i.id ? (
          <FaqForm key={i.id} item={i} nextOrder={nextOrder} onClose={() => setEditing(null)} />
        ) : (
          <div key={i.id} className="flex items-start justify-between gap-4 px-5 py-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`font-medium text-sm ${i.is_active ? 'text-[var(--tx-1)]' : 'text-[var(--tx-4)]'}`}>{i.question_fr}</span>
                {!i.is_active && <span className="px-2 py-0.5 rounded-full text-xs border border-[var(--bd)] text-[var(--tx-3)]">Masquée</span>}
                {(!i.question_en || !i.answer_en) && (
                  <span className="px-2 py-0.5 rounded-full text-xs border border-yellow-500/30 text-yellow-400">Anglais manquant</span>
                )}
              </div>
              <p className="text-[var(--tx-3)] text-xs mt-1">{i.answer_fr}</p>
              {i.link_url && <p className="text-[var(--tx-4)] text-xs mt-1 break-all">Lien : {i.link_url}</p>}
            </div>
            <button onClick={() => setEditing(i.id)} aria-label={`Modifier : ${i.question_fr}`}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--bd)] text-[var(--tx-2)] text-xs hover:border-accent/50 hover:text-[var(--tx-1)] transition-colors flex-shrink-0">
              <Pencil className="w-3.5 h-3.5" /> Modifier
            </button>
          </div>
        ))}
        {!items.length && editing !== 'new' && (
          <p className="p-10 text-center text-[var(--tx-4)] text-sm">Aucune question : le robot n&apos;affiche que le lien de contact.</p>
        )}
      </div>
    </div>
  )
}

function FaqForm({ item, nextOrder, onClose }: { item?: FaqItem; nextOrder: number; onClose: () => void }) {
  const router = useRouter()
  const [f, setF] = useState({
    questionFr:  item?.question_fr   ?? '',
    answerFr:    item?.answer_fr     ?? '',
    linkLabelFr: item?.link_label_fr ?? '',
    questionEn:  item?.question_en   ?? '',
    answerEn:    item?.answer_en     ?? '',
    linkLabelEn: item?.link_label_en ?? '',
    linkUrl:     item?.link_url      ?? '',
    sortOrder:   String(item?.sort_order ?? nextOrder),
    isActive:    item?.is_active ?? true,
  })
  const [loading, setLoading] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [error,   setError]   = useState<string | null>(null)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF(prev => ({ ...prev, [k]: e.target.value }))

  async function run(action: () => Promise<{ error?: string }>) {
    setLoading(true); setError(null)
    try {
      const res = await action()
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
    <form className="p-5 bg-[var(--bg-hover)] space-y-4"
      onSubmit={e => { e.preventDefault(); run(() => saveFaq({ ...f, id: item?.id, sortOrder: Number(f.sortOrder) })) }}>
      <div className="grid sm:grid-cols-2 gap-5">
        {([
          ['Français',               'questionFr', 'answerFr', 'linkLabelFr', true],
          ['Anglais (sinon, le français s’affiche)', 'questionEn', 'answerEn', 'linkLabelEn', false],
        ] as const).map(([title, q, a, l, required]) => (
          <fieldset key={q} className="space-y-3 min-w-0">
            <legend className="text-[var(--tx-1)] text-sm font-medium mb-2">{title}</legend>
            <div>
              <label htmlFor={q} className={label}>Question</label>
              <input id={q} value={f[q]} onChange={set(q)} required={required} maxLength={200} className={field} />
            </div>
            <div>
              <label htmlFor={a} className={label}>Réponse</label>
              <textarea id={a} value={f[a]} onChange={set(a)} required={required} maxLength={1000} rows={4} className={`${field} resize-y`} />
            </div>
            <div>
              <label htmlFor={l} className={label}>Texte du lien</label>
              <input id={l} value={f[l]} onChange={set(l)} maxLength={80} className={field} />
            </div>
          </fieldset>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label htmlFor="faq-url" className={label}>Adresse du lien (facultatif), par exemple /donate</label>
          <input id="faq-url" value={f.linkUrl} onChange={set('linkUrl')} maxLength={500} className={field} />
        </div>
        <div>
          <label htmlFor="faq-order" className={label}>Ordre d&apos;affichage (1 = en premier)</label>
          <input id="faq-order" type="number" min="0" step="1" value={f.sortOrder} onChange={set('sortOrder')} required className={field} />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-[var(--tx-2)] cursor-pointer">
        <input type="checkbox" checked={f.isActive} onChange={e => setF(p => ({ ...p, isActive: e.target.checked }))} className="w-4 h-4 accent-red-600" />
        Visible sur le site
      </label>

      {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}

      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-accent text-white text-sm font-semibold hover:bg-accent-hover disabled:opacity-50 transition-colors">
          {loading && <Loader2 className="w-4 h-4 animate-spin" />} Enregistrer
        </button>
        <button type="button" onClick={onClose} disabled={loading}
          className="px-4 py-2 rounded-xl border border-[var(--bd-strong)] text-[var(--tx-2)] text-sm hover:text-[var(--tx-1)] transition-colors">
          Annuler
        </button>
        {item && (
          <button type="button" disabled={loading}
            onClick={() => confirm ? run(() => deleteFaq(item.id)) : setConfirm(true)}
            className="ml-auto flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-500/30 text-red-400 text-sm hover:bg-red-500/10 transition-colors">
            <Trash2 className="w-4 h-4" /> {confirm ? 'Confirmer la suppression' : 'Supprimer'}
          </button>
        )}
      </div>
    </form>
  )
}
