import { isAccountTypeSchemaMissing } from '@/lib/account-type'
import { createClient } from '@/lib/supabase/server'
import { cache } from 'react'
import { listInstitutions, getInstitutionDetail } from '@/lib/institutions-source'
import type { Institution, Requirement, University, UniversityUpdate } from '@/lib/models'
import { typeLabel } from '@/lib/models'

// Display safety until the check-language migration runs on the live
// database: old requirement copy said "Submit/Upload your document", which
// wrongly implies UniPath processes documents. UniPath only guides the
// student and checks documents sent to it are correct and okay to use, so
// known old phrases are shown in check wording. Deterministic phrases only.
const checkLanguageReplacements: Array<[RegExp, string]> = [
  [/^Upload your JAMB registration number and UTME result slip\.?$/i, 'Check your JAMB registration number and UTME result slip are correct.'],
  [/^Submit WAEC, NECO or NABTEB result\(s\)\./i, 'Check your WAEC, NECO or NABTEB result(s).'],
  [/A maximum of two sittings is accepted, with five credits/i, 'Maximum two sittings, five credits'],
  [/^Provide evidence that your O’Level result has been uploaded directly to your JAMB CAPS profile\.?$/i, 'Check your O’Level result is showing correctly on your JAMB CAPS profile.'],
  [/^Submit a clear recent passport photograph on a red background\.?$/i, 'Check your recent passport photograph on a red background is clear and correct.'],
  [/^Pay the ₦2,000 screening fee through Remita, then upload your completed UNIUYO Screening Exercise Slip\.?$/i, 'Check your screening slip after paying through the official school channel.'],
  [/Upload every result used for your screening application\./i, 'Send every result you will use for checking.'],
  [/Upload a clear JAMB CAPS screenshot or confirmation slip showing the O’Level upload\./i, 'Send a clear JAMB CAPS screenshot or confirmation for checking. The official CAPS upload is done by you or an accredited centre. UniPath only checks the evidence.'],
  [/Upload a clear confirmation document or screenshot containing the contact details you will use for screening updates\./i, 'Send a clear confirmation screenshot for checking, showing the contact details you will use for screening updates.'],
  [/Upload the completed screening exercise slip after payment\. Keep your Remita payment record for your reference\./i, 'Send the completed slip for checking. Keep your payment record for your reference.'],
  [/^Use a clear copy that shows/i, 'Send a clear copy for checking. It should show'],
  [/^Your face must be clearly visible/i, 'Send a copy for checking. Your face must be clearly visible'],
  [/\bresubmission requested\b/gi, 'clearer copy requested'],
  [/\bresubmit\b/gi, 'send a clearer copy'],
  [/^Submit (?:your )?/i, 'Check your '],
  [/^Upload (?:your )?/i, 'Check your '],
  [/\bsubmitted\b/gi, 'sent'],
  [/\bsubmit\b/gi, 'send'],
]

function checkLanguage(value: string): string
function checkLanguage(value: string | null): string | null
function checkLanguage(value: string | null | undefined): string | null | undefined {
  if (!value) return value
  return checkLanguageReplacements.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), value)
}

export const getRequirements = cache(async (userId: string): Promise<Requirement[]> => {
  const supabase = await createClient()
  const [{ data: definitions, error }, { data: states }, { data: documents }] = await Promise.all([
    supabase.from('requirements').select('id,title,description,guidance,accepted_files,submission_type,amount_kobo,updated_at').eq('is_active', true).order('display_order'),
    supabase.from('user_requirements').select('requirement_id,document_id,response_text,status,note,updated_at').eq('user_id', userId),
    supabase.from('uploaded_documents').select('id,document_type,original_name,review_status,updated_at').eq('user_id', userId).order('updated_at', { ascending: false }),
  ])
  if (error) throw error
  const stateMap = new Map((states ?? []).map((state) => [state.requirement_id, state]))
  return (definitions ?? []).map((definition) => {
    const state = stateMap.get(definition.id)
    const document = state?.document_id
      ? (documents ?? []).find((item) => item.id === state.document_id)
      : (documents ?? []).find((item) => item.document_type.toLowerCase() === definition.title.toLowerCase())
    const documentStatus = document?.review_status === 'approved' ? 'completed' : document?.review_status === 'rejected' || document?.review_status === 'resubmission_requested' ? 'action_needed' : document ? 'processing' : null
    return {
      id: definition.id,
      title: definition.title,
      description: checkLanguage(definition.description),
      guidance: checkLanguage(definition.guidance),
      accepted: definition.accepted_files,
      submissionType: definition.submission_type,
      amountKobo: definition.amount_kobo,
      responseText: state?.response_text ?? null,
      status: documentStatus ?? state?.status ?? 'not_started',
      note: checkLanguage(state?.note ?? null),
      updatedAt: state?.updated_at ?? definition.updated_at,
      document: document ? { id: document.id, name: document.original_name, status: document.review_status } : null,
    }
  })
})

export async function getRequirement(userId: string, requirementId: string) {
  const requirement = (await getRequirements(userId)).find((item) => item.id === requirementId) ?? null
  if (!requirement?.document) return requirement
  const supabase = await createClient()
  const { data: document } = await supabase.from('uploaded_documents').select('storage_path').eq('id', requirement.document.id).maybeSingle()
  const { data: signed } = document ? await supabase.storage.from('applicant-documents').createSignedUrl(document.storage_path, 300) : { data: null }
  return { ...requirement, document: { ...requirement.document, previewUrl: signed?.signedUrl ?? null } }
}

export const getUploadedDocuments = cache(async (userId: string) => {
  const supabase = await createClient()
  const { data: documents } = await supabase
    .from('uploaded_documents')
    .select('id,document_type,original_name,review_status,storage_path,updated_at')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
  const items = await Promise.all((documents ?? []).map(async (document) => {
    const { data: signed } = await supabase.storage.from('applicant-documents').createSignedUrl(document.storage_path, 300)
    const status = document.review_status === 'approved' ? 'completed' : document.review_status === 'rejected' || document.review_status === 'resubmission_requested' ? 'action_needed' : 'processing'
    return { id: document.id, title: document.document_type, fileName: document.original_name, status, previewUrl: signed?.signedUrl ?? null, updatedAt: document.updated_at }
  }))
  return items
})

export const getSelectableInstitutions = cache(async (userId: string): Promise<University[]> => {
  const supabase = await createClient()
  const [{ institutions }, { data: selections }] = await Promise.all([
    listInstitutions({ limit: 1000 }),
    supabase.from('university_selections').select('university_id').eq('user_id', userId),
  ])
  const selected = new Set((selections ?? []).map((item) => item.university_id))
  return institutions.map((institution) => ({
    id: institution.id,
    name: institution.name,
    shortName: institution.name.replace(/^The /, '').split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase(),
    location: institution.state,
    description: `${institution.ownership[0].toUpperCase()}${institution.ownership.slice(1)} ${typeLabel(institution.type).toLowerCase()}`,
    programmes: '',
    deadline: null,
    selected: selected.has(institution.id),
    latestUpdate: null,
  }))
})

export const getUniversities = cache(async (userId: string): Promise<University[]> => {
  const supabase = await createClient()
  const [{ data: universities, error }, { data: selections }, { data: updates }] = await Promise.all([
    supabase.from('universities').select('id,name,short_name,location,description,programmes,application_deadline').eq('is_active', true).order('name').range(0, 99),
    supabase.from('university_selections').select('university_id').eq('user_id', userId),
    supabase.from('university_updates').select('university_id,title,published_at').order('published_at', { ascending: false }).limit(100),
  ])
  if (error) throw error
  const selected = new Set((selections ?? []).map((item) => item.university_id))
  return (universities ?? []).map((university) => ({
    id: university.id,
    name: university.name,
    shortName: university.short_name,
    location: university.location,
    description: university.description,
    programmes: university.programmes,
    deadline: university.application_deadline,
    selected: selected.has(university.id),
    latestUpdate: (updates ?? []).find((item) => item.university_id === university.id)?.title ?? null,
  }))
})

export async function getUniversity(userId: string, universityId: string) {
  const [universities, updates] = await Promise.all([getUniversities(userId), getUniversityUpdates(userId)])
  return { university: universities.find((item) => item.id === universityId) ?? null, updates: updates.filter((item) => item.universityId === universityId) }
}

export const getInstitutions = cache(async (): Promise<Institution[]> => {
  const { institutions } = await listInstitutions({ limit: 1000 })
  return institutions
})

export async function getInstitution(institutionId: string): Promise<{ institution: Institution; courseCount: number } | null> {
  return getInstitutionDetail(institutionId)
}

export async function getUniversityUpdates(userId: string): Promise<UniversityUpdate[]> {
  const supabase = await createClient()
  const updatesQuery = supabase.from('university_updates').select('id,university_id,title,description,category,published_at,source_url').order('published_at', { ascending: false }).range(0, 49)
  const [{ data: updates, error }, { data: universities }, { data: selections }] = await Promise.all([
    updatesQuery.then(async (result) => {
      if (!result.error) return result
      // Before the news-polling migration runs, source_url does not exist yet.
      const fallback = await supabase.from('university_updates').select('id,university_id,title,description,category,published_at').order('published_at', { ascending: false }).range(0, 49)
      return { data: (fallback.data ?? []).map((row) => ({ ...row, source_url: null })), error: fallback.error }
    }),
    supabase.from('universities').select('id,name'),
    supabase.from('university_selections').select('university_id').eq('user_id', userId),
  ])
  if (error) throw error
  const universityMap = new Map((universities ?? []).map((item) => [item.id, item.name]))
  const selected = new Set((selections ?? []).map((item) => item.university_id))
  return (updates ?? []).map((update) => ({ id: update.id, universityId: update.university_id, university: update.university_id ? universityMap.get(update.university_id) || 'University' : 'UniPath', title: update.title, description: update.description, category: update.category, publishedAt: update.published_at, sourceUrl: update.source_url ?? null, selected: update.university_id ? selected.has(update.university_id) : true }))
}

export async function getNotifications(userId: string, pageSize = 50) {
  const supabase = await createClient()
  const [{ data: notifications, error }, { data: preferences }] = await Promise.all([
    supabase.from('notifications').select('id,type,title,body,href,created_at,read_at').eq('user_id', userId).order('created_at', { ascending: false }).range(0, pageSize - 1),
    supabase.from('notification_preferences').select('preferences').eq('user_id', userId).maybeSingle(),
  ])
  if (error) throw error
  return { notifications: notifications ?? [], preferences: preferences?.preferences ?? {} }
}

export const getLatestPayment = cache(async (userId: string) => {
  const supabase = await createClient()
  const { data } = await supabase
    .from('payments')
    .select('id,reference,checkout_url,amount_kobo,status,verified_at,created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  return data
})

export const getUnreadNotificationCount = cache(async (userId: string) => {  const supabase = await createClient()
  const { count, error } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .is('read_at', null)
  if (error) throw error
  return count ?? 0
})

export async function getApplicantAccount(userId: string) {
  const supabase = await createClient()
  const [extendedUser, { data: profile }, { data: application }] = await Promise.all([
    supabase.from('users').select('id,email,role,account_type,is_active,created_at,updated_at').eq('id', userId).single(),
    supabase.from('user_profiles').select('user_id,full_name,phone,date_of_birth,application_number,avatar_path,created_at,updated_at').eq('user_id', userId).single(),
    supabase.from('applications').select('id,user_id,jamb_registration_number,state_of_residence,status,payment_status,payment_amount,created_at,updated_at').eq('user_id', userId).maybeSingle(),
  ])
  let user = extendedUser.data
  if (extendedUser.error) {
    if (!isAccountTypeSchemaMissing(extendedUser.error)) throw extendedUser.error
    // Pre-migration fallback: account_type column does not exist yet.
    const basic = await supabase.from('users').select('id,email,role,is_active,created_at,updated_at').eq('id', userId).single()
    if (basic.error) throw basic.error
    user = { ...basic.data, account_type: null }
  }
  if (!user) throw new Error('Account not found.')
  return { user, profile, application }
}

export async function getActiveSystemNotice() {
  const supabase = await createClient()
  const { data } = await supabase.from('system_notices').select('id,title,body,created_at').eq('is_active', true).order('created_at', { ascending: false }).limit(1).maybeSingle()
  return data
}
