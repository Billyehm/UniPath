import { NextResponse } from 'next/server'
import { getApiUser } from '@/lib/api-auth'
import { guidedStageIds } from '@/lib/guided-journey'
import { guidedProgressSchema, zodErrorMessage } from '@/lib/validation'

export async function POST(request: Request) {
  const { supabase, user } = await getApiUser()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const parsed = guidedProgressSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: zodErrorMessage(parsed.error) }, { status: 400 })
  if (!guidedStageIds.includes(parsed.data.stageId)) return NextResponse.json({ error: 'Unknown guided stage' }, { status: 400 })

  const { error } = await supabase.from('guided_step_progress').upsert({
    user_id: user.id,
    stage_id: parsed.data.stageId,
    completed: parsed.data.completed,
    checked_items: parsed.data.checkedItems,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id,stage_id' })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
