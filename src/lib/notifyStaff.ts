import { createAdminClient } from '@/lib/supabase/admin'
import { PAYMENT_METHOD_LABELS } from '@/lib/utils'
import { sendStaffNewPaymentEmail, sendStaffPackChangeEmail } from '@/lib/email'

/** Emails du Super Admin et du Trésorier (ceux qui valident les paiements) */
async function validatorEmails(): Promise<string[]> {
  const admin = createAdminClient()
  const { data: rows } = await admin
    .from('admin_users').select('id').in('role', ['super_admin', 'treasurer'])
  const emails = await Promise.all((rows ?? []).map(async r => {
    const { data } = await admin.auth.admin.getUserById(r.id)
    return data?.user?.email ?? null
  }))
  return emails.filter((e): e is string => !!e)
}

/** Ne bloque jamais l'action du donateur : une erreur d'email est seulement journalisée */
export async function notifyNewPayment(p: {
  source:    'donor' | 'anonymous' | 'finance_manager'
  donorName: string
  amount:    number
  method:    string
  notes?:    string | null
}) {
  try {
    await sendStaffNewPaymentEmail({
      ...p,
      method: PAYMENT_METHOD_LABELS[p.method] ?? p.method,
      to:     await validatorEmails(),
    })
  } catch (err) {
    console.error('[notifyNewPayment]', err)
  }
}

export async function notifyPackChange(p: {
  donorName:     string
  currentPack:   string
  requestedPack: string
  note?:         string | null
}) {
  try {
    await sendStaffPackChangeEmail({ ...p, to: await validatorEmails() })
  } catch (err) {
    console.error('[notifyPackChange]', err)
  }
}
