import Link from 'next/link'
import { ArrowRight, CircleAlert, FileCheck2, MessageCircle } from 'lucide-react'
import RequirementsList from '@/components/dashboard/RequirementsList'
import { requireUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { getApplicantDocuments, getApplicantTickets } from '@/lib/data/applicant'
import SharedStatusBadge from '@/components/shared/StatusBadge'
import { getActiveSystemNotice, getRequirements, getSelectableInstitutions } from '@/lib/data/application'
import { formatDate } from '@/lib/format'
import { guidedStages } from '@/lib/guided-journey'
import { createClient } from '@/lib/supabase/server'

export default async function DashboardPage() {
  const user = await requireUser()
  if (user.isSchool) redirect('/dashboard/school')
  const supabase = await createClient()
  const [documents, tickets, requirements, universities, systemNotice, progressResult] = await Promise.all([getApplicantDocuments(user.id), getApplicantTickets(user.id), getRequirements(user.id), getSelectableInstitutions(user.id), getActiveSystemNotice(), supabase.from('guided_step_progress').select('stage_id,completed').eq('user_id', user.id)])
  const doneStages = new Set((progressResult.data ?? []).filter((row) => row.completed).map((row) => row.stage_id))
  const nextStage = guidedStages.find((stage) => !doneStages.has(stage.id))
  const doneCount = guidedStages.filter((stage) => doneStages.has(stage.id)).length
  const completed = requirements.filter((item) => item.status === 'completed').length
  return (
    <div className="page-stack up-home">
      <section className="page-intro"><div><p className="eyebrow-dark">Your UniPath home</p><h2>Welcome back, {user.displayName.split(' ')[0]}.</h2></div></section>

      <section className="adm-card next-step-card">
        <div>
          <span className="card-eyebrow">Your next step</span>
          {nextStage ? <><h2>{nextStage.title}</h2><p className="helper-note">{nextStage.summary}</p></> : <><h2>All Guided Journey stages done</h2><p className="helper-note">Keep checking CAPS and your school page for your admission status.</p></>}
          <div className="progress-track" role="progressbar" aria-label="Guided Journey progress" aria-valuemin={0} aria-valuemax={guidedStages.length} aria-valuenow={doneCount}><span className="progress-fill" style={{ width: `${Math.round((doneCount / guidedStages.length) * 100)}%` }} /></div>
          <p className="helper-note up-stage-count">{doneCount} of {guidedStages.length} Guided Journey stages done</p>
        </div>
        <Link className="adm-button button-lime" href="/dashboard/guided">{nextStage ? 'Continue your Guided Journey' : 'Open Guided Journey'} <ArrowRight /></Link>
      </section>

      <div className="metric-grid">
        <Link className="metric-card" href="/dashboard/documents"><span className="metric-icon"><FileCheck2 /></span><span><strong>{documents.filter((item) => item.review_status === 'approved').length}/{documents.length}</strong><small>Documents checked OK</small></span></Link>
        <Link className="metric-card" href="/dashboard/documents"><span className="metric-icon warning"><CircleAlert /></span><span><strong>{documents.filter((item) => item.review_status === 'resubmission_requested' || item.review_status === 'rejected').length}</strong><small>Documents to check again</small></span></Link>
        <Link className="metric-card" href="/dashboard/messages"><span className="metric-icon"><MessageCircle /></span><span><strong>{tickets.filter((item) => item.status !== 'resolved').length}</strong><small>Open support chats</small></span></Link>
      </div>

      <div className="dashboard-content-grid">
        <div className="page-stack">
          <section className="adm-card"><div className="section-heading"><div><h2>Your checklist</h2><p className="helper-note">Checklist only: {completed} of {requirements.length} done. Your next step above comes from your Guided Journey.</p></div><Link href="/dashboard/requirements">View all <ArrowRight /></Link></div><RequirementsList items={requirements.slice(0, 4)} compact /></section>
          <section className="adm-card"><div className="section-heading"><div><h2>Recent documents</h2></div></div>{documents.length === 0 ? <p className="helper-note up-empty-note">No documents sent for checking yet.</p> : <div className="activity-list">{documents.slice(0, 5).map((item) => <div className="activity-row" key={item.id}><span className="activity-dot" /><div><strong>{item.document_type}</strong><p>{item.original_name}</p></div><SharedStatusBadge value={item.review_status} /><time>{formatDate(item.updated_at)}</time></div>)}</div>}</section>
        </div>
        <aside className="side-stack">
          <section className="adm-card system-card"><div className="system-heading"><span className="system-pulse" /><div><span className="card-eyebrow">Important notice</span><h2>{systemNotice?.title || 'No active notice'}</h2></div></div><p>{systemNotice?.body || 'Confirm fees and deadlines on the official JAMB or school page before you pay.'}</p></section>
          <section className="adm-card selected-card"><div className="section-heading"><div><h2>Your institutions</h2><p>{universities.filter((u) => u.selected).length} of 3 selected</p><p className="helper-note">Choosing a school here is not an application to that school.</p></div><Link href="/dashboard/my-institutions">Manage</Link></div>{universities.filter((u) => u.selected).map((u) => <Link className="mini-university" href={`/dashboard/institutions/${u.id}`} key={u.id}><span>{u.shortName}</span><div><strong>{u.name}</strong><small>{u.location}</small></div><ArrowRight /></Link>)}</section>
        </aside>
      </div>
    </div>
  )
}
