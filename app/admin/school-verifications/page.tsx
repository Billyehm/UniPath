import PageHeader from '@/components/shared/PageHeader'
import SchoolVerificationsAdmin from '@/components/admin/SchoolVerificationsAdmin'
import { requireAdmin } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function SchoolVerificationsPage() {
  await requireAdmin()
  return (
    <div className="admin-page">
      <PageHeader eyebrow="Schools" title="School verification" description="Check the ministry approval, CAC (private schools), authorization letter and contact ID before a school can add students. CAC alone does not prove a school, and WAEC/NECO centre numbers are supporting evidence only. This is a UniPath review, not automatic government verification." />
      <SchoolVerificationsAdmin />
    </div>
  )
}
