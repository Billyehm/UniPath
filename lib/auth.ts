import { redirect } from 'next/navigation'
import { cache } from 'react'
import { isAccountType, isAccountTypeSchemaMissing, type AccountType } from '@/lib/account-type'
import type { AppRole } from '@/lib/database.types'
import { createClient } from '@/lib/supabase/server'
import { fetchVerificationState, isSchemaMissingError, metadataSchoolFallback, schoolRowToProfile, SCHOOL_BASIC_COLUMNS, SCHOOL_PROFILE_COLUMNS } from '@/lib/school-profile'

export type AuthenticatedUser = {
  id: string
  email: string
  role: AppRole
  displayName: string
  avatarUrl?: string | null
  isSchool: boolean
  /** Database account kind. Null for staff, or while the chooser is still owed. */
  accountType: AccountType | null
  /** Blank account_type in the database: must pick Student or School first. */
  needsAccountType: boolean
  isStaff: boolean
  staffRole: 'admin' | 'support_agent' | null
  secondaryLabel?: string
  schoolProfileComplete?: boolean
  schoolSchemaNeeded?: boolean
  /** Verification status once the verification migration has run. */
  schoolVerificationStatus?: string | null
  schoolVerificationSchemaNeeded?: boolean
}

export const requireUser = cache(async (): Promise<AuthenticatedUser> => {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const id = data?.claims?.sub
  if (!id) redirect('/auth')

  const metadata = (data?.claims?.user_metadata ?? {}) as Record<string, unknown>
  const claimsEmail = typeof data?.claims?.email === 'string' ? data.claims.email : ''

  const [extendedUser, { data: profile }, { data: schoolMember }, { data: adminUser }] = await Promise.all([
    supabase.from('users').select('id,email,role,account_type').eq('id', id).maybeSingle(),
    supabase.from('user_profiles').select('full_name,avatar_path').eq('user_id', id).maybeSingle(),
    supabase.from('school_members').select('school_id,role').eq('user_id', id).maybeSingle(),
    supabase.from('admin_users').select('user_id,roles(name)').eq('user_id', id).eq('is_active', true).maybeSingle(),
  ])

  // Before the account_type migration runs, the column does not exist yet:
  // fall back to the old metadata/membership detection, never lock anyone out.
  let accountTypeSchemaNeeded = false
  let user: { id: string; email: string; role: AppRole; account_type?: AccountType | null } | null = extendedUser.data
  if (extendedUser.error) {
    if (!isAccountTypeSchemaMissing(extendedUser.error)) redirect('/auth')
    accountTypeSchemaNeeded = true
    const basic = await supabase.from('users').select('id,email,role').eq('id', id).maybeSingle()
    if (basic.error) redirect('/auth')
    user = basic.data
  }

  const staffRoleName = (adminUser?.roles as unknown as { name: string } | null)?.name
  const staffRole: AuthenticatedUser['staffRole'] =
    staffRoleName === 'admin' || user?.role === 'admin'
      ? 'admin'
      : staffRoleName === 'support_agent' || user?.role === 'support_agent'
        ? 'support_agent'
        : null
  const isStaff = Boolean(staffRole)

  // Hand-created auth account with no public.users row yet: treat the kind as
  // blank so the chooser appears (the chooser API creates the row on save).
  const email = user?.email || claimsEmail
  const role: AppRole = user?.role ?? 'applicant'
  const displayName = profile?.full_name || email

  let accountType: AccountType | null = null
  let needsAccountType = false
  if (isStaff) {
    accountType = null
  } else if (accountTypeSchemaNeeded) {
    accountType = schoolMember || metadata.account_type === 'school' ? 'school' : 'student'
  } else if (isAccountType(user?.account_type)) {
    // The database field wins over signup metadata and any old school
    // membership: student -> school enters the school flow, school ->
    // student enters as a student and the school workspace goes dormant.
    accountType = user.account_type
  } else {
    needsAccountType = true
  }

  const isSchool = accountType === 'school'
  const base: AuthenticatedUser = {
    id,
    email,
    role,
    displayName,
    avatarUrl: null,
    isSchool,
    accountType,
    needsAccountType,
    isStaff,
    staffRole,
  }

  if (!isSchool) {
    const avatarUrl = profile?.avatar_path
      ? supabase.storage.from('avatars').getPublicUrl(profile.avatar_path).data.publicUrl
      : null
    return { ...base, avatarUrl }
  }

  const fallback = metadataSchoolFallback(metadata, email)
  let schoolProfile = schoolRowToProfile(null, { ...fallback, role: schoolMember?.role ?? 'owner', canEdit: true })
  if (schoolMember?.school_id) {
    const extended = await supabase.from('schools').select(SCHOOL_PROFILE_COLUMNS).eq('id', schoolMember.school_id).maybeSingle()
    if (!extended.error && extended.data) {
      schoolProfile = schoolRowToProfile(extended.data as Record<string, unknown>, { ...fallback, role: schoolMember.role, canEdit: ['owner', 'admin'].includes(schoolMember.role) })
    } else if (extended.error && isSchemaMissingError(extended.error)) {
      const basic = await supabase.from('schools').select(SCHOOL_BASIC_COLUMNS).eq('id', schoolMember.school_id).maybeSingle()
      schoolProfile = schoolRowToProfile((basic.data ?? null) as Record<string, unknown> | null, { ...fallback, role: schoolMember.role, canEdit: ['owner', 'admin'].includes(schoolMember.role) }, true)
    }
  }
  if (schoolMember?.school_id) {
    const verification = await fetchVerificationState(supabase, schoolMember.school_id)
    schoolProfile.verificationStatus = verification.verificationStatus
    schoolProfile.verificationSchemaNeeded = verification.verificationSchemaNeeded
  } else {
    // No workspace yet: profile setup comes first, verification after it.
    schoolProfile.verificationStatus = 'not_submitted'
    schoolProfile.verificationSchemaNeeded = false
  }
  const schoolName = schoolProfile.name.trim()
  const secondaryParts = [schoolProfile.contactName.trim(), schoolProfile.contactEmail.trim() || email].filter(Boolean)
  return {
    ...base,
    displayName: schoolName || 'Set up school profile',
    secondaryLabel: secondaryParts.join(' · ') || 'School profile',
    avatarUrl: null,
    schoolProfileComplete: schoolProfile.complete,
    schoolSchemaNeeded: schoolProfile.schemaNeeded,
    schoolVerificationStatus: schoolProfile.verificationStatus,
    schoolVerificationSchemaNeeded: schoolProfile.verificationSchemaNeeded,
  }
})

export const requireStaff = cache(async (): Promise<AuthenticatedUser> => {
  const user = await requireUser()
  const supabase = await createClient()
  const { data: adminUser } = await supabase
    .from('admin_users')
    .select('user_id,display_name,role_id')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .maybeSingle()
  if (!adminUser) redirect('/dashboard')

  const { data: role } = await supabase.from('roles').select('name').eq('id', adminUser.role_id).single()
  if (!role || !['admin', 'support_agent'].includes(role.name)) redirect('/dashboard')

  return { ...user, role: role.name, displayName: adminUser.display_name, isStaff: true, staffRole: role.name === 'admin' ? 'admin' : 'support_agent' }
})

export async function requireAdmin() {
  const user = await requireStaff()
  if (user.role !== 'admin') redirect('/admin')
  return user
}
