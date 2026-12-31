import PageHeader from '@/components/shared/PageHeader'
import AccreditedCentresManager from '@/components/admin/AccreditedCentresManager'
import { requireStaff } from '@/lib/auth'

export default async function AdminAccreditedCentresPage() {
  await requireStaff()
  return (
    <div className="admin-page">
      <PageHeader eyebrow="Student directory" title="Accredited Centres" description="Add only real centres UniPath has checked. Active centres appear inside the student app with call, WhatsApp, email, directions and map." />
      <AccreditedCentresManager />
    </div>
  )
}
