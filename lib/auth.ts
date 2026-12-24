import { redirect } from 'next/navigation'
import { cache } from 'react'
import type { AppRole } from '@/lib/database.types'
import { createClient } from '@/lib/supabase/server'
import { isSchemaMissingError, metadataSchoolFallback, schoolRowToProfile, SCHOOL_BASIC_COLUMNS, SCHOOL_PROFILE_COLUMNS } from '@/lib/school-profile'

export type AuthenticatedUser = {
  id: string
  email: string
  role: AppRole
  displayName: string
  avatarUrl?: string | null
  isSchool: boolean
  secondaryLabel?: string
  schoolProfileComplete?: boolean
  schoolSchemaNeeded?: boolean
}

export const requireUser = cache(async (): Promise<AuthenticatedUser> => {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const id = data?.claims?.sub
  if (!id) redirect('/auth')

  const [{ data: user, error }, { data: profile }, { data: schoolMember }] = await Promise.all([
    supabase.from('users').select('id,email,role').eq('id', id).single(),
    supabase.from('user_profiles').select('full_name,avatar_path').eq('user_id', id).maybeSingle(),
    supabase.from('school_members').select('school_id,role').eq('user_id', id).maybeSingle(),
  ])
  if (error || !user) redirect('/auth')

  const metadata = (data?.claims?.user_metadata ?? {}) as Record<string, unknown>
  const isSchool = Boolean(schoolMember) || metadata.account_type === 'school'
  const avatarUrl = !isSchool && profile?.avatar_path ? supabase.storage.from('avatars').getPublicUrl(profile.avatar_path).data.publicUrl : null
  if (!isSchool) {
    return { id: user.id, email: user.email, role: user.role, displayName: profile?.full_name || user.email, avatarUrl, isSchool: false }
  }

  const fallback = metadataSchoolFallback(metadata, user.email)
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
  const schoolName = schoolProfile.name.trim()
  const secondaryParts = [schoolProfile.contactName.trim(), schoolProfile.contactEmail.trim() || user.email].filter(Boolean)
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    displayName: schoolName || 'Set up school profile',
    secondaryLabel: secondaryParts.join(' · ') || 'School profile',
    avatarUrl: null,
    isSchool: true,
    schoolProfileComplete: schoolProfile.complete,
    schoolSchemaNeeded: schoolProfile.schemaNeeded,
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

  return { ...user, role: role.name, displayName: adminUser.display_name }
})

export async function requireAdmin() {
  const user = await requireStaff()
  if (user.role !== 'admin') redirect('/admin')
  return user
}
