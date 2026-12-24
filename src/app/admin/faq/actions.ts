'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export type FaqInput = {
  id?:         string
  questionFr:  string
  answerFr:    string
  linkLabelFr: string
  questionEn:  string
  answerEn:    string
  linkLabelEn: string
  linkUrl:     string
  sortOrder:   number
  isActive:    boolean
}

async function requireEditor() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data: me } = await supabase.from('admin_users').select('role').eq('id', user.id).single()
  return me && ['super_admin', 'communication_manager'].includes(me.role) ? supabase : null
}

export async function saveFaq(input: FaqInput): Promise<{ success?: boolean; error?: string }> {
  const supabase = await requireEditor()
  if (!supabase) return { error: 'Seuls le Super Admin et le Responsable communication peuvent modifier les questions.' }

  const text = (v: string, max: number) => String(v ?? '').trim().slice(0, max) || null
  const questionFr = text(input.questionFr, 200)
  const answerFr   = text(input.answerFr, 1000)
  const linkUrl    = text(input.linkUrl, 500)
  const order      = Number(input.sortOrder)

  if (!questionFr || !answerFr) return { error: 'La question et la réponse en français sont obligatoires.' }
  if (linkUrl && !/^(\/([^/\\]|$)|https:\/\/)/.test(linkUrl)) {
    return { error: 'Le lien doit commencer par / (page du site) ou https://.' }
  }
  if (!Number.isInteger(order) || order < 0 || order > 10_000) return { error: 'Ordre d’affichage invalide.' }

  const row = {
    question_fr:   questionFr,
    answer_fr:     answerFr,
    link_label_fr: text(input.linkLabelFr, 80),
    question_en:   text(input.questionEn, 200),
    answer_en:     text(input.answerEn, 1000),
    link_label_en: text(input.linkLabelEn, 80),
    link_url:      linkUrl,
    sort_order:    order,
    is_active:     !!input.isActive,
    updated_at:    new Date().toISOString(),
  }
  const { data, error } = input.id
    ? await supabase.from('faq_items').update(row).eq('id', input.id).select('id')
    : await supabase.from('faq_items').insert(row).select('id')
  if (error) return { error: error.message }
  if (!data?.length) return { error: 'Question introuvable.' }
  revalidatePath('/admin/faq')
  return { success: true }
}

export async function deleteFaq(id: string): Promise<{ success?: boolean; error?: string }> {
  const supabase = await requireEditor()
  if (!supabase) return { error: 'Accès refusé.' }
  const { error } = await supabase.from('faq_items').delete().eq('id', id)
  if (error) return { error: error.message }
  revalidatePath('/admin/faq')
  return { success: true }
}
