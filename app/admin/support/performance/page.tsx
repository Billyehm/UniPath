import PageHeader from '@/components/shared/PageHeader'
import { CheckCircle2, Clock3, MessageSquareText } from 'lucide-react'
import { requireStaff } from '@/lib/auth'
import { getSupportTickets } from '@/lib/data/admin'

export default async function SupportPerformancePage() {
  const user = await requireStaff()
  const tickets = await getSupportTickets(user.id)
  const resolved = tickets.filter((item) => item.status === 'resolved').length
  const cards = [{ label: 'Assigned conversations', value: tickets.length, icon: MessageSquareText }, { label: 'Resolved', value: resolved, icon: CheckCircle2 }, { label: 'Currently waiting', value: tickets.filter((item) => item.status === 'pending').length, icon: Clock3 }]
  return <div className="admin-page"><PageHeader eyebrow="Personal performance" title="Your support activity" /><section className="grid grid-cols-1 gap-3 sm:gap-4 sm:grid-cols-3">{cards.map(({ label, value, icon: Icon }) => <article key={label} className="rounded-2xl border border-[#dfe3da] bg-white p-4 sm:p-5"><Icon className="size-5 text-[#54725d]" /><strong className="mt-4 block text-2xl leading-tight">{value}</strong><p className="mt-1 text-sm text-[#667069]">{label}</p></article>)}</section></div>
}
