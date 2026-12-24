import { getApiUser } from '@/lib/api-auth'
import { normalizeIdentifier } from '@/lib/school-verification'
import { createAdminClient } from '@/lib/supabase/admin'

type Admin = ReturnType<typeof createAdminClient>

/** Verification review is admin-only (support agents do not see ID documents). */
export async function getVerificationReviewer() {
  const { user, staff } = await getApiUser()
  if (!user || !staff) return null
  const admin = createAdminClient()
  const { data } = await admin
    .from('admin_users')
    .select('user_id,roles(name)')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .maybeSingle()
  const roleName = (data?.roles as unknown as { name: string } | null)?.name
  return roleName === 'admin' ? user : null
}

type SubmissionRow = {
  id: string
  school_id: string
  cac_number: string | null
  approval_number: string | null
  waec_centre_number: string | null
  neco_centre_number: string | null
  status: string
}

type SchoolRow = {
  id: string
  name: string
  contact_phone: string | null
  address: string | null
  city: string | null
  verification_status?: string | null
}

const IDENTIFIER_FIELDS: Array<{ key: keyof SubmissionRow; label: string }> = [
  { key: 'cac_number', label: 'CAC number' },
  { key: 'approval_number', label: 'approval number' },
  { key: 'waec_centre_number', label: 'WAEC centre number' },
  { key: 'neco_centre_number', label: 'NECO centre number' },
]

/**
 * Warnings only, never auto-reject: the same identifier, phone or address on
 * another school can be a borrowed document or a genuine second campus.
 */
export function duplicateWarnings(
  school: SchoolRow,
  submission: SubmissionRow | null,
  allSchools: SchoolRow[],
  allSubmissions: SubmissionRow[],
): string[] {
  const warnings: string[] = []
  const schoolName = (id: string) => allSchools.find((item) => item.id === id)?.name ?? 'another school'

  if (submission) {
    for (const { key, label } of IDENTIFIER_FIELDS) {
      const value = normalizeIdentifier(submission[key] as string | null)
      if (!value) continue
      const matches = allSubmissions.filter(
        (other) =>
          other.school_id !== school.id &&
          normalizeIdentifier(other[key] as string | null) === value,
      )
      for (const match of matches) {
        warnings.push(
          `Same ${label} as ${schoolName(match.school_id)} (${match.status.replaceAll('_', ' ')}). Check it is not a borrowed document.`,
        )
      }
    }
  }

  const phone = normalizeIdentifier(school.contact_phone)
  const address = normalizeIdentifier(`${school.address ?? ''} ${school.city ?? ''}`)
  for (const other of allSchools) {
    if (other.id === school.id) continue
    if (phone && normalizeIdentifier(other.contact_phone) === phone) {
      warnings.push(`Same contact phone as ${other.name}. Call the school number to confirm.`)
    }
    if (
      address.length > 8 &&
      normalizeIdentifier(`${other.address ?? ''} ${other.city ?? ''}`) === address
    ) {
      warnings.push(`Same address as ${other.name}. Check whether this is a second campus or a copy.`)
    }
  }
  return [...new Set(warnings)]
}

export async function loadVerificationContext(admin: Admin) {
  const [{ data: schools, error: schoolsError }, { data: submissions, error: submissionsError }] =
    await Promise.all([
      admin
        .from('schools')
        .select('id,name,contact_email,contact_phone,state,address,city,contact_name,school_type,website,verification_status,verification_reviewed_at,verification_review_note,created_at,updated_at')
        .order('updated_at', { ascending: false }),
      admin
        .from('school_verifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500),
    ])
  if (schoolsError) throw schoolsError
  if (submissionsError) throw submissionsError
  return { schools: schools ?? [], submissions: submissions ?? [] }
}
