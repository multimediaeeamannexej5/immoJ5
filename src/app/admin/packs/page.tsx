import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { DonationPack } from '@/types'
import PacksManager from './PacksManager'

export const revalidate = 0

export default async function AdminPacksPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')
  const { data: me } = await supabase.from('admin_users').select('role').eq('id', user.id).single()
  if (!me || !['super_admin', 'treasurer'].includes(me.role)) redirect('/admin')

  const [{ data: packs }, { data: commitments }] = await Promise.all([
    supabase.from('donation_packs').select('*').order('sort_order'),
    supabase.from('donor_commitments').select('pack_id').in('status', ['active', 'change_requested']),
  ])
  const counts: Record<string, number> = {}
  for (const c of commitments ?? []) counts[c.pack_id] = (counts[c.pack_id] ?? 0) + 1

  return <PacksManager packs={(packs ?? []) as DonationPack[]} counts={counts} />
}
