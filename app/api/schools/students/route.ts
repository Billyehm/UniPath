import { NextResponse } from 'next/server'
import { getApiUser } from '@/lib/api-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { schoolStudentRemoveSchema, schoolStudentsSchema, zodErrorMessage } from '@/lib/validation'
import { canUseSchoolAccount } from '@/lib/account-type'
import { schoolProfileGate } from '@/lib/school-profile'

async function requireSchoolMember(admin: ReturnType<typeof createAdminClient>, userId: string, schoolId: string) {
  const { data } = await admin.from('school_members').select('role').eq('school_id', schoolId).eq('user_id', userId).maybeSingle()
  return Boolean(data)
}

function parseStudents(input: string) {
  const rows = input.split(/\r?\n|;/).map((row) => row.trim()).filter(Boolean)
  const parsed: Array<{ email: string; fullName: string | null }> = []
  const invalid: string[] = []
  for (const row of rows) {
    const emailMatch = row.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)
    if (!emailMatch) {
      invalid.push(row)
      continue
    }
    const email = emailMatch[0].toLowerCase()
    const fullName = row.replace(emailMatch[0], '').replace(/[,|]/g, ' ').replace(/\s+/g, ' ').trim() || null
    parsed.push({ email, fullName })
  }
  return { parsed: [...new Map(parsed.map((item) => [item.email, item])).values()], invalid }
}

export async function POST(request: Request) {
  const { user } = await getApiUser()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const parsedBody = schoolStudentsSchema.safeParse(await request.json().catch(() => null))
  if (!parsedBody.success) return NextResponse.json({ error: zodErrorMessage(parsedBody.error) }, { status: 400 })

  const admin = createAdminClient()
  try {
    if (!(await canUseSchoolAccount(admin, user.id))) {
      return NextResponse.json({ error: 'School account required.' }, { status: 403 })
    }
    if (!(await requireSchoolMember(admin, user.id, parsedBody.data.schoolId))) {
      return NextResponse.json({ error: 'School access required.' }, { status: 403 })
    }
    const gate = await schoolProfileGate(admin, parsedBody.data.schoolId)
    if (gate.blocked) {
      return NextResponse.json(gate.verificationBlocked && !gate.profileBlocked
        ? { error: 'Verify your school before adding students. UniPath must approve your school documents first.', setupRequired: true, verificationRequired: true, verificationStatus: gate.verificationStatus, setupUrl: '/dashboard/school/setup?stage=verify' }
        : { error: 'Complete your school profile before adding students.', setupRequired: true, setupUrl: '/dashboard/school/setup' }, { status: 403 })
    }
    const { parsed, invalid } = parseStudents(parsedBody.data.students)
    if (!parsed.length) return NextResponse.json({ error: 'No valid student email found.', invalid }, { status: 400 })

    let added = 0
    let skipped = 0
    for (const student of parsed) {
      const { data: existingUser } = await admin.from('users').select('id').eq('email', student.email).maybeSingle()
      const { error } = await admin.from('school_students').insert({
        school_id: parsedBody.data.schoolId,
        email: student.email,
        full_name: student.fullName,
        user_id: existingUser?.id ?? null,
        status: existingUser ? 'registered' : 'invited',
      })
      if (error) skipped += 1
      else added += 1
    }
    return NextResponse.json({ added, skipped, invalid })
  } catch {
    return NextResponse.json({ error: 'School dashboard is not ready yet. Run the school migration in Supabase.' }, { status: 503 })
  }
}

export async function DELETE(request: Request) {
  const { user } = await getApiUser()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const parsed = schoolStudentRemoveSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: zodErrorMessage(parsed.error) }, { status: 400 })

  const admin = createAdminClient()
  try {
    if (!(await canUseSchoolAccount(admin, user.id))) {
      return NextResponse.json({ error: 'School account required.' }, { status: 403 })
    }
    if (!(await requireSchoolMember(admin, user.id, parsed.data.schoolId))) {
      return NextResponse.json({ error: 'School access required.' }, { status: 403 })
    }
    const { data: student } = await admin.from('school_students')
      .select('id,user_id')
      .eq('id', parsed.data.studentId)
      .eq('school_id', parsed.data.schoolId)
      .maybeSingle()
    if (!student) return NextResponse.json({ error: 'Student not found.' }, { status: 404 })
    await admin.from('school_students').update({ status: 'removed', updated_at: new Date().toISOString() }).eq('id', student.id)
    if (student.user_id) {
      await admin.from('student_access').update({ status: 'revoked', updated_at: new Date().toISOString() })
        .eq('user_id', student.user_id).eq('source', 'school').eq('school_id', parsed.data.schoolId)
    }
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'School dashboard is not ready yet. Run the school migration in Supabase.' }, { status: 503 })
  }
}
