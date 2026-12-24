import { NextResponse } from 'next/server'
import { isVerificationSchemaMissing, publicDocuments } from '@/lib/school-verification'
import {
  duplicateWarnings,
  getVerificationReviewer,
  loadVerificationContext,
} from '@/lib/school-verification-server'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

const STATUS_ORDER: Record<string, number> = {
  pending_review: 0,
  needs_more_info: 1,
  rejected: 2,
  not_submitted: 3,
  approved: 4,
}

export async function GET(request: Request) {
  const reviewer = await getVerificationReviewer()
  if (!reviewer) return NextResponse.json({ error: 'Admin access required.' }, { status: 403 })
  const admin = createAdminClient()
  const url = new URL(request.url)

  try {
    if (url.searchParams.get('count') === '1') {
      const { count, error } = await admin
        .from('schools')
        .select('id', { count: 'exact', head: true })
        .eq('verification_status', 'pending_review')
      if (error) throw error
      return NextResponse.json({ pendingCount: count ?? 0, schemaNeeded: false })
    }

    const { schools, submissions } = await loadVerificationContext(admin)
    const latestBySchool = new Map<string, (typeof submissions)[number]>()
    for (const submission of submissions) {
      if (!latestBySchool.has(submission.school_id)) latestBySchool.set(submission.school_id, submission)
    }

    const items = schools
      .map((school) => {
        const latest = latestBySchool.get(school.id) ?? null
        return {
          schoolId: school.id,
          name: school.name,
          city: school.city,
          state: school.state,
          address: school.address,
          contactName: school.contact_name,
          contactEmail: school.contact_email,
          contactPhone: school.contact_phone,
          schoolType: school.school_type,
          status: school.verification_status ?? 'not_submitted',
          reviewNote: school.verification_review_note,
          reviewedAt: school.verification_reviewed_at,
          submittedAt: latest?.created_at ?? null,
          ownershipType: latest?.ownership_type ?? school.school_type,
          documentCount: publicDocuments(latest?.documents).length,
          warnings: duplicateWarnings(school, latest, schools, submissions),
          updatedAt: school.updated_at,
        }
      })
      .sort((a, b) => {
        const byStatus = (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9)
        if (byStatus !== 0) return byStatus
        return String(b.submittedAt ?? b.updatedAt).localeCompare(String(a.submittedAt ?? a.updatedAt))
      })

    return NextResponse.json({
      items,
      pendingCount: items.filter((item) => item.status === 'pending_review').length,
      schemaNeeded: false,
    })
  } catch (error) {
    if (isVerificationSchemaMissing(error)) {
      return NextResponse.json({ items: [], pendingCount: 0, schemaNeeded: true })
    }
    return NextResponse.json({ error: 'Unable to load school verifications.' }, { status: 503 })
  }
}
