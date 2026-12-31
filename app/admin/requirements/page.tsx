import PageHeader from '@/components/shared/PageHeader'
import RequirementsManager from '@/components/admin/RequirementsManager'
import { requireAdmin } from '@/lib/auth'
import { getAdminRequirements } from '@/lib/data/admin'

export default async function AdminRequirementsPage() {
  await requireAdmin()
  const requirements = await getAdminRequirements()
  return <div className="admin-page"><PageHeader eyebrow="Application setup" title="Requirements" description="Changes appear across applicant dashboards." /><RequirementsManager initialRequirements={requirements} /></div>
}
