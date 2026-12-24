import Link from 'next/link'
import { AlertCircle, ArrowLeft, CheckCircle2, Circle, Clock3, FileWarning } from 'lucide-react'

const statuses = [
  { icon: Circle, name: 'Not started', text: 'You have not submitted anything for this requirement yet. Open it to see what is needed.' },
  { icon: Clock3, name: 'Processing', text: 'Being checked. You do not need to do anything.' },
  { icon: AlertCircle, name: 'Action needed', text: 'Open the requirement, fix what was asked for, and resubmit.' },
  { icon: CheckCircle2, name: 'Completed', text: 'Approved and done.' },
]

export default function RequirementStatusesGuide() {
  return <div className="page-stack narrow-page">
    <Link className="back-link" href="/dashboard/support"><ArrowLeft />Help & Support</Link>
    <section className="adm-card">
      <div className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#e1ede0] text-[#17351f]"><FileWarning className="size-6" /></span>
        <div>
          <p className="eyebrow-dark">Guidance</p>
          <h2 className="mt-1 text-2xl font-bold">Requirement statuses</h2>
        </div>
      </div>
      <div className="guide-body">
        <div className="guide-status-list">
          {statuses.map(({ icon: Icon, name, text }) => (
            <div key={name} className="guide-status-row">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#eff4ea] text-[#17351f]"><Icon className="size-5" /></span>
              <div><strong>{name}</strong><p>{text}</p></div>
            </div>
          ))}
        </div>
        <h3>A note on Action needed</h3>
        <p>Common reasons: blurry upload, wrong document, or missing page. Read the note on the requirement and upload a corrected file.</p>
      </div>
    </section>
  </div>
}
