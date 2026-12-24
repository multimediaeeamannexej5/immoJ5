import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import ResetFinances from './ResetFinances'

export const revalidate = 0

export default async function ResetPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')

  const { data: self } = await supabase
    .from('admin_users').select('role').eq('id', user.id).single()
  if (self?.role !== 'super_admin') redirect('/admin')

  const [{ count: withAccount }, { count: withoutAccount }, { count: commitments }, { data: backups }] = await Promise.all([
    supabase.from('donations').select('id', { count: 'exact', head: true }),
    supabase.from('anonymous_donations').select('id', { count: 'exact', head: true }),
    supabase.from('donor_commitments').select('id', { count: 'exact', head: true }),
    supabase.from('finance_backups')
      .select('id, created_at, options, donations, anonymous_donations')
      .order('created_at', { ascending: false })
      .limit(10),
  ])

  const backupRows = (backups ?? []).map(b => ({
    id:         b.id as string,
    created_at: b.created_at as string,
    donations:  Array.isArray(b.donations) ? b.donations.length : 0,
    anonymous:  Array.isArray(b.anonymous_donations) ? b.anonymous_donations.length : 0,
  }))

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[var(--tx-1)]">Réinitialisation des finances</h1>
        <p className="text-[var(--tx-3)] text-sm mt-1">Super Admin uniquement</p>
      </div>
      <ResetFinances
        counts={{ withAccount: withAccount ?? 0, withoutAccount: withoutAccount ?? 0, commitments: commitments ?? 0 }}
        backups={backupRows}
      />
    </div>
  )
}
