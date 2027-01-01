import PageHeader from '@/components/shared/PageHeader'
import Link from 'next/link'
import { ArrowLeft, Bell, FileCheck2, MessageCircle, ShieldCheck, Users } from 'lucide-react'

const steps = [
  { title: '1. Confirm the applicant account', text: 'Applicants join through Supabase Auth. Their public applicant record is created only after they confirm their email address. Find them in Students or Applications.', icon: Users },
  { title: '2. Open the applicant record', text: 'Click an applicant name from Students, Applications, a document card, or a support conversation. Their record brings their application details, selected universities, and documents sent for checking into one place.', icon: Users },
  { title: '3. Check every document', text: 'Open Check Documents for the full queue, or work from a specific applicant record. Preview the private file, add an internal note for staff, then mark it correct and okay to use, not correct, or ask for a clearer copy. UniPath only checks documents; students do official steps themselves. Add a clear message when the student needs to act.', icon: FileCheck2 },
  { title: '4. Handle support conversations', text: 'Use Support Inbox to read ticket history and reply. Set the next status to open, pending, or resolved so the queue accurately reflects the work left to do.', icon: MessageCircle },
  { title: '5. Publish news', text: 'In News, choose All students for a normal platform-wide announcement. For university news, search for and select the university first—only applicants who selected it will see the post and receive a notification.', icon: Bell },
  { title: '6. Keep access controlled', text: 'Only active admins can publish news and access administration features. Support agents can work in their support workspace. Use Staff to review team access and Audit logs to understand sensitive activity.', icon: ShieldCheck },
]

export default function OperationsGuidePage() {
  return <div className="admin-page"><Link href="/admin/help" className="inline-flex w-fit min-h-9 items-center gap-2 text-sm font-bold text-forest-2"><ArrowLeft className="size-4" />Back to Help & Support</Link><PageHeader eyebrow="Admin documentation" title="How UniPath works" description="Keep applicant records accurate, give clear document feedback, and keep students updated." /><section className="grid gap-4">{steps.map(({ title, text, icon: Icon }) => <article key={title} className="flex gap-4 glass-light rounded-3xl p-4 sm:p-5"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-soft/85 text-forest"><Icon className="size-5" /></span><div><h3 className="font-bold">{title}</h3><p className="mt-1 max-w-3xl text-sm leading-6 text-muted">{text}</p></div></article>)}</section><section className="rounded-3xl border border-white/70 bg-lime shadow-card p-5 sm:p-6"><h3 className="text-lg font-bold">Daily workflow at a glance</h3><p className="mt-2 text-sm leading-6 text-muted">Start with documents waiting to be checked and open tickets. Then check student records that need action, publish any confirmed university or platform news, and use Analytics or System Status to check the overall workload.</p></section></div>
}
