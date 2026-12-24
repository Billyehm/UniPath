import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { getApiUser } from '@/lib/api-auth'
import { ensureReferralCode } from '@/lib/referrals'
import { createAdminClient } from '@/lib/supabase/admin'
import { schoolPaySchema, zodErrorMessage } from '@/lib/validation'
import { canUseSchoolAccount } from '@/lib/account-type'
import { schoolProfileGate } from '@/lib/school-profile'

export async function POST(request: Request) {
  const { user } = await getApiUser()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const parsed = schoolPaySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: zodErrorMessage(parsed.error) }, { status: 400 })

  if (process.env.UNIPATH_SCHOOL_PAYMENT_LIVE === '1') {
    return NextResponse.json({ error: 'Live school payment is not connected yet.' }, { status: 403 })
  }

  const admin = createAdminClient()
  try {
    if (!(await canUseSchoolAccount(admin, user.id))) {
      return NextResponse.json({ error: 'School account required.' }, { status: 403 })
    }
    const { data: member } = await admin.from('school_members').select('role')
      .eq('school_id', parsed.data.schoolId).eq('user_id', user.id).maybeSingle()
    if (!member) return NextResponse.json({ error: 'School access required.' }, { status: 403 })
    const gate = await schoolProfileGate(admin, parsed.data.schoolId)
    if (gate.blocked) {
      return NextResponse.json(gate.verificationBlocked && !gate.profileBlocked
        ? { error: 'Verify your school before school payment. UniPath must approve your school documents first.', setupRequired: true, verificationRequired: true, verificationStatus: gate.verificationStatus, setupUrl: '/dashboard/school/setup?stage=verify' }
        : { error: 'Complete your school profile before school payment.', setupRequired: true, setupUrl: '/dashboard/school/setup' }, { status: 403 })
    }

    const [{ data: school }, { data: students }] = await Promise.all([
      admin.from('schools').select('id,name,price_per_student_kobo,status').eq('id', parsed.data.schoolId).single(),
      admin.from('school_students').select('id,email,user_id').eq('school_id', parsed.data.schoolId).neq('status', 'removed'),
    ])
    if (!school || school.status !== 'active') return NextResponse.json({ error: 'School is not active.' }, { status: 409 })
    if (!students?.length) return NextResponse.json({ error: 'Add students before payment.' }, { status: 400 })

    const amountKobo = students.length * school.price_per_student_kobo
    const reference = `UNIPATH-SCHOOL-${Date.now()}-${randomBytes(4).toString('hex').toUpperCase()}`
    const now = new Date().toISOString()
    const { data: invoice, error } = await admin.from('school_invoices').insert({
      school_id: school.id,
      reference,
      student_count: students.length,
      price_per_student_kobo: school.price_per_student_kobo,
      amount_kobo: amountKobo,
      status: 'successful',
      environment: 'sandbox',
      provider_response: { simulated: true },
      paid_at: now,
    }).select('id,reference,amount_kobo,student_count,status').single()
    if (error) throw error

    for (const student of students) {
      const userId = student.user_id || (await admin.from('users').select('id').eq('email', student.email).maybeSingle()).data?.id || null
      await admin.from('school_students').update({
        user_id: userId,
        status: userId ? 'free_pass' : 'invited',
        updated_at: now,
      }).eq('id', student.id)
      if (userId) {
        await admin.from('student_access').upsert({
          user_id: userId,
          source: 'school',
          school_id: school.id,
          status: 'active',
          granted_at: now,
          updated_at: now,
        })
        await ensureReferralCode(admin, userId).catch(() => null)
      }
    }

    return NextResponse.json({ invoice, simulated: true })
  } catch {
    return NextResponse.json({ error: 'School dashboard is not ready yet. Run the school migration in Supabase.' }, { status: 503 })
  }
}
