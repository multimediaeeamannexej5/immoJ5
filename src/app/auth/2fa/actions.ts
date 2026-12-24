'use server'

import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { randomInt } from 'crypto'
import { send2FACodeEmail } from '@/lib/email'
import { TFA_COOKIE, TFA_MAX_AGE_S, signTfaCookie } from '@/lib/tfa'

const MAX_ATTEMPTS = 5

function generateCode(): string {
  return randomInt(100000, 1000000).toString()
}

// ─── Masquer un email (ex: j***e@gmail.com) ───────────────────────────────────
function maskEmail(email: string): string {
  const [local, domain] = email.split('@')
  if (!domain) return email
  if (local.length <= 2) return `***@${domain}`
  return `${local[0]}${'*'.repeat(Math.max(local.length - 2, 1))}${local.slice(-1)}@${domain}`
}

// ─── Initier la 2FA : générer + envoyer le code ───────────────────────────────
export async function initiate2FA(): Promise<{
  success:      boolean
  maskedEmail?: string
  error?:       string
}> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user?.email) return { success: false, error: 'Non authentifié' }

    const adminClient = createAdminClient()
    const code      = generateCode()
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString()

    // Supprimer les anciens codes de cet utilisateur
    await adminClient.from('two_factor_codes').delete().eq('user_id', user.id)

    // Insérer le nouveau code
    const { error: insertErr } = await adminClient.from('two_factor_codes').insert({
      user_id:    user.id,
      code,
      expires_at: expiresAt,
    })
    if (insertErr) throw insertErr

    // Récupérer le nom complet (profil donateur ou admin)
    let fullName = 'Utilisateur'
    const { data: profile } = await supabase
      .from('profiles').select('full_name').eq('id', user.id).single()
    if (profile?.full_name) {
      fullName = profile.full_name
    } else {
      const { data: adminUser } = await adminClient
        .from('admin_users').select('full_name').eq('id', user.id).single()
      if (adminUser?.full_name) fullName = adminUser.full_name
    }

    // Envoyer le code par email
    try {
      await send2FACodeEmail({ toEmail: user.email, fullName, code })
    } catch (emailErr) {
      if (process.env.NODE_ENV === 'development') {
        // En dev, affiche le code dans la console si le SMTP est inaccessible
        console.warn(`[2FA DEV] Code pour ${user.email} : \x1b[1;33m${code}\x1b[0m`)
      } else {
        throw emailErr
      }
    }

    return { success: true, maskedEmail: maskEmail(user.email) }
  } catch (err) {
    console.error('[initiate2FA]', err)
    return { success: false, error: "Erreur lors de l'envoi du code de vérification." }
  }
}

// ─── Vérifier le code saisi par l'utilisateur ─────────────────────────────────
export async function verify2FACode(code: string): Promise<{
  success:     boolean
  redirectTo?: string
  error?:      string
}> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { success: false, error: 'Non authentifié' }

    const adminClient = createAdminClient()
    const now = new Date().toISOString()

    // Dernier code valide (non utilisé, non expiré) de cet utilisateur
    const { data: record } = await adminClient
      .from('two_factor_codes')
      .select('id, code, attempts')
      .eq('user_id', user.id)
      .eq('used',    false)
      .gte('expires_at', now)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (!record) return { success: false, error: 'Code incorrect ou expiré.' }

    // Limite d'essais : sans elle, un code à 6 chiffres peut être deviné en boucle
    if (record.code !== code.trim()) {
      const attempts = (record.attempts ?? 0) + 1
      await adminClient
        .from('two_factor_codes')
        .update({ attempts, used: attempts >= MAX_ATTEMPTS })
        .eq('id', record.id)
      return {
        success: false,
        error: attempts >= MAX_ATTEMPTS
          ? 'Trop de tentatives. Demandez un nouveau code.'
          : 'Code incorrect ou expiré.',
      }
    }

    // Marquer le code comme utilisé
    await adminClient
      .from('two_factor_codes')
      .update({ used: true })
      .eq('id', record.id)

    // Poser le cookie 2FA signé (lié à cet utilisateur, 24 h)
    const cookieStore = await cookies()
    cookieStore.set(TFA_COOKIE, await signTfaCookie(user.id), {
      httpOnly: true,
      secure:   process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge:   TFA_MAX_AGE_S,
      path:     '/',
    })

    // Déterminer la destination (admin ou dashboard)
    const { data: adminData } = await supabase
      .from('admin_users').select('role').eq('id', user.id).single()
    const redirectTo = adminData ? '/admin' : '/dashboard'

    return { success: true, redirectTo }
  } catch (err) {
    console.error('[verify2FACode]', err)
    return { success: false, error: 'Erreur de vérification.' }
  }
}

// ─── Renvoyer un nouveau code ─────────────────────────────────────────────────
export async function resend2FACode(): Promise<{
  success:      boolean
  maskedEmail?: string
  error?:       string
}> {
  return initiate2FA()
}
