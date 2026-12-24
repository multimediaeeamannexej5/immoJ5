"use server"

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendDonorDeletionEmail } from '@/lib/email'

/**
 * Supprime un compte donateur (Super Admin uniquement).
 * - Compte, profil et engagement : supprimés.
 * - Paiements : conservés (comptabilité), user_id passe à NULL et une note
 *   « Donateur supprimé » est ajoutée pour garder la trace.
 * - Le donateur est prévenu par email, avant la suppression, si demandé.
 */
export async function deleteDonor(input: {
  donorId:     string
  confirmName: string
  reason?:     string
  notify:      boolean
}): Promise<{ success?: boolean; error?: string; emailSent?: boolean }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'Non authentifié.' }
    const { data: me } = await supabase.from('admin_users').select('role').eq('id', user.id).single()
    if (me?.role !== 'super_admin') return { error: 'Réservé au Super Admin.' }

    const admin = createAdminClient()

    // Jamais un compte admin par cette voie
    const { data: isAdmin } = await admin.from('admin_users').select('id').eq('id', input.donorId).maybeSingle()
    if (isAdmin) return { error: 'Ce compte est un compte admin : supprimez-le depuis la page Admins.' }

    const { data: profile } = await admin
      .from('profiles').select('id, full_name').eq('id', input.donorId).maybeSingle()
    if (!profile) return { error: 'Donateur introuvable.' }

    const name     = (profile.full_name ?? '').trim()
    const expected = name || 'SUPPRIMER'
    if (input.confirmName.trim().toLowerCase() !== expected.toLowerCase()) {
      return { error: 'Le nom tapé ne correspond pas au nom du donateur.' }
    }

    const { data: authUser } = await admin.auth.admin.getUserById(input.donorId)
    const email  = authUser?.user?.email ?? null
    const reason = (input.reason ?? '').trim().slice(0, 1000) || null

    // Trace dans les paiements conservés
    const stamp = `[Donateur supprimé le ${new Date().toLocaleDateString('fr-FR')} : ${name || 'sans nom'}${email ? ` <${email}>` : ''}]`
    const { data: dons } = await admin.from('donations').select('id, admin_notes').eq('user_id', input.donorId)
    for (const d of dons ?? []) {
      await admin.from('donations')
        .update({ admin_notes: d.admin_notes ? `${d.admin_notes} ${stamp}` : stamp })
        .eq('id', d.id)
    }

    // Email avant la suppression (après, l'adresse n'existe plus)
    let emailSent = false
    if (input.notify && email) {
      try {
        await sendDonorDeletionEmail({ toEmail: email, donorName: name || 'Donateur', reason })
        emailSent = true
      } catch (err) {
        console.error('[deleteDonor] email', err)
      }
    }

    const { error } = await admin.auth.admin.deleteUser(input.donorId)
    if (error) return { error: `Suppression impossible : ${error.message}` }

    for (const p of ['/admin', '/admin/users', '/admin/donations', '/admin/commitments']) revalidatePath(p)
    return { success: true, emailSent }
  } catch (err) {
    console.error('[deleteDonor]', err)
    return { error: 'Une erreur est survenue. Rien n’a été supprimé.' }
  }
}
