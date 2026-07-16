'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { sendContactNotificationEmail, sendNewsletterNotificationEmail } from '@/lib/email'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// ── Inscription newsletter (footer) ─────────────────────────────────────────
export async function subscribeNewsletter(
  formData: FormData,
): Promise<{ success?: boolean; error?: string }> {
  const email = String(formData.get('email') || '').trim().toLowerCase()
  if (!EMAIL_RE.test(email)) return { error: 'Adresse email invalide.' }

  try {
    const admin = createAdminClient()
    const { error } = await admin.from('newsletter_subscribers').insert({ email })
    if (error) {
      if (error.code === '23505') return { success: true } // déjà inscrit
      console.error('[newsletter insert]', error)
      return { error: 'Une erreur est survenue. Réessayez.' }
    }
    // Notifier l'église (non bloquant)
    try { await sendNewsletterNotificationEmail({ email }) }
    catch (e) { console.error('[newsletter email]', e) }
    return { success: true }
  } catch (e) {
    console.error('[subscribeNewsletter]', e)
    return { error: 'Une erreur est survenue. Réessayez.' }
  }
}

// ── Message de contact (page contact) ───────────────────────────────────────
export async function sendContactMessage(
  formData: FormData,
): Promise<{ success?: boolean; error?: string }> {
  const name    = String(formData.get('name')    || '').trim() || null
  const email   = String(formData.get('email')   || '').trim() || null
  const subject = String(formData.get('subject') || '').trim() || null
  const message = String(formData.get('message') || '').trim()

  if (message.length < 5)            return { error: 'Merci d\'écrire votre message.' }
  if (message.length > 5000)         return { error: 'Message trop long (max 5000 caractères).' }
  if (email && !EMAIL_RE.test(email)) return { error: 'Adresse email invalide.' }

  try {
    const admin = createAdminClient()
    const { error } = await admin
      .from('contact_messages')
      .insert({ name, email, subject, message })
    if (error) {
      console.error('[contact insert]', error)
      return { error: 'Une erreur est survenue. Réessayez.' }
    }
    // Notifier l'église (non bloquant)
    try {
      await sendContactNotificationEmail({
        name:    name ?? undefined,
        email:   email ?? undefined,
        subject: subject ?? undefined,
        message,
      })
    } catch (e) { console.error('[contact email]', e) }
    return { success: true }
  } catch (e) {
    console.error('[sendContactMessage]', e)
    return { error: 'Une erreur est survenue. Réessayez.' }
  }
}
