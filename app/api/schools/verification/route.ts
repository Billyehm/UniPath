import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { canUseSchoolAccount } from '@/lib/account-type'
import { getApiUser } from '@/lib/api-auth'
import { fetchSchoolProfileById } from '@/lib/school-profile'
import {
  DOCUMENT_SLOTS,
  isOwnershipType,
  isVerificationSchemaMissing,
  publicDocuments,
  requiredSlots,
  VERIFICATION_BUCKET,
  VERIFICATION_MAX_FILE_BYTES,
  VERIFICATION_MIME_TYPES,
  type DocumentSlot,
  type VerificationDocument,
} from '@/lib/school-verification'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

type Admin = ReturnType<typeof createAdminClient>

async function schoolContext(admin: Admin, userId: string) {
  const { data: membership } = await admin
    .from('school_members').select('school_id,role').eq('user_id', userId).maybeSingle()
  return membership
}

async function latestSubmission(admin: Admin, schoolId: string) {
  const { data, error } = await admin
    .from('school_verifications')
    .select('*')
    .eq('school_id', schoolId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data
}

function submissionSummary(row: Awaited<ReturnType<typeof latestSubmission>>) {
  if (!row) return null
  return {
    id: row.id,
    ownershipType: row.ownership_type,
    approvalNumber: row.approval_number,
    issuingBody: row.issuing_body,
    approvalExpiryDate: row.approval_expiry_date,
    cacNumber: row.cac_number,
    waecCentreNumber: row.waec_centre_number,
    necoCentreNumber: row.neco_centre_number,
    stateSchoolCode: row.state_school_code,
    nappsId: row.napps_id,
    notes: row.notes,
    documents: publicDocuments(row.documents),
    status: row.status,
    reviewNote: row.review_note,
    submittedAt: row.created_at,
    reviewedAt: row.reviewed_at,
  }
}

export async function GET() {
  const { user } = await getApiUser()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const admin = createAdminClient()
  try {
    if (!(await canUseSchoolAccount(admin, user.id))) {
      return NextResponse.json({ error: 'School account required.' }, { status: 403 })
    }
    const membership = await schoolContext(admin, user.id)
    if (!membership) {
      return NextResponse.json({
        status: 'not_submitted',
        schemaNeeded: false,
        profileComplete: false,
        setupRequired: true,
        canEdit: true,
        school: null,
        submission: null,
        reviewNote: null,
      })
    }
    const profile = await fetchSchoolProfileById(admin, membership.school_id, {
      role: membership.role,
      canEdit: ['owner', 'admin'].includes(membership.role),
    })
    let submission = null
    let schemaNeeded = profile.verificationSchemaNeeded
    if (!schemaNeeded) {
      try {
        submission = submissionSummary(await latestSubmission(admin, membership.school_id))
      } catch (error) {
        if (!isVerificationSchemaMissing(error)) throw error
        schemaNeeded = true
      }
    }
    const { data: schoolRow } = schemaNeeded
      ? { data: null }
      : await admin.from('schools').select('verification_review_note').eq('id', membership.school_id).maybeSingle()
    return NextResponse.json({
      status: schemaNeeded ? null : profile.verificationStatus ?? 'not_submitted',
      schemaNeeded,
      profileComplete: profile.complete,
      setupRequired: !profile.complete && !profile.schemaNeeded,
      canEdit: profile.canEdit,
      school: {
        id: profile.id,
        name: profile.name,
        address: profile.address,
        city: profile.city,
        state: profile.state,
        contactName: profile.contactName,
        contactEmail: profile.contactEmail,
        contactPhone: profile.contactPhone,
        schoolType: profile.schoolType,
      },
      submission,
      reviewNote: schoolRow?.verification_review_note ?? submission?.reviewNote ?? null,
    })
  } catch {
    return NextResponse.json({ error: 'Unable to load school verification.' }, { status: 503 })
  }
}

function textField(form: FormData, name: string, max = 200) {
  const value = String(form.get(name) ?? '').trim()
  return value ? value.slice(0, max) : null
}

export async function POST(request: Request) {
  const { user } = await getApiUser()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const admin = createAdminClient()
  const uploadedPaths: string[] = []

  try {
    if (!(await canUseSchoolAccount(admin, user.id))) {
      return NextResponse.json({ error: 'School account required.' }, { status: 403 })
    }
    const membership = await schoolContext(admin, user.id)
    if (!membership) {
      return NextResponse.json(
        { error: 'Complete your school profile first, then verify your school.', setupRequired: true, setupUrl: '/dashboard/school/setup' },
        { status: 403 },
      )
    }
    if (!['owner', 'admin'].includes(membership.role)) {
      return NextResponse.json({ error: 'Only the school owner or admin can submit verification.' }, { status: 403 })
    }

    const profile = await fetchSchoolProfileById(admin, membership.school_id)
    if (profile.verificationSchemaNeeded) {
      return NextResponse.json(
        { error: 'School verification is waiting for the database update. You will not be locked out before it runs.', schemaNeeded: true },
        { status: 503 },
      )
    }
    if (!profile.complete && !profile.schemaNeeded) {
      return NextResponse.json(
        { error: 'Complete your school profile first, then verify your school.', setupRequired: true, setupUrl: '/dashboard/school/setup' },
        { status: 403 },
      )
    }
    if (profile.verificationStatus === 'approved') {
      return NextResponse.json({ error: 'Your school is already verified.', status: 'approved' }, { status: 409 })
    }
    if (profile.verificationStatus === 'pending_review') {
      return NextResponse.json(
        { error: 'Your documents are already under review. UniPath will update this page after checking them.', status: 'pending_review' },
        { status: 409 },
      )
    }

    const form = await request.formData().catch(() => null)
    if (!form) return NextResponse.json({ error: 'Send the verification form with your documents.' }, { status: 400 })

    const ownershipType = form.get('ownershipType')
    if (!isOwnershipType(ownershipType)) {
      return NextResponse.json({ error: 'Choose the school ownership type.' }, { status: 400 })
    }
    const isPublic = ownershipType === 'public'
    const approvalNumber = textField(form, 'approvalNumber', 120)
    const issuingBody = textField(form, 'issuingBody', 200)
    const approvalExpiryDate = textField(form, 'approvalExpiryDate', 20)
    const cacNumber = textField(form, 'cacNumber', 80)
    if (!issuingBody) {
      return NextResponse.json({ error: 'Enter the body that issued the approval, for example your State Ministry of Education or SUBEB.' }, { status: 400 })
    }
    if (!isPublic && !approvalNumber) {
      return NextResponse.json({ error: 'Enter the approval or registration number on the ministry document.' }, { status: 400 })
    }
    if (!isPublic && !cacNumber) {
      return NextResponse.json({ error: 'Enter the CAC RC or BN number.' }, { status: 400 })
    }
    if (approvalExpiryDate && !/^\d{4}-\d{2}-\d{2}$/.test(approvalExpiryDate)) {
      return NextResponse.json({ error: 'Enter the approval expiry or renewal date as shown on the document.' }, { status: 400 })
    }

    const required = requiredSlots(ownershipType)
    const files = new Map<DocumentSlot, File>()
    for (const { slot, label } of DOCUMENT_SLOTS) {
      const file = form.get(slot)
      if (file instanceof File && file.size > 0) {
        if (!VERIFICATION_MIME_TYPES.includes(file.type)) {
          return NextResponse.json({ error: `${label} must be a PDF, JPG, PNG or WebP file.` }, { status: 400 })
        }
        if (file.size > VERIFICATION_MAX_FILE_BYTES) {
          return NextResponse.json({ error: `${label} is larger than 10MB. Upload a smaller scan or photo.` }, { status: 400 })
        }
        files.set(slot, file)
      } else if (required.includes(slot)) {
        return NextResponse.json({ error: `Upload the ${label.toLowerCase()}.` }, { status: 400 })
      }
    }

    const submissionId = randomUUID()
    const documents: VerificationDocument[] = []
    for (const [slot, file] of files) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-80) || 'document'
      const path = `${membership.school_id}/${submissionId}/${slot}-${safeName}`
      const uploaded = await admin.storage.from(VERIFICATION_BUCKET).upload(path, file, {
        contentType: file.type,
        upsert: false,
      })
      if (uploaded.error) throw uploaded.error
      uploadedPaths.push(path)
      documents.push({
        slot,
        path,
        name: file.name,
        mime: file.type,
        size: file.size,
        uploaded_at: new Date().toISOString(),
      })
    }

    const inserted = await admin.from('school_verifications').insert({
      id: submissionId,
      school_id: membership.school_id,
      submitted_by: user.id,
      ownership_type: ownershipType,
      approval_number: approvalNumber,
      issuing_body: issuingBody,
      approval_expiry_date: approvalExpiryDate,
      cac_number: isPublic ? null : cacNumber,
      waec_centre_number: textField(form, 'waecCentreNumber', 80),
      neco_centre_number: textField(form, 'necoCentreNumber', 80),
      state_school_code: textField(form, 'stateSchoolCode', 80),
      napps_id: textField(form, 'nappsId', 80),
      notes: textField(form, 'notes', 1000),
      documents,
      status: 'pending_review',
    }).select('*').single()
    if (inserted.error) throw inserted.error

    const updated = await admin.from('schools').update({
      verification_status: 'pending_review',
      verification_review_note: null,
      school_type: ownershipType,
      updated_at: new Date().toISOString(),
    }).eq('id', membership.school_id)
    if (updated.error) throw updated.error

    return NextResponse.json({
      status: 'pending_review',
      submission: submissionSummary(inserted.data),
      message: 'Documents submitted. UniPath will review them before your Student Dashboard opens.',
    }, { status: 201 })
  } catch (error) {
    if (uploadedPaths.length) {
      await admin.storage.from(VERIFICATION_BUCKET).remove(uploadedPaths).catch(() => null)
    }
    if (isVerificationSchemaMissing(error)) {
      return NextResponse.json(
        { error: 'School verification is waiting for the database update. You will not be locked out before it runs.', schemaNeeded: true },
        { status: 503 },
      )
    }
    return NextResponse.json({ error: 'Unable to submit school verification. Please try again.' }, { status: 503 })
  }
}
