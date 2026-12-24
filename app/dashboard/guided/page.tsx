import GuidedJourney from '@/components/dashboard/GuidedJourney'
import { requireUser } from '@/lib/auth'
import { getApplicantDocuments } from '@/lib/data/applicant'
import { createClient } from '@/lib/supabase/server'

export default async function GuidedJourneyPage() {
  const user = await requireUser()
  const supabase = await createClient()
  const [documents, progressResult] = await Promise.all([
    getApplicantDocuments(user.id),
    supabase.from('guided_step_progress').select('stage_id,completed,checked_items').eq('user_id', user.id),
  ])

  const initialProgress = (progressResult.data ?? []).map((row) => ({
    stageId: row.stage_id,
    completed: row.completed,
    checkedItems: Array.isArray(row.checked_items) ? row.checked_items.filter((item): item is string => typeof item === 'string') : [],
  }))
  const proofDocuments = documents.map((document) => ({
    id: document.id,
    documentType: document.document_type,
    originalName: document.original_name,
    status: document.review_status,
  }))

  return (
    <div className="page-stack">
      <section className="page-intro"><div><p className="eyebrow-dark">Guided journey</p><h2>One stage at a time.</h2><p className="helper-note page-helper">Start from the first stage you have not finished. Each stage tells you what happens, where to do it, what to prepare, and what proof to bring back.</p></div></section>
      <GuidedJourney initialProgress={initialProgress} proofDocuments={proofDocuments} />
    </div>
  )
}
