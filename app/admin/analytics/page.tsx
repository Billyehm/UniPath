import PageHeader from '@/components/shared/PageHeader'
import { BarChart3, FileCheck2, MessageCircle, Users } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { getDashboardSummary, getSupportTickets } from '@/lib/data/admin'

export default async function AnalyticsPage() {
  await requireAdmin()
  const [summary, tickets] = await Promise.all([getDashboardSummary(), getSupportTickets()])
  const resolved = tickets.filter((ticket) => ticket.status === 'resolved').length
  const resolutionRate = tickets.length ? Math.round((resolved / tickets.length) * 100) : 0
  const values = [{ label: 'Applicants', value: summary.applicantUsers, icon: Users }, { label: 'Documents', value: summary.totalDocuments, icon: FileCheck2 }, { label: 'Support tickets', value: tickets.length, icon: MessageCircle }, { label: 'Resolution rate', value: `${resolutionRate}%`, icon: BarChart3 }]
  const max = Math.max(summary.applicantUsers, summary.totalDocuments, tickets.length, 1)
  return <div className="admin-page"><PageHeader eyebrow="Reporting" title="Analytics" /><section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{values.map(({ label, value, icon: Icon }) => <article key={label} className="card-solid rounded-[20px] p-4 sm:p-5"><Icon className="size-5 text-moss" /><strong className="mt-4 block text-2xl leading-tight font-mono tabular-nums">{value}</strong><p className="text-sm text-muted">{label}</p></article>)}</section><section className="card-solid rounded-[20px] p-4 sm:p-5"><h3 className="text-lg font-bold">Workload comparison</h3><p className="text-sm text-muted">Record volumes.</p><div className="mt-5 space-y-4">{[{ label: 'Applicants', value: summary.applicantUsers }, { label: 'Documents', value: summary.totalDocuments }, { label: 'Tickets', value: tickets.length }, { label: 'Documents to check', value: summary.pendingReviews }].map((item) => <div key={item.label}><div className="mb-2 flex justify-between text-sm"><span>{item.label}</span><strong>{item.value}</strong></div><div className="h-3 overflow-hidden rounded-full bg-soft"><span className="block h-full rounded-full bg-moss" style={{ width: `${Math.max((item.value / max) * 100, item.value ? 5 : 0)}%` }} /></div></div>)}</div></section></div>
}
