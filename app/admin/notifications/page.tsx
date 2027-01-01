import PageHeader from '@/components/shared/PageHeader'
import { Bell, FileCheck2, MessageSquareText } from 'lucide-react'
import Link from 'next/link'
import { getDashboardSummary } from '@/lib/data/admin'

export default async function AdminNotificationsPage() {
  const summary = await getDashboardSummary()
  const notices = [...(summary.pendingReviews > 0 ? [{ title: `${summary.pendingReviews} documents to check`, text: 'Open the checking queue and confirm each document is correct.', icon: FileCheck2, href: '/admin/documents' }] : []), ...(summary.openTickets > 0 ? [{ title: `${summary.openTickets} support tickets are open`, text: 'Prioritize urgent and high-priority conversations.', icon: MessageSquareText, href: '/admin/support/inbox' }] : [])]
  return <div className="admin-page"><PageHeader eyebrow="Team alerts" title="Notifications" /><section className="space-y-3">{notices.map((notice) => { const Icon = notice.icon; return <Link href={notice.href} key={notice.title} className="flex items-start gap-4 glass-light rounded-3xl p-4 transition hover:border-moss sm:p-5"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-soft/85 text-forest"><Icon className="size-5" /></span><div><h3 className="font-bold">{notice.title}</h3><p className="mt-1 text-sm text-muted">{notice.text}</p></div></Link> })}{!notices.length && <div className="flex items-center gap-3 rounded-3xl border border-dashed border-line bg-white/50 backdrop-blur p-5 text-sm text-muted"><Bell className="size-5" />No operational notifications right now.</div>}</section></div>
}
