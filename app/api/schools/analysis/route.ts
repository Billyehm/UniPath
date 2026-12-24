import { NextResponse } from 'next/server'
import { getApiUser } from '@/lib/api-auth'
import { guidedStages } from '@/lib/guided-journey'
import { createAdminClient } from '@/lib/supabase/admin'
import { canUseSchoolAccount } from '@/lib/account-type'
import { schoolProfileGate } from '@/lib/school-profile'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { user } = await getApiUser()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const admin = createAdminClient()
  if (!(await canUseSchoolAccount(admin, user.id))) {
    return NextResponse.json({ error: 'School account required' }, { status: 403 })
  }
  const { data: membership } = await admin.from('school_members').select('school_id').eq('user_id', user.id).maybeSingle()
  if (!membership) return NextResponse.json({ error: 'School account required' }, { status: 403 })
  const gate = await schoolProfileGate(admin, membership.school_id)
  if (gate.blocked) {
    return NextResponse.json(gate.verificationBlocked && !gate.profileBlocked
      ? { error: 'Verify your school before using Analysis. UniPath must approve your school documents first.', setupRequired: true, verificationRequired: true, verificationStatus: gate.verificationStatus, setupUrl: '/dashboard/school/setup?stage=verify' }
      : { error: 'Complete your school profile before using Analysis.', setupRequired: true, setupUrl: '/dashboard/school/setup' }, { status: 403 })
  }

  const { data: roster } = await admin.from('school_students')
    .select('id,email,full_name,user_id,status')
    .eq('school_id', membership.school_id).neq('status', 'removed').order('created_at')
  const students = roster ?? []
  const linkedIds = students.map((s) => s.user_id).filter(Boolean) as string[]

  const [docs, selections, progress] = linkedIds.length ? await Promise.all([
    admin.from('uploaded_documents').select('user_id').in('user_id', linkedIds),
    admin.from('university_selections').select('user_id').in('user_id', linkedIds),
    admin.from('guided_step_progress').select('user_id,stage_id,completed').in('user_id', linkedIds).eq('completed', true),
  ]) : [{ data: [] }, { data: [] }, { data: [] }]

  const docCount = new Map<string, number>()
  for (const row of docs.data ?? []) docCount.set(row.user_id, (docCount.get(row.user_id) ?? 0) + 1)
  const selectionCount = new Map<string, number>()
  for (const row of selections.data ?? []) selectionCount.set(row.user_id, (selectionCount.get(row.user_id) ?? 0) + 1)
  const completedStages = new Map<string, Set<string>>()
  for (const row of progress.data ?? []) {
    if (!completedStages.has(row.user_id)) completedStages.set(row.user_id, new Set())
    completedStages.get(row.user_id)!.add(row.stage_id)
  }

  const total = students.length
  const pct = (count: number) => total ? Math.round((count / total) * 100) : 0
  const milestone = (id: string, label: string, count: number) => ({ id, label, count, total, percent: pct(count) })

  const milestones = [
    milestone('registered', 'Registered on UniPath', students.filter((s) => s.user_id).length),
    milestone('free-pass', 'Free pass active', students.filter((s) => s.status === 'free_pass').length),
    milestone('documents', 'Documents uploaded', students.filter((s) => s.user_id && (docCount.get(s.user_id) ?? 0) > 0).length),
    milestone('institutions', 'Three institutions chosen', students.filter((s) => s.user_id && (selectionCount.get(s.user_id) ?? 0) >= 3).length),
    ...guidedStages.map((stage) => milestone(stage.id, stage.title,
      students.filter((s) => s.user_id && completedStages.get(s.user_id)?.has(stage.id)).length)),
  ]

  const studentRows = students.map((s) => {
    const done = s.user_id ? (completedStages.get(s.user_id)?.size ?? 0) : 0
    return {
      id: s.id,
      name: s.full_name || s.email,
      email: s.email,
      status: s.status,
      documents: s.user_id ? (docCount.get(s.user_id) ?? 0) : 0,
      institutions: s.user_id ? (selectionCount.get(s.user_id) ?? 0) : 0,
      stagesDone: done,
      stagesTotal: guidedStages.length,
      percent: Math.round((done / guidedStages.length) * 100),
    }
  }).sort((a, b) => b.percent - a.percent)

  const overall = total ? Math.round(studentRows.reduce((sum, s) => sum + s.percent, 0) / total) : 0
  return NextResponse.json({ total, overall, milestones, students: studentRows })
}
