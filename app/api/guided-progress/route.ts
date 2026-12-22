import { NextResponse } from 'next/server'
import { getApiUser } from '@/lib/api-auth'
import { guidedStageIds, guidedStages } from '@/lib/guided-journey'
import { createAdminClient } from '@/lib/supabase/admin'
import { guidedProgressSchema, zodErrorMessage } from '@/lib/validation'

export async function POST(request: Request) {
  const { supabase, user } = await getApiUser()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const parsed = guidedProgressSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: zodErrorMessage(parsed.error) }, { status: 400 })
  if (!guidedStageIds.includes(parsed.data.stageId)) return NextResponse.json({ error: 'Unknown guided stage' }, { status: 400 })

  const { data: previous } = await supabase.from('guided_step_progress')
    .select('completed').eq('user_id', user.id).eq('stage_id', parsed.data.stageId).maybeSingle()

  const { error } = await supabase.from('guided_step_progress').upsert({
    user_id: user.id,
    stage_id: parsed.data.stageId,
    completed: parsed.data.completed,
    checked_items: parsed.data.checkedItems,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id,stage_id' })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  if (parsed.data.completed && !previous?.completed) {
    try {
      const admin = createAdminClient()
      const { data: roster } = await admin.from('school_students')
        .select('school_id,full_name,email').eq('user_id', user.id).neq('status', 'removed').maybeSingle()
      if (roster) {
        const { data: members } = await admin.from('school_members').select('user_id').eq('school_id', roster.school_id)
        const stage = guidedStages.find((item) => item.id === parsed.data.stageId)
        if (members?.length && stage) {
          await admin.from('notifications').insert(members.map((member) => ({
            user_id: member.user_id,
            type: 'milestone',
            title: 'Student milestone completed',
            body: `${roster.full_name || roster.email} completed ${stage.title}.`,
            href: '/dashboard/analysis',
          })))
        }
      }
    } catch {
      // Milestone notification is best-effort; progress is already saved.
    }
  }

  return NextResponse.json({ ok: true })
}
