'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { sendWelcomeEmail } from '@/lib/email'

const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

/**
 * Vérifie le jeton Cloudflare Turnstile côté serveur.
 * Si aucune clé secrète n'est configurée (TURNSTILE_SECRET_KEY absent),
 * la vérification est ignorée pour ne pas bloquer les inscriptions —
 * le honeypot reste actif dans tous les cas.
 */
async function verifyTurnstile(token?: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret) return true          // Turnstile non configuré → on ne bloque pas
  if (!token)  return false

  try {
    const res = await fetch(TURNSTILE_VERIFY_URL, {
      method:  'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body:    new URLSearchParams({ secret, response: token }),
    })
    const data = (await res.json()) as { success?: boolean }
    return data.success === true
  } catch (e) {
    console.error('[turnstile]', e)
    return false
  }
}

export async function registerMember(data: {
  email:           string
  password:        string
  firstName:       string
  lastName:        string
  phone:           string
  affiliation:     string
  turnstileToken?: string
  honeypot?:       string
}) {
  /* ── Anti-robot ────────────────────────────────────────────────────────
   * 1. Honeypot : champ invisible pour l'humain. S'il est rempli → bot.
   * 2. Turnstile : vérification cryptographique côté serveur (si configuré).
   * On renvoie le sentinel « BOT » pour que le client affiche le message
   * traduit (FR/EN).
   * ─────────────────────────────────────────────────────────────────────── */
  if (data.honeypot && data.honeypot.trim() !== '') {
    return { error: 'BOT' }
  }
  if (!(await verifyTurnstile(data.turnstileToken))) {
    return { error: 'BOT' }
  }

  const admin = createAdminClient()

  const firstName = (data.firstName ?? '').trim()
  const lastName  = (data.lastName  ?? '').trim()
  const fullName  = `${firstName} ${lastName}`.trim()

  // Vérifier que l'email n'est pas réservé à un admin
  const { data: isAdmin } = await admin.rpc('email_is_admin', { p_email: data.email })
  if (isAdmin) return { error: 'Cet email est réservé à un compte administrateur.' }

  // Créer le compte avec email auto-confirmé
  const { data: created, error } = await admin.auth.admin.createUser({
    email:         data.email,
    password:      data.password,
    email_confirm: true,
    user_metadata: {
      full_name:   fullName,
      first_name:  firstName || null,
      last_name:   lastName  || null,
      phone:       data.phone       || null,
      affiliation: data.affiliation || null,
    },
  })

  if (error) {
    const msg = error.message.toLowerCase()
    if (msg.includes('already registered') || msg.includes('already exists') || msg.includes('duplicate')) {
      return { error: 'Un compte existe déjà avec cet email. Connectez-vous.' }
    }
    return { error: error.message }
  }

  // Email de bienvenue via Gmail (non bloquant — n'empêche pas la création du compte)
  try {
    await sendWelcomeEmail({ toEmail: data.email, fullName })
  } catch (e) {
    console.error('[register] welcome email failed:', e)
  }

  return { success: true, userId: created.user?.id }
}
