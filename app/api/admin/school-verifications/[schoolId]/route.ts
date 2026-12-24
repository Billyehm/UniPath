import { NextResponse } from 'next/server'
import {
  isOwnershipType,
  isVerificationSchemaMissing,
  parseDocuments,
  slotLabel,
  VERIFICATION_BUCKET,
} from '@/lib/school-verification'
import {
  duplicateWarnings,
  getVerificationReviewer,
  loadVerificationContext,
} from '@/lib/school-verification-server'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ schoolId: string }> },
) {
  const reviewer = await getVerificationReviewer()
  if (!reviewer) return NextResponse.json({ error: 'Admin access required.' }, { status: 403 })
  const { schoolId } = await params
  const admin = createAdminClient()

  try {
    const { schools, submissions } = await loadVerificationContext(admin)
    const school = schools.find((item) => item.id === schoolId)
    if (!school) return NextResponse.json({ error: 'School not found.' }, { status: 404 })
    const history = submissions.filter((item) => item.school_id === schoolId)
    const latest = history[0] ?? null

    const documents = []
    for (const doc of parseDocuments(latest?.documents)) {
      const signed = await admin.storage
        .from(VERIFICATION_BUCKET)
        .createSignedUrl(doc.path, 600)
      documents.push({
        slot: doc.slot,
        label: slotLabel(doc.slot),
        name: doc.name,
        size: doc.size,
        uploadedAt: doc.uploaded_at,
        url: signed.data?.signedUrl ?? null,
      })
    }

    return NextResponse.json({
      school: {
        id: school.id,
        name: school.name,
        address: school.address,
        city: school.city,
        state: school.state,
        contactName: school.contact_name,
        contactEmail: school.contact_email,
        contactPhone: school.contact_phone,
        schoolType: school.school_type,
        website: school.website,
        status: school.verification_status ?? 'not_submitted',
        reviewNote: school.verification_review_note,
        reviewedAt: school.verification_reviewed_at,
      },
      submission: latest
        ? {
            id: latest.id,
            ownershipType: latest.ownership_type,
            approvalNumber: latest.approval_number,
            issuingBody: latest.issuing_body,
            approvalExpiryDate: latest.approval_expiry_date,
            cacNumber: latest.cac_number,
            waecCentreNumber: latest.waec_centre_number,
            necoCentreNumber: latest.neco_centre_number,
            stateSchoolCode: latest.state_school_code,
            nappsId: latest.napps_id,
            notes: latest.notes,
            status: latest.status,
            reviewNote: latest.review_note,
            reviewChecklist: latest.review_checklist,
            submittedAt: latest.created_at,
            reviewedAt: latest.reviewed_at,
            documents,
          }
        : null,
      history: history.map((item) => ({
        id: item.id,
        status: item.status,
        ownershipType: item.ownership_type,
        reviewNote: item.review_note,
        submittedAt: item.created_at,
        reviewedAt: item.reviewed_at,
      })),
      warnings: duplicateWarnings(school, latest, schools, submissions),
    })
  } catch (error) {
    if (isVerificationSchemaMissing(error)) {
      return NextResponse.json(
        { error: 'School verification is waiting for the database update.', schemaNeeded: true },
        { status: 503 },
      )
    }
    return NextResponse.json({ error: 'Unable to load this school verification.' }, { status: 503 })
  }
}

const ACTIONS = {
  approve: 'approved',
  reject: 'rejected',
  needs_more_info: 'needs_more_info',
} as const

export async function POST(
  request: Request,
  { params }: { params: Promise<{ schoolId: string }> },
) {
  const reviewer = await getVerificationReviewer()
  if (!reviewer) return NextResponse.json({ error: 'Admin access required.' }, { status: 403 })
  const { schoolId } = await params
  const admin = createAdminClient()

  const body = await request.json().catch(() => null)
  const action = body?.action as keyof typeof ACTIONS | undefined
  if (!action || !(action in ACTIONS)) {
    return NextResponse.json({ error: 'Choose approve, reject, or request more information.' }, { status: 400 })
  }
  const note = typeof body?.note === 'string' ? body.note.trim().slice(0, 1000) : ''
  const manual = body?.manual === true
  if ((action !== 'approve' || manual) && note.length < 3) {
    return NextResponse.json(
      {
        error:
          action === 'approve'
            ? 'Write how the documents were checked offline before manual approval.'
            : 'Write the reason. The school will see this message.',
      },
      { status: 400 },
    )
  }
  const checklistInput = (body?.checklist ?? {}) as Record<string, unknown>
  const checklist = {
    approvalMatch: checklistInput.approvalMatch === true,
    cacMatch: checklistInput.cacMatch === true,
    authorizationMatch: checklistInput.authorizationMatch === true,
    callbackDone: checklistInput.callbackDone === true,
  }

  try {
    const { data: school, error: schoolError } = await admin
      .from('schools')
      .select('id,name,school_type,verification_status')
      .eq('id', schoolId)
      .maybeSingle()
    if (schoolError) throw schoolError
    if (!school) return NextResponse.json({ error: 'School not found.' }, { status: 404 })

    const { data: latest, error: latestError } = await admin
      .from('school_verifications')
      .select('id,status')
      .eq('school_id', schoolId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (latestError) throw latestError

    const status = ACTIONS[action]
    const now = new Date().toISOString()
    const reviewNote = manual && action === 'approve' ? `Manual approval (documents checked offline): ${note}` : note || null

    if (!latest) {
      if (action !== 'approve' || !manual) {
        return NextResponse.json(
          { error: 'This school has not submitted documents yet. Only manual approval with an offline-check note is possible.' },
          { status: 409 },
        )
      }
      const inserted = await admin.from('school_verifications').insert({
        school_id: schoolId,
        submitted_by: null,
        ownership_type: isOwnershipType(school.school_type) ? school.school_type : 'other',
        notes: 'Manual approval: documents were checked offline by UniPath admin.',
        documents: [],
        status,
        review_note: reviewNote,
        review_checklist: checklist,
        reviewed_by: reviewer.id,
        reviewed_at: now,
      })
      if (inserted.error) throw inserted.error
    } else {
      const updatedSubmission = await admin
        .from('school_verifications')
        .update({
          status,
          review_note: reviewNote,
          review_checklist: checklist,
          reviewed_by: reviewer.id,
          reviewed_at: now,
          updated_at: now,
        })
        .eq('id', latest.id)
      if (updatedSubmission.error) throw updatedSubmission.error
    }

    const updatedSchool = await admin
      .from('schools')
      .update({
        verification_status: status,
        verification_reviewed_at: now,
        verification_review_note: reviewNote,
        updated_at: now,
      })
      .eq('id', schoolId)
    if (updatedSchool.error) throw updatedSchool.error

    return NextResponse.json({ status, reviewNote, reviewedAt: now })
  } catch (error) {
    if (isVerificationSchemaMissing(error)) {
      return NextResponse.json(
        { error: 'School verification is waiting for the database update.', schemaNeeded: true },
        { status: 503 },
      )
    }
    return NextResponse.json({ error: 'Unable to save this review.' }, { status: 503 })
  }
}
