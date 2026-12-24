'use server'

import { createClient }      from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { revalidatePath }    from 'next/cache'
import { notifyNewPayment, notifyPackChange } from '@/lib/notifyStaff'

/* Nombre de mois payés d'avance : entier entre 1 et 12 */
function clampMonths(v: unknown): number {
  const n = Math.floor(Number(v) || 1)
  return Math.min(12, Math.max(1, n))
}

async function donorName(userId: string): Promise<string> {
  const { data } = await createAdminClient()
    .from('profiles').select('full_name').eq('id', userId).maybeSingle()
  return data?.full_name ?? 'Donateur'
}

/* ── Utilitaire mois ──────────────────────────────────────────────── */
function monthYear(offsetMonths = 0): string {
  const d = new Date()
  d.setMonth(d.getMonth() + offsetMonths)
  return d.toISOString().slice(0, 7)           // "2025-06"
}

function frenchMonth(offsetMonths = 0): string {
  const d = new Date()
  d.setMonth(d.getMonth() + offsetMonths)
  return d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
}

/* ── Upload reçu (service_role — contourne les RLS storage) ─────── */
async function uploadProof(file: File, prefix: string): Promise<string> {
  const adminClient = createAdminClient()
  const ext  = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const path = `${prefix}/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`
  const buffer = Buffer.from(await file.arrayBuffer())

  const { data, error } = await adminClient.storage
    .from('donation-proofs')
    .upload(path, buffer, {
      contentType:  file.type || 'image/jpeg',
      cacheControl: '3600',
      upsert:       false,
    })

  if (error) throw new Error(`Échec de l'envoi du reçu : ${error.message}`)

  const { data: { publicUrl } } = adminClient.storage
    .from('donation-proofs')
    .getPublicUrl(data.path)

  return publicUrl
}

/* ── 1. Créer l'engagement + premier paiement ─────────────────────── */
export async function createCommitmentAndFirstPayment(formData: FormData): Promise<{
  success?: boolean
  error?:   string
}> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'Non authentifié' }

    const packId      = (formData.get('packId')      as string) || ''
    const method      = (formData.get('method')      as string) || ''
    const notes       = (formData.get('notes')       as string) || ''
    const monthsCount = clampMonths(formData.get('monthsCount'))
    const proofFile   = formData.get('proof') as File | null

    if (!packId)                              return { error: 'Pack introuvable.' }
    if (!method)                              return { error: 'Mode de paiement requis.' }
    if (!proofFile || proofFile.size === 0)   return { error: 'Veuillez joindre le reçu de paiement.' }
    if (proofFile.size > 5 * 1024 * 1024)    return { error: 'Fichier trop grand (max 5 Mo).' }

    // Récupérer le pack (actif uniquement)
    const { data: pack } = await supabase
      .from('donation_packs')
      .select('id, monthly_amount')
      .eq('id', packId)
      .eq('is_active', true)
      .single()
    if (!pack) return { error: 'Pack introuvable.' }

    // Un seul engagement en cours par donateur
    const adminClient = createAdminClient()
    const { data: existing } = await adminClient
      .from('donor_commitments').select('id').eq('user_id', user.id).in('status', ['active', 'change_requested']).limit(1).maybeSingle()
    if (existing) return { error: 'Vous avez déjà un engagement en cours.' }

    // Upload du reçu via service_role
    const proofUrl = await uploadProof(proofFile, `users/${user.id}`)

    // Insérer l'engagement
    const { error: commitErr } = await adminClient
      .from('donor_commitments')
      .insert({ user_id: user.id, pack_id: packId, status: 'active' })
    if (commitErr) return { error: commitErr.message }

    // Libellé mois
    const monthLabels = Array.from({ length: monthsCount }, (_, i) => frenchMonth(i)).join(', ')
    const fullNotes   = monthsCount > 1
      ? `Avance ${monthsCount} mois (${monthLabels})${notes ? ' — ' + notes : ''}`
      : notes || null

    // Insérer le 1er paiement
    const { error: donErr } = await adminClient
      .from('donations')
      .insert({
        user_id:        user.id,
        pack_id:        packId,
        amount:         Number(pack.monthly_amount) * monthsCount,
        type:           'monthly',
        payment_method: method,
        status:         'pending',
        proof_url:      proofUrl,
        notes:          fullNotes,
        month_year:     monthYear(),
      })
    if (donErr) return { error: donErr.message }

    await notifyNewPayment({
      source:    'donor',
      donorName: await donorName(user.id),
      amount:    Number(pack.monthly_amount) * monthsCount,
      method,
      notes:     fullNotes,
    })

    revalidatePath('/donate')
    revalidatePath('/dashboard')
    return { success: true }
  } catch (err) {
    console.error('[createCommitmentAndFirstPayment]', err)
    return { error: err instanceof Error ? err.message : 'Erreur inattendue.' }
  }
}

/* ── 2. Paiement mensuel (engagement existant) ────────────────────── */
export async function submitMonthlyPayment(formData: FormData): Promise<{
  success?: boolean
  error?:   string
}> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'Non authentifié' }

    // Le pack et le montant viennent de l'engagement enregistré, jamais du
    // navigateur (sinon un donateur pourrait envoyer n'importe quel montant).
    const method           = (formData.get('method')            as string) || ''
    const notes            = (formData.get('notes')             as string) || ''
    const monthsCount      = clampMonths(formData.get('monthsCount'))
    const proofFile        = formData.get('proof') as File | null

    if (!method)                             return { error: 'Mode de paiement requis.' }
    if (!proofFile || proofFile.size === 0)  return { error: 'Veuillez joindre le reçu de paiement.' }
    if (proofFile.size > 5 * 1024 * 1024)   return { error: 'Fichier trop grand (max 5 Mo).' }

    const adminClient = createAdminClient()
    const { data: commitment } = await adminClient
      .from('donor_commitments')
      .select('pack_id, monthly_amount, donation_packs!donor_commitments_pack_id_fkey(monthly_amount)')
      .eq('user_id', user.id)
      .neq('status', 'inactive')
      .maybeSingle()
    const packInfo = commitment?.donation_packs as unknown as { monthly_amount: number } | null
    if (!commitment || !packInfo) return { error: 'Aucun engagement en cours.' }
    const commitmentPackId = commitment.pack_id as string
    const monthlyAmount    = Number(commitment.monthly_amount ?? packInfo.monthly_amount)

    // Upload du reçu via service_role
    const proofUrl = await uploadProof(proofFile, `users/${user.id}`)

    const monthLabels = Array.from({ length: monthsCount }, (_, i) => frenchMonth(i)).join(', ')
    const fullNotes   = monthsCount > 1
      ? `Avance ${monthsCount} mois (${monthLabels})${notes ? ' — ' + notes : ''}`
      : notes || null

    const { error } = await adminClient
      .from('donations')
      .insert({
        user_id:        user.id,
        pack_id:        commitmentPackId,
        amount:         monthlyAmount * monthsCount,
        type:           'monthly',
        payment_method: method,
        status:         'pending',
        proof_url:      proofUrl,
        notes:          fullNotes,
        month_year:     monthYear(),
      })

    if (error) return { error: error.message }

    await notifyNewPayment({
      source:    'donor',
      donorName: await donorName(user.id),
      amount:    monthlyAmount * monthsCount,
      method,
      notes:     fullNotes,
    })

    revalidatePath('/donate')
    revalidatePath('/dashboard')
    return { success: true }
  } catch (err) {
    console.error('[submitMonthlyPayment]', err)
    return { error: err instanceof Error ? err.message : 'Erreur inattendue.' }
  }
}

/* ── 3. Demande de changement de pack ─────────────────────────────── */
export async function requestPackChange(data: {
  newPackId: string
  note:      string
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  // Les donateurs ne modifient plus directement leur engagement (RLS) :
  // la demande passe par le serveur, qui vérifie le pack demandé.
  const admin = createAdminClient()
  const { data: commitment } = await admin
    .from('donor_commitments')
    .select('id, pack_id, donation_packs!donor_commitments_pack_id_fkey(name)')
    .eq('user_id', user.id)
    .neq('status', 'inactive')
    .maybeSingle()
  if (!commitment) return { error: 'Aucun engagement en cours.' }
  if (commitment.pack_id === data.newPackId) return { error: 'C’est déjà votre pack actuel.' }

  const { data: newPack } = await admin
    .from('donation_packs').select('id, name').eq('id', data.newPackId).eq('is_active', true).maybeSingle()
  if (!newPack) return { error: 'Pack introuvable.' }

  const note = (data.note ?? '').slice(0, 1000)
  const { error } = await admin
    .from('donor_commitments')
    .update({
      status:               'change_requested',
      requested_pack_id:    newPack.id,
      change_note:          note || null,
      change_requested_at:  new Date().toISOString(),
      updated_at:           new Date().toISOString(),
    })
    .eq('id', commitment.id)

  if (error) return { error: error.message }

  await notifyPackChange({
    donorName:     await donorName(user.id),
    currentPack:   (commitment.donation_packs as unknown as { name: string } | null)?.name ?? '—',
    requestedPack: newPack.name,
    note,
  })

  revalidatePath('/dashboard')
  return { success: true }
}
