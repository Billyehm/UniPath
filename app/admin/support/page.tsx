import PageHeader from '@/components/shared/PageHeader'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, Clock3, Inbox, MessageSquareText } from 'lucide-react'
import { requireStaff } from '@/lib/auth'
import { getSupportTickets } from '@/lib/data/admin'

export default async function SupportOverviewPage() {
  const user = await requireStaff()
  const [tickets, assigned] = await Promise.all([getSupportTickets(), getSupportTickets(user.id)])
  const metrics = [
    { label: 'Open tickets', value: tickets.filter((item) => item.status === 'open').length, icon: Inbox },
    { label: 'Assigned to you', value: assigned.filter((item) => item.status !== 'resolved').length, icon: MessageSquareText },
    { label: 'Waiting', value: tickets.filter((item) => item.status === 'pending').length, icon: Clock3 },
    { label: 'Resolved', value: tickets.filter((item) => item.status === 'resolved').length, icon: CheckCircle2 },
  ]
  return <div className="admin-page"><PageHeader eyebrow="Support overview" title={<>Good to see you, {user.displayName.split(' ')[0]}.</>} /><section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{metrics.map(({ label, value, icon: Icon }) => <article key={label} className="card-solid rounded-[20px] p-4 sm:p-5"><Icon className="size-5 text-moss" /><strong className="mt-4 block text-2xl leading-tight font-mono tabular-nums">{value}</strong><p className="text-sm text-muted">{label}</p></article>)}</section><section className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(260px,.7fr)]"><article className="card-solid rounded-[20px] p-4 sm:p-5"><div className="flex items-center justify-between"><div><h3 className="text-lg font-bold">Recent tickets</h3></div><Link href="/admin/support/inbox" className="flex items-center gap-1 text-sm font-bold text-forest-2">Open inbox <ArrowRight className="size-4" /></Link></div><div className="mt-2 divide-y divide-line">{tickets.slice(0, 6).map((ticket) => <Link href="/admin/support/inbox" key={ticket.id} className="flex items-center justify-between gap-4 py-3.5"><div className="min-w-0"><strong className="text-sm">{ticket.subject}</strong><p className="text-sm text-muted">{ticket.applicantName}</p></div><span className="rounded-full bg-soft px-2.5 py-1 shrink-0 text-xs font-bold capitalize font-mono">{ticket.status}</span></Link>)}</div></article><aside className="self-start admin-forest-card rounded-[20px] p-5 text-white"><p className="font-mono text-xs font-bold uppercase tracking-[.08em] text-lime">Response target</p><strong className="mt-3 block text-3xl font-mono tabular-nums">30m</strong><p className="mt-1 text-sm leading-6 text-white/80">Keep urgent and high-priority conversations moving first.</p><Link href="/admin/support/assigned" className="mt-3 flex min-h-9 items-center gap-2 text-sm font-bold text-lime">View my queue <ArrowRight className="size-4" /></Link></aside></section></div>
}
