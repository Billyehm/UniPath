import PageHeader from '@/components/shared/PageHeader'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowRight, Clock3, FileCheck2, FileText, MessageCircle, Users } from 'lucide-react'
import { getDashboardSummary, getRecentActivity } from '@/lib/data/admin'
import { formatDateTime } from '@/lib/format'
import { requireStaff } from '@/lib/auth'

export default async function AdminPage() {
  const user = await requireStaff()
  if (user.role === 'support_agent') redirect('/admin/support')
  const [summary, activity] = await Promise.all([getDashboardSummary(), getRecentActivity()])
  const metrics = [
    { label: 'Total users', value: summary.totalUsers, icon: Users, detail: `${summary.applicantUsers} applicants · ${summary.adminUsers} admins · ${summary.supportUsers} support` },
    { label: 'Total documents', value: summary.totalDocuments, icon: FileText, detail: null },
    { label: 'Documents to check', value: summary.pendingReviews, icon: FileCheck2, detail: null },
    { label: 'Open support tickets', value: summary.openTickets, icon: MessageCircle, detail: null },
  ]
  return <div className="admin-page"><PageHeader eyebrow="Operations overview" title="Everything requiring attention." description="Live counts across operations." />
    <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{metrics.map(({ label, value, icon: Icon, detail }) => <article key={label} className="rounded-2xl border border-[#dfe3da] bg-white p-4 sm:p-5"><span className="grid size-11 place-items-center rounded-xl bg-[#eff4ea] text-[#17351f]"><Icon className="size-5" /></span><strong className="mt-4 block text-2xl leading-tight tracking-tight">{value}</strong><p className="mt-1 text-sm text-[#667069]">{label}</p>{detail && <p className="mt-1 text-xs text-[#667069]">{detail}</p>}</article>)}</section>
    <section className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(260px,.7fr)]"><article className="rounded-2xl border border-[#dfe3da] bg-white p-4 sm:p-6"><div className="flex items-center justify-between"><div><h3 className="text-lg font-bold">Recent activity</h3><p className="text-sm text-[#667069]">Latest audit events.</p></div><Clock3 className="size-5 text-[#64806b]" /></div><div className="mt-3 divide-y divide-[#e5e8e1]">{activity.map((item) => <div key={item.id} className="flex flex-col justify-between gap-x-4 gap-y-1 py-3.5 sm:flex-row sm:items-start"><div><strong className="block text-sm first-letter:uppercase">{item.action.replaceAll('.', ' ')}</strong><p className="mt-1 text-sm text-[#667069]">{item.actorName} · {item.entityType.replaceAll('_', ' ')}</p></div><time className="shrink-0 text-xs text-[#667069]">{formatDateTime(item.createdAt)}</time></div>)}</div></article>
      <aside className="grid grid-cols-1 content-start gap-4 sm:grid-cols-2 lg:grid-cols-1"><Link href="/admin/documents" className="block rounded-2xl bg-[#17351f] p-5 text-white"><FileCheck2 className="size-6 text-[#d8ff63]" /><h3 className="mt-4 text-lg font-bold">Check documents</h3><p className="mt-2 text-sm leading-6 text-white/80">Mark correct, not correct, or ask for a clearer copy.</p><span className="mt-4 flex items-center gap-2 text-sm font-bold text-[#d8ff63]">Open queue <ArrowRight className="size-4" /></span></Link><Link href="/admin/support" className="block rounded-2xl bg-[#d8ff63] p-5 text-[#17351f]"><MessageCircle className="size-6" /><h3 className="mt-4 text-lg font-bold">Support inbox</h3><p className="mt-2 text-sm leading-6 text-[#425246]">Respond to applicants.</p><span className="mt-4 flex items-center gap-2 text-sm font-bold">Open inbox <ArrowRight className="size-4" /></span></Link></aside>
    </section>
  </div>
}
