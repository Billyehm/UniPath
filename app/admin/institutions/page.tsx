import PageHeader from '@/components/shared/PageHeader'
import AdminInstitutionsBrowser from '@/components/admin/InstitutionsBrowser'
import { requireAdmin } from '@/lib/auth'
import { listInstitutions } from '@/lib/institutions-source'

export default async function AdminInstitutionsPage() {
  await requireAdmin()
  const { institutions } = await listInstitutions({ limit: 1000 })
  return <div className="admin-page">
    <PageHeader eyebrow="Content directory" title="Institutions" description="Every Nigerian university, polytechnic and college of education in the directory. Open one to browse its courses." />
    <AdminInstitutionsBrowser initialInstitutions={institutions} />
  </div>
}
