import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

/**
 * GET /api/finance-backup?id=<backup_id>
 * Télécharge une sauvegarde des finances au format JSON. Super Admin uniquement
 * (la policy RLS « finance_backups_super_read » le garantit aussi).
 */
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id manquant' }, { status: 400 })

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })

  const { data: admin } = await supabase
    .from('admin_users').select('role').eq('id', user.id).single()
  if (admin?.role !== 'super_admin') {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
  }

  const { data: backup } = await supabase
    .from('finance_backups').select('*').eq('id', id).single()
  if (!backup) return NextResponse.json({ error: 'Sauvegarde introuvable' }, { status: 404 })

  const day = new Date(backup.created_at).toISOString().slice(0, 10)
  return new NextResponse(JSON.stringify(backup, null, 2), {
    headers: {
      'Content-Type':        'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="sauvegarde-finances-j5-${day}.json"`,
      'Cache-Control':       'no-store',
    },
  })
}
