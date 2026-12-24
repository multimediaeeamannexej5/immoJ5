import { createClient } from '@/lib/supabase/server'
import DonationsClient from '@/components/admin/DonationsClient'
import type { DonationRow } from '@/components/admin/DonationsClient'
import AnonymousDonationsSection, { type AnonymousDonationRow } from '@/components/admin/AnonymousDonationsSection'

export const revalidate = 0

export default async function AdminDonationsPage() {
  const supabase = await createClient()

  /* ── Role check ──────────────────────────────────────────────── */
  const { data: { user } } = await supabase.auth.getUser()
  const { data: adminData } = user
    ? await supabase.from('admin_users').select('role').eq('id', user.id).single()
    : { data: null }
  const canValidate = adminData?.role !== 'finance_manager'
  // Validation : Trésorier et Super Admin. Enregistrement : Responsable financier (et Super Admin).
  const canValidateAnonymous =
    adminData?.role === 'super_admin' || adminData?.role === 'treasurer'
  const canRecord =
    adminData?.role === 'super_admin' || adminData?.role === 'finance_manager'

  /* ── Current month bounds ────────────────────────────────────── */
  const now          = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
  const monthLabel   = now.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    .replace(/^./, (c: string) => c.toUpperCase())

  // Finance manager sees all donations (not just current month)
  const isFinance = adminData?.role === 'finance_manager'

  /* ── Query ───────────────────────────────────────────────────── */
  let donationsQuery = supabase
    .from('donations')
    .select('id, amount, type, payment_method, status, proof_url, notes, admin_notes, created_at, profiles(full_name, is_public, affiliation), donation_packs(name)')
    .order('created_at', { ascending: false })

  // Mois en cours + tous les dons encore à traiter (en attente / en retard),
  // pour qu'aucun paiement ancien ne disparaisse de la liste.
  if (!isFinance) {
    donationsQuery = donationsQuery.or(
      `created_at.gte.${startOfMonth},status.in.(pending,overdue)`
    )
  }

  const { data: donations } = await donationsQuery

  /* ── Dons sans compte (lecture seule) ─────────────────────────
   * La policy RLS « allow_admin_select » autorise la lecture aux
   * admins. Affichés en intégralité pour ne manquer aucun paiement.
   * ─────────────────────────────────────────────────────────────── */
  const { data: anonymousDonations } = await supabase
    .from('anonymous_donations')
    .select('id, amount, payment_method, status, proof_url, donor_firstname, donor_name, donor_contact, notes, admin_notes, recorded_by, created_at')
    .order('created_at', { ascending: false })

  return (
    <>
      <DonationsClient
        donations={(donations ?? []) as unknown as DonationRow[]}
        canValidate={canValidate}
        monthLabel={monthLabel}
      />
      <AnonymousDonationsSection
        donations={(anonymousDonations ?? []) as AnonymousDonationRow[]}
        canValidate={canValidateAnonymous}
        canRecord={canRecord}
      />
    </>
  )
}
