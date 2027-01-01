import { ArrowRight } from 'lucide-react'
import { requireUser } from '@/lib/auth'
import { getUploadedDocuments } from '@/lib/data/application'
import StatusBadge from '@/components/dashboard/StatusBadge'
import type { RequirementStatus } from '@/lib/database.types'

export default async function DocumentsPage() {
  const user = await requireUser()
  const documents = await getUploadedDocuments(user.id)
  return <div className="page-stack narrow-page up-documents">
    <section className="page-intro">
      <div><p className="eyebrow-dark">My Documents</p><h2>Documents you sent for checking.</h2></div>
    </section>
    <section className="adm-card">
      <div className="section-heading"><div><h2>Sent for checking</h2><p className="helper-note">Send new documents from your checklist or the Guided Journey stage.</p></div></div>
      <div className="requirements-list">{documents.map((document) => <a key={document.id} href={document.previewUrl || '#'} target="_blank" rel="noreferrer" className="requirement-item"><span className="requirement-copy"><strong>{document.title}</strong><span>{document.fileName}</span></span><span className="requirement-meta"><StatusBadge status={document.status as RequirementStatus} /><span className="row-arrow"><ArrowRight /></span></span></a>)}{!documents.length && <div className="up-documents-empty py-14 text-center text-sm text-[#667069]">No documents sent for checking yet. Start with your O’level or A’level result from your checklist.</div>}</div>
    </section>
  </div>
}
