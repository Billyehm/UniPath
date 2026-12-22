import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/database.types'
import { ensureReferralCode } from '@/lib/referrals'

type AdminClient = SupabaseClient<Database>

export type StudentAccess = {
  active: boolean
  source: 'individual' | 'school' | null
  schoolId: string | null
  schoolName: string | null
}

export async function syncStudentAccess(
  admin: AdminClient,
  user: { id: string; email: string },
): Promise<StudentAccess> {
  const email = user.email.trim().toLowerCase()
  const [{ data: existing }, { data: roster }, { data: application }, { data: payment }] = await Promise.all([
    admin.from('student_access').select('source,school_id,status').eq('user_id', user.id).maybeSingle(),
    admin.from('school_students').select('id,school_id,status').eq('email', email).neq('status', 'removed').maybeSingle(),
    admin.from('applications').select('payment_status').eq('user_id', user.id).maybeSingle(),
    admin.from('payments').select('id').eq('user_id', user.id).eq('status', 'successful').limit(1).maybeSingle(),
  ])

  let schoolName: string | null = null
  if (roster) {
    const [{ data: school }, { data: invoice }] = await Promise.all([
      admin.from('schools').select('name,status').eq('id', roster.school_id).maybeSingle(),
      admin.from('school_invoices').select('id').eq('school_id', roster.school_id).eq('status', 'successful').limit(1).maybeSingle(),
    ])
    schoolName = school?.name ?? null
    await admin.from('school_students').update({
      user_id: user.id,
      status: invoice && school?.status === 'active' ? 'free_pass' : 'registered',
      updated_at: new Date().toISOString(),
    }).eq('id', roster.id)

    if (invoice && school?.status === 'active') {
      await admin.from('student_access').upsert({
        user_id: user.id,
        source: 'school',
        school_id: roster.school_id,
        status: 'active',
        granted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      await ensureReferralCode(admin, user.id).catch(() => null)
      return { active: true, source: 'school', schoolId: roster.school_id, schoolName }
    }
  }

  const individuallyPaid = application?.payment_status === 'paid' || Boolean(payment)
  if (individuallyPaid) {
    await admin.from('student_access').upsert({
      user_id: user.id,
      source: 'individual',
      school_id: null,
      status: 'active',
      granted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    await ensureReferralCode(admin, user.id).catch(() => null)
    return { active: true, source: 'individual', schoolId: null, schoolName: null }
  }

  if (existing?.status === 'active' && existing.source === 'school') {
    return { active: false, source: 'school', schoolId: existing.school_id, schoolName }
  }
  return { active: false, source: null, schoolId: roster?.school_id ?? null, schoolName }
}

export async function syncStudentAccessBestEffort(
  admin: AdminClient,
  user: { id: string; email: string },
): Promise<StudentAccess> {
  try {
    return await syncStudentAccess(admin, user)
  } catch {
    return { active: false, source: null, schoolId: null, schoolName: null }
  }
}
