'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendPackChangeDecisionEmail } from '@/lib/email'
import { revalidatePath } from 'next/cache'

type Result = { success?: boolean; error?: string; emailSent?: boolean }

/** Accepte ou refuse une demande de changement de pack, puis prévient le donateur par email. */
async function decide(commitmentId: string, approved: boolean): Promise<Result> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }
  // Seuls le Super Admin et le Trésorier traitent les changements de pack
  const { data: me } = await supabase.from('admin_users').select('role').eq('id', user.id).single()
  if (!me || !['super_admin', 'treasurer'].includes(me.role)) return { error: 'Accès refusé' }

  const { data: c } = await supabase
    .from('donor_commitments')
    .select(`
      user_id, requested_pack_id,
      current:donation_packs!donor_commitments_pack_id_fkey(name),
      requested:donation_packs!donor_commitments_requested_pack_id_fkey(name),
      profiles(full_name)
    `)
    .eq('id', commitmentId)
    .eq('status', 'change_requested')
    .maybeSingle()
  if (!c?.requested_pack_id) return { error: 'Cette demande a déjà été traitée.' }

  const now = new Date().toISOString()
  // Le filtre sur le statut évite un double traitement (et un double email)
  const { data: updated, error } = await supabase
    .from('donor_commitments')
    .update({
      ...(approved ? { pack_id: c.requested_pack_id, approved_by: user.id, approved_at: now } : {}),
      status:              'active',
      requested_pack_id:   null,
      change_note:         null,
      change_requested_at: null,
      updated_at:          now,
    })
    .eq('id', commitmentId)
    .eq('status', 'change_requested')
    .eq('requested_pack_id', c.requested_pack_id)
    .select('monthly_amount')
  if (error) return { error: error.message }
  if (!updated?.length) return { error: 'Cette demande a déjà été traitée.' }

  let emailSent = false
  try {
    const { data } = await createAdminClient().auth.admin.getUserById(c.user_id)
    if (data?.user?.email) {
      await sendPackChangeDecisionEmail({
        toEmail:       data.user.email,
        donorName:     (c.profiles as any)?.full_name ?? 'Donateur',
        approved,
        currentPack:   (c.current as any)?.name ?? '—',
        requestedPack: (c.requested as any)?.name ?? '—',
        monthlyAmount: Number(updated[0].monthly_amount),
      })
      emailSent = true
    }
  } catch (err) {
    console.error('[packChangeDecision] email', err)
  }

  for (const p of ['/admin', '/admin/commitments', '/admin/users', '/dashboard', '/donate']) revalidatePath(p)
  return { success: true, emailSent }
}

export async function approvePackChange(commitmentId: string): Promise<Result> {
  return decide(commitmentId, true)
}

export async function rejectPackChange(commitmentId: string): Promise<Result> {
  return decide(commitmentId, false)
}
