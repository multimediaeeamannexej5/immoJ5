'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export type PackInput = {
  id?:            string
  name:           string
  description:    string
  totalCost:      number
  monthlyAmount:  number
  expectedDonors: number
  sortOrder:      number
  isActive:       boolean
}

/** Crée ou modifie un pack (Super Admin et Trésorier ; la RLS le garantit aussi) */
export async function savePack(input: PackInput): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié.' }
  const { data: me } = await supabase.from('admin_users').select('role').eq('id', user.id).single()
  if (!me || !['super_admin', 'treasurer'].includes(me.role)) {
    return { error: 'Seuls le Super Admin et le Trésorier peuvent modifier les packs.' }
  }

  const name     = String(input.name ?? '').trim().slice(0, 100)
  const total    = Math.round(Number(input.totalCost) * 100) / 100
  const monthly  = Math.round(Number(input.monthlyAmount) * 100) / 100
  const expected = Number(input.expectedDonors)
  const order    = Number(input.sortOrder)

  if (!name)                                         return { error: 'Donnez un nom au pack.' }
  if (!(total > 0) || total > 100_000_000)           return { error: 'Coût total invalide.' }
  if (!(monthly > 0))                                return { error: 'Mensualité invalide.' }
  if (monthly > total)                               return { error: 'La mensualité ne peut pas dépasser le coût total.' }
  if (!Number.isInteger(expected) || expected < 1 || expected > 100_000)
                                                     return { error: 'Nombre de donateurs attendus invalide.' }
  if (!Number.isInteger(order) || order < 0 || order > 10_000)
                                                     return { error: 'Ordre d’affichage invalide.' }
  const objective = total * expected
  if (objective >= 10_000_000_000)                   return { error: 'L’objectif calculé est trop grand.' }

  const row = {
    name,
    description:     String(input.description ?? '').trim().slice(0, 1000) || null,
    total_cost:      total,
    monthly_amount:  monthly,
    expected_donors: expected,
    objective,
    sort_order:      order,
    is_active:       !!input.isActive,
  }

  const { data, error } = input.id
    ? await supabase.from('donation_packs').update(row).eq('id', input.id).select('id')
    : await supabase.from('donation_packs').insert(row).select('id')
  if (error) return { error: error.message }
  if (!data?.length) return { error: 'Pack introuvable.' }

  for (const p of ['/', '/donate', '/dashboard', '/admin/packs', '/admin/commitments']) revalidatePath(p)
  return { success: true }
}
