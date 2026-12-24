'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { PAYMENT_METHOD_LABELS } from '@/lib/utils'
import { notifyNewPayment } from '@/lib/notifyStaff'

// Rôles autorisés à valider / rejeter un paiement
const ALLOWED_ROLES = ['super_admin', 'treasurer'] as const
// Rôles autorisés à enregistrer un nouveau paiement (sans pouvoir le valider)
const RECORD_ROLES  = ['super_admin', 'finance_manager'] as const

async function requireAnonymousValidator() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non authentifié')

  const { data: admin } = await supabase
    .from('admin_users')
    .select('role')
    .eq('id', user.id)
    .single()

  if (!admin || !(ALLOWED_ROLES as readonly string[]).includes(admin.role)) {
    throw new Error('Seuls le Trésorier et le Super Admin peuvent valider ce paiement.')
  }
  return { user, supabase }
}

function refresh() {
  revalidatePath('/admin/donations')
  revalidatePath('/admin')
  revalidatePath('/admin/progress')
  revalidatePath('/')
}

export async function validateAnonymousDonation(donationId: string, adminNotes?: string) {
  const { user, supabase } = await requireAnonymousValidator()
  const now = new Date().toISOString()

  const { data, error } = await supabase
    .from('anonymous_donations')
    .update({
      status:       'validated',
      validated_by: user.id,
      validated_at: now,
      admin_notes:  adminNotes || null,
      updated_at:   now,
    })
    .eq('id', donationId)
    .neq('status', 'validated')
    .select('id')

  if (error) throw new Error(error.message)
  if (!data?.length) throw new Error('Don introuvable ou déjà validé.')
  refresh()
}

export async function rejectAnonymousDonation(donationId: string, adminNotes?: string) {
  const { supabase } = await requireAnonymousValidator()

  const { data, error } = await supabase
    .from('anonymous_donations')
    .update({
      status:      'rejected',
      admin_notes: adminNotes || null,
      updated_at:  new Date().toISOString(),
    })
    .eq('id', donationId)
    .select('id')

  if (error) throw new Error(error.message)
  if (!data?.length) throw new Error('Don introuvable.')
  refresh()
}

// ─── Enregistrer un nouveau paiement (Responsable financier) ─────────────────
// Le paiement est créé « en attente » : seul le Trésorier (ou le Super Admin)
// peut ensuite le valider.
export async function recordPayment(formData: FormData): Promise<{ success?: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'Non authentifié.' }

    const { data: admin } = await supabase
      .from('admin_users').select('role').eq('id', user.id).single()
    if (!admin || !(RECORD_ROLES as readonly string[]).includes(admin.role)) {
      return { error: 'Vous ne pouvez pas enregistrer de paiement.' }
    }

    const amount    = Number(formData.get('amount'))
    const method    = String(formData.get('method') ?? '')
    const proof     = formData.get('proof') as File | null
    const firstName = String(formData.get('firstName') ?? '').trim() || null
    const lastName  = String(formData.get('lastName')  ?? '').trim() || null
    const contact   = String(formData.get('contact')   ?? '').trim() || null
    const notes     = String(formData.get('notes')     ?? '').trim() || null

    if (!amount || amount <= 0)          return { error: 'Montant invalide.' }
    if (!PAYMENT_METHOD_LABELS[method])  return { error: 'Mode de paiement requis.' }
    if (!proof || proof.size === 0)      return { error: 'Reçu de paiement requis.' }
    if (proof.size > 5 * 1024 * 1024)    return { error: 'Fichier trop grand (max 5 Mo).' }

    const adminClient = createAdminClient()
    const ext  = proof.name.split('.').pop()?.toLowerCase() || 'jpg'
    const path = `manual/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`

    const { data: uploadData, error: uploadErr } = await adminClient.storage
      .from('donation-proofs')
      .upload(path, Buffer.from(await proof.arrayBuffer()), {
        contentType: proof.type || 'image/jpeg',
        upsert:      false,
      })
    if (uploadErr) return { error: `Échec de l'envoi du reçu : ${uploadErr.message}` }

    const { data: { publicUrl } } = adminClient.storage
      .from('donation-proofs').getPublicUrl(uploadData.path)

    const { error: insertErr } = await adminClient.from('anonymous_donations').insert({
      amount,
      payment_method:  method,
      proof_url:       publicUrl,
      donor_firstname: firstName,
      donor_name:      lastName,
      donor_contact:   contact,
      notes,
      status:          'pending',
      recorded_by:     user.id,
    })
    if (insertErr) return { error: insertErr.message }

    await notifyNewPayment({
      source:    'finance_manager',
      donorName: [firstName, lastName].filter(Boolean).join(' ') || 'Donateur non renseigné',
      amount,
      method,
      notes,
    })

    refresh()
    return { success: true }
  } catch (err) {
    console.error('[recordPayment]', err)
    return { error: 'Une erreur est survenue. Veuillez réessayer.' }
  }
}
