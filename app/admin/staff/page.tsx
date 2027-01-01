import PageHeader from '@/components/shared/PageHeader'
import { Badge, Button } from '@/components/ui'
import { ShieldCheck, UserRoundCog } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { getStaff } from '@/lib/data/admin'

export default async function StaffPage() {
  await requireAdmin()
  const staff = await getStaff()
  return <div className="admin-page"><PageHeader eyebrow="Access control" title="Staff" description="Accounts with internal access."><Button>Invite staff member</Button></PageHeader><section className="overflow-hidden card-solid rounded-[20px]">{staff.map((member) => <article key={member.id} className="flex flex-wrap items-center gap-4 border-b border-line p-4 last:border-0 sm:p-5"><span className="grid size-11 place-items-center rounded-full bg-soft text-forest"><UserRoundCog className="size-5" /></span><div className="min-w-[220px] flex-1"><h3 className="font-semibold">{member.name}</h3><p className="text-sm text-muted">{member.email}</p></div><Badge className="capitalize"><ShieldCheck className="size-3.5" />{member.role.replace('_', ' ')}</Badge><Badge tone={member.active ? 'soft' : 'muted'}>{member.active ? 'Active' : 'Disabled'}</Badge></article>)}{!staff.length && <p className="py-16 text-center text-sm text-muted">No staff records found.</p>}</section></div>
}
