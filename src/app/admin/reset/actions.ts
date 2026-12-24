'use server'

import { createHash, randomInt, timingSafeEqual } from 'crypto'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendFinanceResetCodeEmail } from '@/lib/email'

const CONFIRM_WORDS = ['RÉINITIALISER', 'REINITIALISER']
const CODE_TTL_MS   = 10 * 60 * 1000
const MAX_ATTEMPTS  = 5
const BUCKET        = 'donation-proofs'

function hashCode(userId: string, code: string) {
  return createHash('sha256').update(`${userId}:${code}`).digest('hex')
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@')
  if (!domain) return email
  if (local.length <= 2) return `***@${domain}`
  return `${local[0]}${'*'.repeat(Math.max(local.length - 2, 1))}${local.slice(-1)}@${domain}`
}

async function requireSuperAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) throw new Error('Non authentifié')
  const { data: admin } = await supabase
    .from('admin_users').select('role, full_name').eq('id', user.id).single()
  if (admin?.role !== 'super_admin') throw new Error('Réservé au Super Admin')
  return { user, admin }
}

/** Chemin dans le bucket à partir d'une URL publique Supabase Storage */
function storagePath(url: string | null): string | null {
  if (!url) return null
  const marker = `/object/public/${BUCKET}/`
  const i = url.indexOf(marker)
  return i === -1 ? null : decodeURIComponent(url.slice(i + marker.length).split('?')[0])
}

// ─── Étape 1 : mot de confirmation → envoi du code par email ────────────────
export async function requestFinanceResetCode(confirmWord: string): Promise<{
  success?: boolean; maskedEmail?: string; error?: string
}> {
  try {
    const { user, admin } = await requireSuperAdmin()
    if (!CONFIRM_WORDS.includes(confirmWord.trim().toUpperCase())) {
      return { error: 'Mot de confirmation incorrect. Tapez RÉINITIALISER.' }
    }

    const code = randomInt(100000, 1000000).toString()
    const adminClient = createAdminClient()
    const { error } = await adminClient.from('finance_reset_codes').upsert({
      user_id:    user.id,
      code_hash:  hashCode(user.id, code),
      expires_at: new Date(Date.now() + CODE_TTL_MS).toISOString(),
      attempts:   0,
      created_at: new Date().toISOString(),
    })
    if (error) throw error

    await sendFinanceResetCodeEmail({
      toEmail:  user.email!,
      fullName: admin?.full_name ?? 'Super Admin',
      code,
    })
    return { success: true, maskedEmail: maskEmail(user.email!) }
  } catch (err) {
    console.error('[requestFinanceResetCode]', err)
    return { error: err instanceof Error && err.message.startsWith('Réservé')
      ? err.message
      : "Impossible d'envoyer le code. Réessayez." }
  }
}

// ─── Étape 2 : code reçu par email → réinitialisation ──────────────────────
export async function confirmFinanceReset(input: {
  code:           string
  withAccount:    boolean
  withoutAccount: boolean
  resetProgress:  boolean
  commitments:    boolean
  backup:         boolean
}): Promise<{
  success?: boolean; error?: string
  result?: { backupId: string | null; donations: number; anonymousDonations: number; commitments: number }
}> {
  try {
    const { user } = await requireSuperAdmin()
    if (!input.withAccount && !input.withoutAccount && !input.resetProgress && !input.commitments) {
      return { error: 'Choisissez au moins un élément à réinitialiser.' }
    }

    const adminClient = createAdminClient()
    const { data: row } = await adminClient
      .from('finance_reset_codes').select('*').eq('user_id', user.id).maybeSingle()

    if (!row) return { error: 'Aucun code en cours. Recommencez l’étape 1.' }
    if (new Date(row.expires_at).getTime() < Date.now()) {
      await adminClient.from('finance_reset_codes').delete().eq('user_id', user.id)
      return { error: 'Code expiré. Recommencez l’étape 1.' }
    }
    if (row.attempts >= MAX_ATTEMPTS) {
      await adminClient.from('finance_reset_codes').delete().eq('user_id', user.id)
      return { error: 'Trop de tentatives. Recommencez l’étape 1.' }
    }

    const given    = Buffer.from(hashCode(user.id, input.code.trim()), 'hex')
    const expected = Buffer.from(row.code_hash, 'hex')
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
      await adminClient.from('finance_reset_codes')
        .update({ attempts: row.attempts + 1 }).eq('user_id', user.id)
      return { error: 'Code incorrect.' }
    }

    // Code utilisé une seule fois
    await adminClient.from('finance_reset_codes').delete().eq('user_id', user.id)

    // Sans sauvegarde, les reçus sont supprimés aussi. Avec sauvegarde, ils sont
    // conservés pour que la sauvegarde reste complète.
    const proofPaths: string[] = []
    if (!input.backup) {
      if (input.withAccount) {
        const { data } = await adminClient.from('donations').select('proof_url')
        data?.forEach(d => { const p = storagePath(d.proof_url); if (p) proofPaths.push(p) })
      }
      if (input.withoutAccount) {
        const { data } = await adminClient.from('anonymous_donations').select('proof_url')
        data?.forEach(d => { const p = storagePath(d.proof_url); if (p) proofPaths.push(p) })
      }
    }

    const { data: res, error } = await adminClient.rpc('reset_finances', {
      p_by:              user.id,
      p_with_account:    input.withAccount,
      p_without_account: input.withoutAccount,
      p_reset_progress:  input.resetProgress,
      p_commitments:     input.commitments,
      p_backup:          input.backup,
    })
    if (error) throw error

    for (let i = 0; i < proofPaths.length; i += 100) {
      await adminClient.storage.from(BUCKET).remove(proofPaths.slice(i, i + 100))
    }

    for (const p of ['/admin', '/admin/donations', '/admin/progress', '/admin/users', '/admin/commitments', '/dashboard', '/admin/reset', '/']) {
      revalidatePath(p)
    }

    const r = res as { backup_id: string | null; donations: number; anonymous_donations: number; commitments: number }
    return {
      success: true,
      result: { backupId: r.backup_id, donations: r.donations, anonymousDonations: r.anonymous_donations, commitments: r.commitments },
    }
  } catch (err) {
    console.error('[confirmFinanceReset]', err)
    return { error: 'La réinitialisation a échoué. Rien n’a été supprimé.' }
  }
}
