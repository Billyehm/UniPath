import type { SchoolVerificationStatus } from '@/lib/database.types'

export type { SchoolVerificationStatus }

export const VERIFICATION_BUCKET = 'school-verification'
export const VERIFICATION_MAX_FILE_BYTES = 10 * 1024 * 1024
export const VERIFICATION_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']

export type OwnershipType = 'public' | 'private' | 'faith' | 'community' | 'other'

export const OWNERSHIP_OPTIONS: Array<{ value: OwnershipType; label: string }> = [
  { value: 'public', label: 'Public (government)' },
  { value: 'private', label: 'Private' },
  { value: 'faith', label: 'Faith-based' },
  { value: 'community', label: 'Community' },
  { value: 'other', label: 'Other' },
]

export function isOwnershipType(value: unknown): value is OwnershipType {
  return OWNERSHIP_OPTIONS.some((option) => option.value === value)
}

export type DocumentSlot =
  | 'ministry_approval'
  | 'cac_certificate'
  | 'authorization_letter'
  | 'contact_id'
  | 'supporting_document'

export const DOCUMENT_SLOTS: Array<{
  slot: DocumentSlot
  label: string
  helper: string
  requiredFor: OwnershipType[]
}> = [
  {
    slot: 'ministry_approval',
    label: 'Ministry approval or registration certificate',
    helper:
      'State Ministry of Education, SUBEB or state quality-assurance approval letter, or certificate of registration for this school at this address. Public schools can upload the ministry/SUBEB listing letter or the principal appointment/authorization letter instead.',
    requiredFor: ['public', 'private', 'faith', 'community', 'other'],
  },
  {
    slot: 'cac_certificate',
    label: 'CAC certificate',
    helper:
      'Corporate Affairs Commission certificate. The name and address should match the school, or explain the difference in the note below. CAC alone does not prove a school, so it is checked together with the ministry approval.',
    requiredFor: ['private', 'faith', 'community', 'other'],
  },
  {
    slot: 'authorization_letter',
    label: 'Authorization letter',
    helper:
      'On school letterhead, signed and stamped by the principal or proprietor, authorizing the named contact person, email and phone to manage UniPath for the school.',
    requiredFor: ['public', 'private', 'faith', 'community', 'other'],
  },
  {
    slot: 'contact_id',
    label: 'Contact person ID',
    helper:
      'Government ID of the contact person: NIN slip/card, voter card, driver licence or passport. Upload the document only. Do not type your full NIN anywhere in UniPath.',
    requiredFor: ['public', 'private', 'faith', 'community', 'other'],
  },
  {
    slot: 'supporting_document',
    label: 'Supporting document',
    helper:
      'Optional. For example a NAPPS membership certificate, or anything else that helps prove the school. Only upload address documents like a utility bill if UniPath asks for more information.',
    requiredFor: [],
  },
]

export function requiredSlots(ownershipType: OwnershipType): DocumentSlot[] {
  return DOCUMENT_SLOTS.filter((item) => item.requiredFor.includes(ownershipType)).map((item) => item.slot)
}

export function slotLabel(slot: string) {
  return DOCUMENT_SLOTS.find((item) => item.slot === slot)?.label ?? slot.replaceAll('_', ' ')
}

export type VerificationDocument = {
  slot: DocumentSlot
  path: string
  name: string
  mime: string
  size: number
  uploaded_at: string
}

export function parseDocuments(value: unknown): VerificationDocument[] {
  if (!Array.isArray(value)) return []
  return value.filter(
    (item): item is VerificationDocument =>
      Boolean(item) &&
      typeof item === 'object' &&
      typeof (item as VerificationDocument).slot === 'string' &&
      typeof (item as VerificationDocument).path === 'string',
  )
}

/** Public summary safe to send to the school: no storage paths. */
export function publicDocuments(value: unknown) {
  return parseDocuments(value).map((doc) => ({
    slot: doc.slot,
    label: slotLabel(doc.slot),
    name: doc.name,
    size: doc.size,
    uploadedAt: doc.uploaded_at,
  }))
}

export function isVerificationSchemaMissing(error: unknown) {
  if (!error || typeof error !== 'object') return false
  const record = error as { code?: string; message?: string; details?: string; hint?: string }
  const text = `${record.code || ''} ${record.message || ''} ${record.details || ''} ${record.hint || ''}`.toLowerCase()
  return (
    record.code === '42703' ||
    record.code === '42P01' ||
    record.code === 'PGRST204' ||
    record.code === 'PGRST205' ||
    text.includes('school_verifications') ||
    text.includes('verification_status') ||
    text.includes('bucket not found')
  )
}

export function normalizeIdentifier(value: string | null | undefined) {
  return (value || '').trim().toLowerCase().replace(/[\s-]+/g, '')
}

export const VERIFICATION_STATUS_LABELS: Record<SchoolVerificationStatus, string> = {
  not_submitted: 'Not submitted',
  pending_review: 'Under review',
  approved: 'Approved',
  rejected: 'Rejected',
  needs_more_info: 'More information needed',
}
