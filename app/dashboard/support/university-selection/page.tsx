import Link from 'next/link'
import { ArrowLeft, BookOpen, School } from 'lucide-react'

export default function UniversitySelectionGuide() {
  return <div className="page-stack narrow-page up-support-guide">
    <Link className="back-link" href="/dashboard/support"><ArrowLeft />Help & Support</Link>
    <section className="adm-card up-guide-card">
      <div className="flex items-start gap-4 up-guide-head">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#e1ede0] text-[#17351f] up-guide-icon"><BookOpen className="size-6" /></span>
        <div>
          <p className="eyebrow-dark">Guidance</p>
          <h2 className="mt-1 text-2xl font-bold up-guide-title">University selection</h2>
        </div>
      </div>
      <div className="guide-body">
        <h3>Choosing your institutions</h3>
        <ol>
          <li>Open <strong>My Institutions</strong> from the sidebar.</li>
          <li>Browse or search the full directory of institutions: universities, polytechnics, and colleges of education.</li>
          <li>Tap an institution to add it to your picks. You can pick up to <strong>three</strong>.</li>
        </ol>
        <h3>Changing your picks</h3>
        <p>Tap the <strong>x</strong> on any pick to remove it, then choose another.</p>
        <h3>Exploring institutions</h3>
        <p>Tap an institution to see its courses, type and location. Check your course is listed before you pick it.</p>
        <h3>What your picks are used for</h3>
        <p>Picking a school here does not apply to it and does not change your JAMB choices. Apply through JAMB and the school official portal.</p>
      </div>
    </section>
  </div>
}
