import PageHeader from '@/components/shared/PageHeader'
import { CheckCircle2, Database, HardDrive, ShieldCheck } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { getDashboardSummary } from '@/lib/data/admin'

export default async function SystemStatusPage() {
  await requireAdmin()
  const summary = await getDashboardSummary()
  const checks = [{ name: 'Supabase database', detail: `${summary.totalUsers} user records available`, icon: Database }, { name: 'Document storage', detail: `${summary.totalDocuments} metadata records available`, icon: HardDrive }, { name: 'Authentication and RLS', detail: 'Protected server request completed', icon: ShieldCheck }]
  return <div className="admin-page"><PageHeader eyebrow="Infrastructure" title="System status" description="Connectivity checks for core services." /><div className="flex items-center gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-800"><CheckCircle2 className="size-6" /><div><strong>All core services are reachable</strong></div></div><section className="overflow-hidden rounded-2xl border border-[#dfe3da] bg-white">{checks.map(({ name, detail, icon: Icon }) => <article key={name} className="flex items-center flex-wrap gap-x-4 gap-y-2 border-b border-[#edf0e9] p-4 last:border-0 sm:p-5"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#eff4ea] text-[#17351f]"><Icon className="size-5" /></span><div className="min-w-[180px] flex-1"><h3 className="font-bold">{name}</h3><p className="text-sm text-[#667069]">{detail}</p></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">Operational</span></article>)}</section></div>
}
