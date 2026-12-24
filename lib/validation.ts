import { z } from 'zod'

// Optional text fields accept null (for example a form field that is not on
// the page sends null) and treat it as empty instead of failing validation.
const optionalText = (max: number) =>
  z.string().trim().max(max).nullable().optional().transform((value) => value ?? '')

export const createTicketSchema = z.object({
  subject: z.string().trim().min(4).max(160),
  message: z.string().trim().min(1).max(5000),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
})

export const replyToTicketSchema = z.object({
  message: z.string().trim().min(1).max(5000),
  status: z.enum(['open', 'pending', 'resolved']).optional(),
  internal: z.boolean().default(false),
})

export const reviewDocumentSchema = z.object({
  status: z.enum(['approved', 'rejected', 'resubmission_requested']),
  internalNotes: optionalText(3000),
  applicantMessage: optionalText(3000),
})

export const uploadDocumentSchema = z.object({
  documentType: z.string().trim().min(2).max(100),
  file: z.instanceof(File).refine((file) => file.size > 0, 'A file is required').refine(
    (file) => file.size <= 10 * 1024 * 1024,
    'Files must be 10 MB or smaller',
  ).refine(
    (file) => ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(file.type),
    'Only PDF, JPG, PNG and WebP files are supported',
  ),
})

export const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: optionalText(30),
  dateOfBirth: z.union([z.string().date(), z.literal(''), z.null()]).optional().transform((value) => value ?? ''),
  jambRegistrationNumber: optionalText(40),
  stateOfResidence: optionalText(80),
})

export const notificationReadSchema = z.object({ ids: z.array(z.string().uuid()).optional() })
export const notificationPreferencesSchema = z.object({ preferences: z.record(z.string(), z.object({ sms: z.boolean(), email: z.boolean() })) })
export const createUniversityUpdateSchema = z.object({
  title: z.string().trim().min(4).max(160),
  description: z.string().trim().min(1).max(2000),
  category: z.enum(['general', 'important', 'deadline']).default('general'),
  universityId: z.string().trim().min(1).nullable().optional().default(null),
})
export const staffMessageSchema = z.object({ body: z.string().trim().min(1).max(5000), replyToId: z.string().uuid().nullable().optional().default(null) })
export const editStaffMessageSchema = z.object({ body: z.string().trim().min(1).max(5000) })
export const requirementSchema = z.object({
  title: z.string().trim().min(2).max(140),
  subtitle: z.string().trim().min(2).max(500),
  guidance: z.string().trim().max(4000).nullable().optional().default(null),
  submissionType: z.enum(['file', 'text', 'both', 'payment']),
  amountKobo: z.number().int().positive().max(10000000000).nullable().optional().default(null),
}).refine((data) => data.submissionType !== 'payment' || data.amountKobo, {
  message: 'Payment steps need an amount.',
  path: ['amountKobo'],
})
export const requirementTextSchema = z.object({ text: z.string().trim().min(1).max(5000) })

export const guidedProgressSchema = z.object({
  stageId: z.string().trim().min(2).max(80),
  completed: z.boolean(),
  checkedItems: z.array(z.string().trim().min(1).max(160)).max(20).default([]),
})

export const epinVerifySchema = z.object({
  profileCode: z.string().trim().regex(/^\d{10}$/, 'Enter the 10-digit JAMB profile code.'),
  variationCode: z.enum(['utme-no-mock', 'utme-mock']),
})

export const epinPurchaseSchema = epinVerifySchema.extend({
  phone: z.string().trim().regex(/^(?:0|234)[789]\d{9}$/, 'Enter a valid Nigerian phone number.'),
})

export const epinStatusSchema = z.object({
  requestId: z.string().trim().min(12).max(80),
})

export const referralAttachSchema = z.object({
  code: z.string().trim().min(6).max(24),
  phone: optionalText(30),
})

export const referralClaimSchema = z.object({
  rewardId: z.string().uuid(),
  network: z.enum(['mtn', 'airtel', 'glo', 'etisalat']),
  phone: z.string().trim().regex(/^(?:0|234)[789]\d{9}$/, 'Enter a valid Nigerian phone number.'),
})

export const referralStatusSchema = z.object({
  rewardId: z.string().uuid(),
})

export const schoolCreateSchema = z.object({
  name: z.string().trim().min(2).max(160),
  contactEmail: z.string().trim().email().max(160),
  contactPhone: optionalText(30),
  state: optionalText(80),
})

export const schoolStudentsSchema = z.object({
  schoolId: z.string().uuid(),
  students: z.string().trim().min(3).max(20000),
})

export const schoolStudentRemoveSchema = z.object({
  schoolId: z.string().uuid(),
  studentId: z.string().uuid(),
})

export const schoolPaySchema = z.object({
  schoolId: z.string().uuid(),
})

const nigerianPhoneSchema = z.string().trim().transform((value) => {
  const compact = value.replace(/[\s()-]/g, '')
  if (compact.startsWith('+234')) return `0${compact.slice(4)}`
  if (compact.startsWith('234') && compact.length === 13) return `0${compact.slice(3)}`
  return compact
}).refine((value) => /^0[789]\d{9}$/.test(value), 'Enter a valid Nigerian phone number.')

export const schoolProfileSchema = z.object({
  name: z.string().trim().min(2, 'Enter the school name.').max(160),
  address: z.string().trim().min(3, 'Enter the school address.').max(240),
  city: z.string().trim().min(2, 'Enter the city or town.').max(100),
  state: z.string().trim().min(2, 'Choose the state.').max(80),
  contactName: z.string().trim().min(2, 'Enter the contact person.').max(120),
  contactPhone: nigerianPhoneSchema,
  whatsapp: z.union([z.literal(''), nigerianPhoneSchema, z.null()]).optional().transform((value) => value ?? ''),
  schoolType: z.enum(['', 'public', 'private', 'faith', 'community', 'other']).nullable().optional().transform((value) => value ?? ''),
  website: z.string().trim().max(240).nullable().optional().transform((value) => {
    if (!value) return ''
    return /^https?:\/\//i.test(value) ? value : `https://${value}`
  }).refine((value) => {
    if (!value) return true
    try { return Boolean(new URL(value).hostname.includes('.')) } catch { return false }
  }, 'Enter a valid school website.'),
  estimatedFinalYearStudents: z.union([
    z.literal(''),
    z.null(),
    z.number().int().min(0).max(100000),
    z.string().trim().regex(/^\d+$/).transform(Number),
  ]).optional().transform((value) => value === '' || value == null ? null : value),
})

export function zodErrorMessage(error: z.ZodError) {
  const messages = error.issues.map((issue) =>
    /^Invalid input/i.test(issue.message) || /expected .* received/i.test(issue.message)
      ? 'Check the form and try again.'
      : issue.message,
  )
  return [...new Set(messages)].join(', ')
}
