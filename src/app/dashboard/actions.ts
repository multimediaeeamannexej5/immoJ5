'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'

/** Crée l'engagement sans paiement initial (le don mensuel se fait depuis le dashboard) */
export async function createCommitment(packId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  // Pack actif uniquement, et un seul engagement en cours par donateur
  const { data: pack } = await supabase
    .from('donation_packs').select('id').eq('id', packId).eq('is_active', true).maybeSingle()
  if (!pack) return { error: 'Pack introuvable.' }

  const admin = createAdminClient()
  const { data: existing } = await admin
    .from('donor_commitments').select('id').eq('user_id', user.id).in('status', ['active', 'change_requested']).limit(1).maybeSingle()
  if (existing) return { error: 'Vous avez déjà un engagement en cours.' }

  const { error } = await admin
    .from('donor_commitments')
    .insert({ user_id: user.id, pack_id: pack.id, status: 'active' })

  if (error) return { error: error.message }
  revalidatePath('/dashboard')
  return { success: true }
}
