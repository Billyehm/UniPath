import PageHeader from '@/components/shared/PageHeader'
import { CalendarDays } from 'lucide-react'
import UpdateComposer from '@/components/admin/UpdateComposer'
import { requireAdmin } from '@/lib/auth'
import { getUniversityUpdates } from '@/lib/data/application'
import { formatDate } from '@/lib/format'
import { listInstitutions } from '@/lib/institutions-source'

export default async function AdminUpdatesPage() {
  const admin = await requireAdmin()
  const [universityUpdates, { institutions }] = await Promise.all([getUniversityUpdates(admin.id), listInstitutions({ limit: 1000 })])
  const universities = institutions.map((institution) => ({
    id: institution.id,
    name: institution.name,
    shortName: institution.name.replace(/^The /, '').split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase(),
    location: institution.state,
  }))
  return <div className="admin-page"><PageHeader eyebrow="Content management" title="News" description="Publish to all applicants or one university’s students." /><UpdateComposer universities={universities} /><section className="overflow-hidden rounded-2xl border border-[#dfe3da] bg-white">{universityUpdates.map((update) => <article key={update.id} className="border-b border-[#edf0e9] p-4 last:border-0 sm:p-5"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-[#eff4ea] px-2.5 py-1 text-xs font-bold capitalize">{update.category}</span><span className="flex items-center gap-1 text-xs text-[#667069]"><CalendarDays className="size-3.5" />{formatDate(update.publishedAt)}</span></div><h3 className="mt-3 font-bold">{update.title}</h3><p className="mt-1 text-sm font-semibold text-[#54725d]">{update.university}</p><p className="mt-2 text-sm leading-6 text-[#667069]">{update.description}</p></article>)}{!universityUpdates.length && <p className="p-12 text-center text-sm text-[#667069]">No news has been published.</p>}</section></div>
}
