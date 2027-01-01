import Link from 'next/link'
import { AlertCircle, ArrowLeft, CheckCircle2, Circle, Clock3, FileWarning } from 'lucide-react'

const statuses = [
  { icon: Circle, name: 'Not checked yet', text: 'You have not sent this document for checking yet. Open it to see what to check.' },
  { icon: Clock3, name: 'Checking', text: 'UniPath is checking the document is correct. You do not need to do anything.' },
  { icon: AlertCircle, name: 'Check this', text: 'Open the item, fix what was asked for, and send a clearer or correct copy.' },
  { icon: CheckCircle2, name: 'Checked OK', text: 'Checked. This looks correct to us and okay to use. The official decision is still JAMB’s or your school’s.' },
]

export default function RequirementStatusesGuide() {
  return <div className="page-stack narrow-page up-support-guide">
    <Link className="back-link" href="/dashboard/support"><ArrowLeft />Help & Support</Link>
    <section className="adm-card up-guide-card">
      <div className="flex items-start gap-4 up-guide-head">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#e1ede0] text-[#17351f] up-guide-icon"><FileWarning className="size-6" /></span>
        <div>
          <p className="eyebrow-dark">Guidance</p>
          <h2 className="mt-1 text-2xl font-bold up-guide-title">Requirement statuses</h2>
        </div>
      </div>
      <div className="guide-body">
        <div className="guide-status-list">
          {statuses.map(({ icon: Icon, name, text }) => (
            <div key={name} className="guide-status-row">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#eff4ea] text-[#17351f] up-guide-status-icon"><Icon className="size-5" /></span>
              <div><strong>{name}</strong><p>{text}</p></div>
            </div>
          ))}
        </div>
        <h3>A note on Check this</h3>
        <p>Common reasons: blurry photo, wrong document, or missing page. Read the note on the item and send a clearer or correct copy.</p>
      </div>
    </section>
  </div>
}
