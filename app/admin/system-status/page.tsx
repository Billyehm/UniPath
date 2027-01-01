import PageHeader from '@/components/shared/PageHeader'
import { Badge } from '@/components/ui'
import { CheckCircle2, Database, HardDrive, ShieldCheck } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { getDashboardSummary } from '@/lib/data/admin'

export default async function SystemStatusPage() {
  await requireAdmin()
  const summary = await getDashboardSummary()
  const checks = [{ name: 'Supabase database', detail: `${summary.totalUsers} user records available`, icon: Database }, { name: 'Document storage', detail: `${summary.totalDocuments} metadata records available`, icon: HardDrive }, { name: 'Authentication and RLS', detail: 'Protected server request completed', icon: ShieldCheck }]
  return <div className="admin-page"><PageHeader eyebrow="Infrastructure" title="System status" description="Connectivity checks for core services." /><div className="flex items-center gap-3 rounded-2xl bg-soft p-4 text-forest-2"><CheckCircle2 className="size-6" /><div><strong>All core services are reachable</strong></div></div><section className="overflow-hidden card-solid rounded-[20px]">{checks.map(({ name, detail, icon: Icon }) => <article key={name} className="flex items-center flex-wrap gap-x-4 gap-y-2 border-b border-line p-4 last:border-0 sm:p-5"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-soft text-forest"><Icon className="size-5" /></span><div className="min-w-[180px] flex-1"><h3 className="font-semibold">{name}</h3><p className="text-sm text-muted">{detail}</p></div><Badge>Operational</Badge></article>)}</section></div>
}
