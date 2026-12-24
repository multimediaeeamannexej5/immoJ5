import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import FaqManager from './FaqManager'
import type { FaqItem } from '@/types'

export const revalidate = 0

export default async function AdminFaqPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')
  const { data: me } = await supabase.from('admin_users').select('role').eq('id', user.id).single()
  if (!me || !['super_admin', 'communication_manager'].includes(me.role)) redirect('/admin')

  const { data: items } = await supabase.from('faq_items').select('*').order('sort_order')
  return <FaqManager items={(items ?? []) as FaqItem[]} />
}
