import { NextResponse } from 'next/server'
import { getApiUser } from '@/lib/api-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { schoolCreateSchema, zodErrorMessage } from '@/lib/validation'
import { canUseSchoolAccount } from '@/lib/account-type'
import { fetchSchoolProfileById, schoolProfileGate } from '@/lib/school-profile'

async function schoolSummary(admin: ReturnType<typeof createAdminClient>, userId: string) {
  const { data: memberships, error } = await admin
    .from('school_members')
    .select('school_id,role')
    .eq('user_id', userId)
  if (error) throw error
  if (!memberships?.length) return null

  const schoolId = memberships[0].school_id
  const [{ data: school }, { data: students }, { data: invoices }] = await Promise.all([
    admin.from('schools').select('id,name,contact_email,contact_phone,state,price_per_student_kobo,status,created_at').eq('id', schoolId).single(),
    admin.from('school_students').select('id,email,full_name,user_id,status,created_at').eq('school_id', schoolId).neq('status', 'removed').order('created_at', { ascending: true }),
    admin.from('school_invoices').select('id,reference,student_count,price_per_student_kobo,amount_kobo,status,environment,paid_at,created_at').eq('school_id', schoolId).order('created_at', { ascending: false }).limit(10),
  ])
  const profile = school ? await fetchSchoolProfileById(admin, schoolId, { role: memberships[0].role, canEdit: ['owner', 'admin'].includes(memberships[0].role) }).catch(() => null) : null
  const studentCount = students?.length ?? 0
  const price = school?.price_per_student_kobo ?? 0
  const paidInvoice = invoices?.find((invoice) => invoice.status === 'successful') ?? null
  return {
    school: school && profile ? { ...school, name: profile.name || school.name, address: profile.address, city: profile.city, contact_name: profile.contactName, profile_complete: profile.complete, schema_needed: profile.schemaNeeded } : school,
    profile,
    role: memberships[0].role,
    students: students ?? [],
    invoices: invoices ?? [],
    totals: {
      students: studentCount,
      registered: students?.filter((student) => student.user_id).length ?? 0,
      freePass: students?.filter((student) => student.status === 'free_pass').length ?? 0,
      pricePerStudentKobo: price,
      amountKobo: studentCount * price,
      paid: Boolean(paidInvoice),
    },
  }
}


// Student Dashboard data and school creation stay closed until profile
// setup is complete and verification is approved. Setup itself creates the
// workspace through /api/schools/profile, so this route never creates one.
async function schoolGateBlock(admin: ReturnType<typeof createAdminClient>, userId: string) {
  const { data: membership } = await admin.from('school_members').select('school_id').eq('user_id', userId).maybeSingle()
  if (!membership?.school_id) {
    return NextResponse.json({ error: 'Complete school setup and verification first.', setupRequired: true, verificationRequired: true }, { status: 403 })
  }
  const gate = await schoolProfileGate(admin, membership.school_id)
  if (gate.blocked) {
    return NextResponse.json({
      error: gate.verificationBlocked ? 'Verify your school first. Student Dashboard opens after approval.' : 'Complete your school profile first.',
      setupRequired: gate.profileBlocked,
      verificationRequired: gate.verificationBlocked,
      verificationStatus: gate.verificationStatus,
    }, { status: 403 })
  }
  return null
}

export async function GET() {
  const { user } = await getApiUser()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  try {
    const admin = createAdminClient()
    if (!(await canUseSchoolAccount(admin, user.id))) {
      return NextResponse.json({ error: 'School account required.' }, { status: 403 })
    }
    const blocked = await schoolGateBlock(admin, user.id)
    if (blocked) return blocked
    const summary = await schoolSummary(admin, user.id)
    return NextResponse.json({ summary })
  } catch {
    return NextResponse.json({ error: 'Student Dashboard is not available yet. Try again later.' }, { status: 503 })
  }
}

export async function POST(request: Request) {
  const { user } = await getApiUser()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const parsed = schoolCreateSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: zodErrorMessage(parsed.error) }, { status: 400 })

  const admin = createAdminClient()
  try {
    if (!(await canUseSchoolAccount(admin, user.id))) {
      return NextResponse.json({ error: 'School account required.' }, { status: 403 })
    }
    const blocked = await schoolGateBlock(admin, user.id)
    if (blocked) return blocked
    const existing = await schoolSummary(admin, user.id)
    if (existing) return NextResponse.json({ summary: existing })
    const price = Number(process.env.UNIPATH_SCHOOL_PRICE_PER_STUDENT_KOBO || 100000)
    const { data: school, error } = await admin.from('schools').insert({
      name: parsed.data.name,
      contact_email: parsed.data.contactEmail.toLowerCase(),
      contact_phone: parsed.data.contactPhone || null,
      state: parsed.data.state || null,
      price_per_student_kobo: Number.isFinite(price) && price >= 0 ? Math.round(price) : 100000,
    }).select('id').single()
    if (error) throw error
    const { error: memberError } = await admin.from('school_members').insert({
      school_id: school.id,
      user_id: user.id,
      role: 'owner',
    })
    if (memberError) throw memberError
    return NextResponse.json({ summary: await schoolSummary(admin, user.id) }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Student Dashboard is not available yet. Try again later.' }, { status: 503 })
  }
}
