import Link from 'next/link'
import { ArrowLeft, Building2, CalendarDays, Globe, Info, MapPin } from 'lucide-react'
import AdminInstitutionCourses from '@/components/admin/InstitutionCourses'
import { typeLabel } from '@/lib/models'
import { requireAdmin } from '@/lib/auth'
import { getInstitutionDetail } from '@/lib/institutions-source'

function initials(name: string) {
  return name.replace(/^The /, '').split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()
}

export default async function AdminInstitutionDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  const result = /^[a-z0-9-]{1,80}$/.test(id) ? await getInstitutionDetail(id) : null
  if (!result) {
    return <div className="admin-page"><div className="glass-light rounded-3xl p-12 text-center">
      <h2 className="text-xl font-bold">Institution not found</h2>
      <Link href="/admin/institutions" className="mt-4 inline-block rounded-full bg-forest px-5 py-2.5 transition active:scale-[.97] text-sm font-bold text-white">Browse institutions</Link>
    </div></div>
  }
  const { institution, courseCount } = result
  return <div className="admin-page">
    <Link href="/admin/institutions" className="flex min-h-9 w-fit items-center gap-2 text-sm font-semibold text-muted hover:text-forest"><ArrowLeft className="size-4" />Back to institutions</Link>
    <section className="glass-light rounded-3xl p-5 md:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="grid size-14 shrink-0 place-items-center admin-glass-forest rounded-3xl text-lg font-bold text-lime">{initials(institution.name)}</span>
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-[.08em] text-moss">{typeLabel(institution.type)} · <span className="capitalize">{institution.ownership}</span></p>
            <h2 className="mt-1 text-xl font-bold leading-tight tracking-tight sm:text-2xl">{institution.name}</h2>
            <p className="mt-1 flex items-center gap-1 text-sm text-muted"><MapPin className="size-3.5" />{institution.state}</p>
          </div>
        </div>
        <span className="flex items-center gap-2 rounded-full bg-soft px-4 py-2 text-sm font-bold text-forest-2"><Building2 className="size-4" />{courseCount} courses</span>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-soft/70 p-4"><dt className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">Type</dt><dd className="mt-1 text-sm font-bold">{typeLabel(institution.type)}</dd></div>
        <div className="rounded-2xl bg-soft/70 p-4"><dt className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">Ownership</dt><dd className="mt-1 text-sm font-bold capitalize">{institution.ownership}</dd></div>
        <div className="rounded-2xl bg-soft/70 p-4"><dt className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">Established</dt><dd className="mt-1 flex items-center gap-1 text-sm font-bold"><CalendarDays className="size-3.5" />{institution.yearEstablished ?? 'Not recorded'}</dd></div>
        <div className="rounded-2xl bg-soft/70 p-4"><dt className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">Website</dt><dd className="mt-1 truncate text-sm font-bold">{institution.website ? <a href={institution.website} target="_blank" rel="noreferrer" className="flex min-w-0 items-center gap-1 text-forest-2 hover:underline"><Globe className="size-3.5" /><span className="truncate">{institution.website.replace(/^https?:\/\//, '')}</span></a> : 'Not recorded'}</dd></div>
      </dl>
    </section>
    <AdminInstitutionCourses institutionId={institution.id} total={courseCount} />
    <p className="flex items-start gap-2 text-sm text-muted"><Info className="mt-0.5 size-4 shrink-0" />Course lists are indicative and follow standard Nigerian qualification patterns. Confirm details with the institution before publishing.</p>
  </div>
}
