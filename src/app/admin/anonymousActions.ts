'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

// Rôles autorisés à valider / rejeter un don sans compte
const ALLOWED_ROLES = ['super_admin', 'finance_manager'] as const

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
    throw new Error('Seuls le Super Admin et le Responsable financier peuvent valider ce don.')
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
