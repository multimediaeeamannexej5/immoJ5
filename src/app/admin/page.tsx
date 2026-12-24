import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { formatMAD, formatNumber, progressPercent, STATUS_LABELS, STATUS_COLORS } from '@/lib/utils'
import { TrendingUp, Users, Clock, CheckCircle2, XCircle, AlertTriangle, RefreshCw, Bell, UserCheck } from 'lucide-react'

export const revalidate = 30

export default async function AdminDashboard() {
  const supabase = await createClient()

  // Finance manager n'a pas accès au dashboard — redirigé vers ses pages
  const { data: { user } } = await supabase.auth.getUser()
  let role: string | null = null
  if (user) {
    const { data: adminData } = await supabase
      .from('admin_users').select('role').eq('id', user.id).single()
    role = adminData?.role ?? null
    if (role === 'finance_manager') redirect('/admin/donations')
  }
  const isValidator = role === 'super_admin' || role === 'treasurer'

  const [progressRes, statsRes, recentRes, anonPendingRes, packChangesRes, adminIdsRes, profilesRes, commitmentsRes] = await Promise.all([
    supabase.from('project_progress').select('*').limit(1).single(),
    supabase.from('donations').select('status, amount'),
    supabase
      .from('donations')
      .select('*, profiles(full_name), donation_packs(name)')
      .order('created_at', { ascending: false })
      .limit(8),
    supabase.from('anonymous_donations').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('donor_commitments').select('id', { count: 'exact', head: true }).eq('status', 'change_requested'),
    supabase.from('admin_users').select('id'),
    supabase.from('profiles').select('id, created_at'),
    supabase.from('donor_commitments').select('user_id, status'),
  ])

  // ── Aperçu des donateurs inscrits (comptes admin exclus) ─────────────
  const adminIds      = new Set((adminIdsRes.data ?? []).map(a => a.id))
  const donorProfiles = (profilesRes.data ?? []).filter(p => !adminIds.has(p.id))
  const monthStart    = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()
  const newThisMonth  = donorProfiles.filter(p => p.created_at >= monthStart).length
  const withPack      = new Set((commitmentsRes.data ?? []).filter(c => c.status !== 'inactive').map(c => c.user_id)).size
  const anonPending   = anonPendingRes.count ?? 0
  const packChanges   = packChangesRes.count ?? 0

  const progress  = progressRes.data
  const donations = statsRes.data ?? []
  const recent    = recentRes.data ?? []

  const pct       = progress ? progressPercent(progress.total_collected, progress.total_goal) : 0
  const pending   = donations.filter(d => d.status === 'pending').length
  const validated = donations.filter(d => d.status === 'validated').length
  const rejected  = donations.filter(d => d.status === 'rejected').length
  const overdue   = donations.filter(d => d.status === 'overdue').length

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[var(--tx-1)]">Dashboard</h1>
        <p className="text-[var(--tx-3)] text-sm mt-1">Vue d&apos;ensemble du projet Church</p>
      </div>

      {/* À traiter (Super Admin / Trésorier) */}
      {isValidator && (pending + anonPending > 0 || packChanges > 0) && (
        <div className="grid sm:grid-cols-2 gap-4 mb-6">
          {pending + anonPending > 0 && (
            <a href="/admin/donations"
              className="flex items-center gap-3 p-4 rounded-2xl bg-yellow-500/10 border border-yellow-500/30 hover:bg-yellow-500/15 transition-colors">
              <Bell className="w-5 h-5 text-yellow-400 flex-shrink-0" />
              <div>
                <div className="text-yellow-300 font-semibold text-sm">
                  {pending + anonPending} paiement(s) à valider
                </div>
                <div className="text-[var(--tx-3)] text-xs">
                  {pending} avec compte · {anonPending} sans compte ou saisis par l&apos;équipe
                </div>
              </div>
            </a>
          )}
          {packChanges > 0 && (
            <a href="/admin/commitments"
              className="flex items-center gap-3 p-4 rounded-2xl bg-sky-500/10 border border-sky-500/30 hover:bg-sky-500/15 transition-colors">
              <RefreshCw className="w-5 h-5 text-sky-400 flex-shrink-0" />
              <div>
                <div className="text-sky-300 font-semibold text-sm">
                  {packChanges} demande(s) de changement de pack
                </div>
                <div className="text-[var(--tx-3)] text-xs">À approuver ou refuser</div>
              </div>
            </a>
          )}
        </div>
      )}

      {/* Aperçu des donateurs inscrits */}
      <a href="/admin/users"
        className="grid grid-cols-3 gap-4 bg-[var(--bg-card)] border border-[var(--bd)] rounded-2xl p-5 mb-6 hover:border-accent/40 transition-colors">
        <div>
          <Users className="w-5 h-5 text-accent mb-2" />
          <div className="text-2xl font-bold text-[var(--tx-1)]">{donorProfiles.length}</div>
          <div className="text-[var(--tx-4)] text-xs mt-1">Donateurs inscrits</div>
        </div>
        <div>
          <UserCheck className="w-5 h-5 text-emerald-400 mb-2" />
          <div className="text-2xl font-bold text-[var(--tx-1)]">{withPack}</div>
          <div className="text-[var(--tx-4)] text-xs mt-1">Avec un pack en cours</div>
        </div>
        <div>
          <TrendingUp className="w-5 h-5 text-sky-400 mb-2" />
          <div className="text-2xl font-bold text-[var(--tx-1)]">{newThisMonth}</div>
          <div className="text-[var(--tx-4)] text-xs mt-1">Inscrits ce mois-ci</div>
        </div>
      </a>

      {/* Progress card */}
      <div className="bg-[var(--bg-card)] border border-[var(--bd)] rounded-2xl p-6 mb-6">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
          <div>
            <div className="text-3xl font-bold text-[var(--tx-1)]">
              {formatMAD(progress?.total_collected ?? 0)}
            </div>
            <div className="text-[var(--tx-3)] text-sm">collectés sur {formatMAD(progress?.total_goal ?? 2405000)}</div>
          </div>
          <div className="text-right">
            <div className="text-4xl font-bold text-accent">{pct}%</div>
            <div className="text-[var(--tx-3)] text-sm">{formatNumber(progress?.active_donors ?? 0)} donateurs actifs</div>
          </div>
        </div>
        <div className="h-4 bg-[var(--bg-base)] rounded-full border border-[var(--bd)] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-accent to-accent-light"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { icon: Clock,        label: 'En attente',  value: pending,   color: 'text-yellow-400',  bg: 'bg-yellow-500/10 border-yellow-500/20' },
          { icon: CheckCircle2, label: 'Validés',     value: validated, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
          { icon: XCircle,      label: 'Rejetés',     value: rejected,  color: 'text-red-400',     bg: 'bg-red-500/10 border-red-500/20' },
          { icon: AlertTriangle,label: 'En retard',   value: overdue,   color: 'text-orange-400',  bg: 'bg-orange-500/10 border-orange-500/20' },
        ].map(({ icon: Icon, label, value, color, bg }) => (
          <div key={label} className={`rounded-2xl p-5 border ${bg}`}>
            <Icon className={`w-5 h-5 ${color} mb-2`} />
            <div className={`text-2xl font-bold ${color}`}>{value}</div>
            <div className="text-[var(--tx-4)] text-xs mt-1">{label}</div>
          </div>
        ))}
      </div>

      {/* Recent donations */}
      <div className="bg-[var(--bg-card)] border border-[var(--bd)] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--bd)] flex items-center justify-between">
          <h2 className="text-[var(--tx-1)] font-semibold">Dons récents</h2>
          <a href="/admin/donations" className="text-accent text-sm hover:underline">Voir tout →</a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-xs text-[var(--tx-4)] uppercase border-b border-[var(--bd)]">
                <th className="px-5 py-3 text-left">Date</th>
                <th className="px-5 py-3 text-left">Donateur</th>
                <th className="px-5 py-3 text-left">Pack</th>
                <th className="px-5 py-3 text-left">Montant</th>
                <th className="px-5 py-3 text-left">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--bd)]">
              {recent.map(d => (
                <tr key={d.id} className="hover:bg-[var(--bg-hover)] transition-colors">
                  <td className="px-5 py-3 text-[var(--tx-3)] text-sm whitespace-nowrap">
                    {new Date(d.created_at).toLocaleDateString('fr-FR')}
                  </td>
                  <td className="px-5 py-3 text-[var(--tx-2)] text-sm truncate max-w-[140px]">
                    {d.profiles?.full_name ?? 'Anonyme'}
                  </td>
                  <td className="px-5 py-3 text-[var(--tx-3)] text-sm truncate max-w-[120px]">
                    {d.donation_packs?.name ?? '—'}
                  </td>
                  <td className="px-5 py-3 text-accent font-semibold text-sm whitespace-nowrap">
                    {formatMAD(d.amount)}
                  </td>
                  <td className="px-5 py-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${STATUS_COLORS[d.status]}`}>
                      {STATUS_LABELS[d.status]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
