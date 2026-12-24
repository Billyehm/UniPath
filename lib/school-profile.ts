import type { createAdminClient } from '@/lib/supabase/admin'

export type SchoolProfile = {
  id: string | null
  name: string
  address: string
  city: string
  state: string
  contactName: string
  contactEmail: string
  contactPhone: string
  whatsapp: string
  schoolType: string
  website: string
  estimatedFinalYearStudents: number | null
  profileCompletedAt: string | null
  complete: boolean
  schemaNeeded: boolean
  verificationStatus: string | null
  verificationSchemaNeeded: boolean
  role: string | null
  canEdit: boolean
}

export const SCHOOL_PROFILE_COLUMNS = 'id,name,contact_email,contact_phone,state,address,city,contact_name,whatsapp,school_type,website,estimated_final_year_students,profile_completed_at,status,price_per_student_kobo,created_at'
export const SCHOOL_BASIC_COLUMNS = 'id,name,contact_email,contact_phone,state,status,price_per_student_kobo,created_at'

export function normalizeNigerianPhone(value: string) {
  const compact = value.replace(/[\s()-]/g, '')
  if (compact.startsWith('+234')) return `0${compact.slice(4)}`
  if (compact.startsWith('234') && compact.length === 13) return `0${compact.slice(3)}`
  return compact
}

export function isValidNigerianPhone(value: string) {
  return /^0[789]\d{9}$/.test(normalizeNigerianPhone(value || ''))
}

export function isSchoolProfileComplete(profile: Partial<SchoolProfile> | null | undefined) {
  if (!profile) return false
  return Boolean(
    profile.name?.trim() &&
    profile.address?.trim() &&
    profile.city?.trim() &&
    profile.state?.trim() &&
    profile.contactName?.trim() &&
    isValidNigerianPhone(profile.contactPhone || ''),
  )
}

export function isSchemaMissingError(error: unknown) {
  if (!error || typeof error !== 'object') return false
  const record = error as { code?: string; message?: string; details?: string; hint?: string }
  const text = `${record.code || ''} ${record.message || ''} ${record.details || ''} ${record.hint || ''}`.toLowerCase()
  return record.code === '42703' || record.code === 'PGRST204' || text.includes('profile_completed_at') || text.includes('estimated_final_year_students') || (text.includes('column') && text.includes('does not exist')) || text.includes('could not find') && text.includes('column')
}

type SchoolRow = Record<string, unknown> | null

export function schoolRowToProfile(row: SchoolRow, fallback: Partial<SchoolProfile> = {}, schemaNeeded = false): SchoolProfile {
  const profile: SchoolProfile = {
    id: typeof row?.id === 'string' ? row.id : fallback.id ?? null,
    name: String(row?.name || fallback.name || ''),
    address: String(row?.address || fallback.address || ''),
    city: String(row?.city || fallback.city || ''),
    state: String(row?.state || fallback.state || ''),
    contactName: String(row?.contact_name || fallback.contactName || ''),
    contactEmail: String(row?.contact_email || fallback.contactEmail || ''),
    contactPhone: String(row?.contact_phone || fallback.contactPhone || ''),
    whatsapp: String(row?.whatsapp || fallback.whatsapp || ''),
    schoolType: String(row?.school_type || fallback.schoolType || ''),
    website: String(row?.website || fallback.website || ''),
    estimatedFinalYearStudents: typeof row?.estimated_final_year_students === 'number' ? row.estimated_final_year_students : fallback.estimatedFinalYearStudents ?? null,
    profileCompletedAt: typeof row?.profile_completed_at === 'string' ? row.profile_completed_at : fallback.profileCompletedAt ?? null,
    complete: false,
    schemaNeeded,
    verificationStatus: typeof row?.verification_status === 'string' ? row.verification_status : fallback.verificationStatus ?? null,
    verificationSchemaNeeded: fallback.verificationSchemaNeeded ?? false,
    role: fallback.role ?? null,
    canEdit: fallback.canEdit ?? true,
  }
  profile.complete = isSchoolProfileComplete(profile)
  return profile
}

export function metadataSchoolFallback(metadata: Record<string, unknown> | undefined, email: string): Partial<SchoolProfile> {
  return {
    name: typeof metadata?.school_name === 'string' ? metadata.school_name : '',
    contactName: typeof metadata?.full_name === 'string' ? metadata.full_name : '',
    contactEmail: typeof metadata?.school_contact_email === 'string' ? metadata.school_contact_email : email,
    contactPhone: typeof metadata?.school_contact_phone === 'string' ? metadata.school_contact_phone : typeof metadata?.phone === 'string' ? metadata.phone : '',
    state: typeof metadata?.school_state === 'string' ? metadata.school_state : '',
  }
}

type Admin = ReturnType<typeof createAdminClient>

export async function fetchVerificationState(
  client: { from: (table: string) => any },
  schoolId: string,
): Promise<{ verificationStatus: string | null; verificationSchemaNeeded: boolean }> {
  const { data, error } = await client.from('schools').select('verification_status').eq('id', schoolId).maybeSingle()
  if (error) {
    // Before the verification migration runs, never hard-lock a school out.
    return { verificationStatus: null, verificationSchemaNeeded: true }
  }
  return {
    verificationStatus: typeof data?.verification_status === 'string' ? data.verification_status : 'not_submitted',
    verificationSchemaNeeded: false,
  }
}

export async function fetchSchoolProfileById(admin: Admin, schoolId: string, fallback: Partial<SchoolProfile> = {}) {
  const extended = await admin.from('schools').select(SCHOOL_PROFILE_COLUMNS).eq('id', schoolId).maybeSingle()
  let profile: SchoolProfile
  if (!extended.error) {
    profile = schoolRowToProfile(extended.data as SchoolRow, fallback, false)
  } else if (isSchemaMissingError(extended.error)) {
    const basic = await admin.from('schools').select(SCHOOL_BASIC_COLUMNS).eq('id', schoolId).maybeSingle()
    if (basic.error) throw basic.error
    profile = schoolRowToProfile(basic.data as SchoolRow, fallback, true)
  } else {
    throw extended.error
  }
  const verification = await fetchVerificationState(admin, schoolId)
  profile.verificationStatus = verification.verificationStatus
  profile.verificationSchemaNeeded = verification.verificationSchemaNeeded
  return profile
}

export async function getSchoolProfileForUser(admin: Admin, user: { id: string; email: string }, metadata?: Record<string, unknown>, accountType?: string | null) {
  const fallback = metadataSchoolFallback(metadata, user.email)
  const { data: membership, error } = await admin.from('school_members').select('school_id,role').eq('user_id', user.id).maybeSingle()
  if (error) throw error
  if (!membership) {
    // A user converted to 'school' in public.users may have no workspace or
    // school signup metadata yet; the setup form creates it on save.
    if (metadata?.account_type !== 'school' && accountType !== 'school') return null
    const profile = schoolRowToProfile(null, { ...fallback, role: 'owner', canEdit: true })
    return profile
  }
  const canEdit = ['owner', 'admin'].includes(membership.role)
  return fetchSchoolProfileById(admin, membership.school_id, { ...fallback, role: membership.role, canEdit })
}

export async function schoolProfileGate(admin: Admin, schoolId: string) {
  const profile = await fetchSchoolProfileById(admin, schoolId)
  const profileBlocked = !profile.schemaNeeded && !profile.complete
  // Full school use needs BOTH a complete profile and approved verification.
  // Do not lock schools out before either migration has run live.
  const verificationBlocked =
    !profile.verificationSchemaNeeded && profile.verificationStatus !== 'approved'
  return {
    profile,
    schemaNeeded: profile.schemaNeeded,
    complete: profile.complete,
    profileBlocked,
    verificationStatus: profile.verificationStatus,
    verificationSchemaNeeded: profile.verificationSchemaNeeded,
    verificationBlocked,
    blocked: profileBlocked || verificationBlocked,
  }
}
