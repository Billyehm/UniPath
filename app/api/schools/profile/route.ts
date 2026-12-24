import { NextResponse } from 'next/server'
import { canUseSchoolAccount, getDbAccountType } from '@/lib/account-type'
import { getApiUser } from '@/lib/api-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { schoolProfileSchema, zodErrorMessage } from '@/lib/validation'
import {
  fetchSchoolProfileById,
  getSchoolProfileForUser,
  isSchemaMissingError,
  metadataSchoolFallback,
  schoolRowToProfile,
} from '@/lib/school-profile'

export const dynamic = 'force-dynamic'

async function authContext() {
  const { supabase, user } = await getApiUser()
  if (!user) return { user: null, metadata: undefined }
  const { data } = await supabase.auth.getUser()
  return { user, metadata: data.user?.user_metadata as Record<string, unknown> | undefined }
}

export async function GET() {
  const { user, metadata } = await authContext()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  try {
    const admin = createAdminClient()
    if (!(await canUseSchoolAccount(admin, user.id))) {
      return NextResponse.json({ error: 'School account required.' }, { status: 403 })
    }
    const { accountType } = await getDbAccountType(admin, user.id).catch(() => ({ accountType: null }))
    const profile = await getSchoolProfileForUser(admin, user, metadata, accountType)
    if (!profile) return NextResponse.json({ error: 'School account required.' }, { status: 403 })
    return NextResponse.json({
      profile,
      setupRequired: !profile.complete && !profile.schemaNeeded,
      schemaNeeded: profile.schemaNeeded,
      verificationStatus: profile.verificationStatus,
      verificationSchemaNeeded: profile.verificationSchemaNeeded,
      verificationRequired: !profile.verificationSchemaNeeded && profile.verificationStatus !== 'approved',
    })
  } catch {
    return NextResponse.json({ error: 'Unable to load the school profile.' }, { status: 503 })
  }
}

export async function POST(request: Request) {
  const { user, metadata } = await authContext()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const parsed = schoolProfileSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: zodErrorMessage(parsed.error) }, { status: 400 })

  const admin = createAdminClient()
  const fallback = metadataSchoolFallback(metadata, user.email)
  const now = new Date().toISOString()
  const extendedValues = {
    name: parsed.data.name,
    address: parsed.data.address,
    city: parsed.data.city,
    state: parsed.data.state,
    contact_name: parsed.data.contactName,
    contact_phone: parsed.data.contactPhone,
    whatsapp: parsed.data.whatsapp || null,
    school_type: parsed.data.schoolType || null,
    website: parsed.data.website || null,
    estimated_final_year_students: parsed.data.estimatedFinalYearStudents,
    profile_completed_at: now,
    updated_at: now,
  }
  const basicValues = {
    name: parsed.data.name,
    state: parsed.data.state,
    contact_phone: parsed.data.contactPhone,
    updated_at: now,
  }

  try {
    if (!(await canUseSchoolAccount(admin, user.id))) {
      return NextResponse.json({ error: 'School account required.' }, { status: 403 })
    }
    const { data: membership, error: membershipError } = await admin
      .from('school_members').select('school_id,role').eq('user_id', user.id).maybeSingle()
    if (membershipError) throw membershipError

    if (membership) {
      if (!['owner', 'admin'].includes(membership.role)) {
        return NextResponse.json({ error: 'Only the school owner or admin can edit this profile.' }, { status: 403 })
      }
      const updated = await admin.from('schools').update(extendedValues).eq('id', membership.school_id).select('id').single()
      if (updated.error && isSchemaMissingError(updated.error)) {
        const basic = await admin.from('schools').update(basicValues).eq('id', membership.school_id)
        if (basic.error) throw basic.error
        const profile = await fetchSchoolProfileById(admin, membership.school_id, { ...fallback, ...parsed.data, role: membership.role, canEdit: true })
        return NextResponse.json({ profile, schemaNeeded: true, setupRequired: false, message: 'Basic school details saved. Full profile setup will finish after the school profile migration is run.' })
      }
      if (updated.error) throw updated.error
      const profile = await fetchSchoolProfileById(admin, membership.school_id, { ...fallback, role: membership.role, canEdit: true })
      return NextResponse.json({ profile, setupRequired: false, schemaNeeded: false, verificationStatus: profile.verificationStatus, verificationSchemaNeeded: profile.verificationSchemaNeeded, message: 'School profile complete.' })
    }

    const { accountType } = await getDbAccountType(admin, user.id).catch(() => ({ accountType: null }))
    if (metadata?.account_type !== 'school' && accountType !== 'school') {
      return NextResponse.json({ error: 'School account required.' }, { status: 403 })
    }

    const price = Number(process.env.UNIPATH_SCHOOL_PRICE_PER_STUDENT_KOBO || 100000)
    const insertBase = {
      contact_email: String(fallback.contactEmail || user.email).toLowerCase(),
      price_per_student_kobo: Number.isFinite(price) && price >= 0 ? Math.round(price) : 100000,
    }
    let schoolId: string | null = null
    let schemaNeeded = false
    const inserted = await admin.from('schools').insert({ ...insertBase, ...extendedValues }).select('id').single()
    if (inserted.error && isSchemaMissingError(inserted.error)) {
      schemaNeeded = true
      const basic = await admin.from('schools').insert({ ...insertBase, ...basicValues }).select('id').single()
      if (basic.error) throw basic.error
      schoolId = basic.data.id
    } else if (inserted.error) {
      throw inserted.error
    } else {
      schoolId = inserted.data.id
    }

    const { error: memberError } = await admin.from('school_members').insert({ school_id: schoolId, user_id: user.id, role: 'owner' })
    if (memberError) throw memberError

    const profile = schemaNeeded
      ? schoolRowToProfile({ id: schoolId, ...basicValues, contact_email: insertBase.contact_email }, { ...fallback, ...parsed.data, role: 'owner', canEdit: true }, true)
      : await fetchSchoolProfileById(admin, schoolId, { ...fallback, role: 'owner', canEdit: true })

    return NextResponse.json({
      profile,
      schemaNeeded,
      setupRequired: false,
      message: schemaNeeded
        ? 'Basic school details saved. Full profile setup will finish after the school profile migration is run.'
        : 'School profile complete.',
    }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Unable to save the school profile.' }, { status: 503 })
  }
}
