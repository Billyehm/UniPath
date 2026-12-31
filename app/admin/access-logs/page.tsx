import PageHeader from '@/components/shared/PageHeader'
import { ShieldCheck } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { formatDateTime } from '@/lib/format'
import { getRecentActivity } from '@/lib/data/admin'

export default async function AccessLogsPage() {
  await requireAdmin()
  const activity = await getRecentActivity(50)
  return <div className="admin-page"><PageHeader eyebrow="Accountability" title="Audit logs" /><section className="overflow-hidden rounded-2xl border border-[#dfe3da] bg-white"><div><div className="hidden grid-cols-[1fr_1fr_1.2fr_190px] gap-4 border-b border-[#dfe3da] bg-[#f7f8f3] md:grid px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#667069]"><span>Team member</span><span>Entity</span><span>Action</span><span>Date</span></div>{activity.map((item) => <div key={item.id} className="grid grid-cols-1 gap-x-4 gap-y-1 border-b border-[#edf0e9] px-4 py-3.5 text-sm last:border-0 sm:px-5 md:grid-cols-[1fr_1fr_1.2fr_190px]"><strong>{item.actorName}</strong><span className="order-last text-[#667069] first-letter:uppercase md:order-none md:block">{item.entityType.replaceAll('_', ' ')}</span><span className="block first-letter:uppercase">{item.action.replaceAll('.', ' ')}</span><time className="text-[#667069]">{formatDateTime(item.createdAt)}</time></div>)}{!activity.length && <p className="py-16 text-center text-sm text-[#667069]">No audit events yet.</p>}</div><div className="flex items-center gap-3 bg-[#eff4ea] p-4 text-sm text-[#31583b]"><ShieldCheck className="size-5" /><span><strong>Database authorization is active.</strong> Sensitive operations are protected by row-level security and logged.</span></div></section></div>
}
