import PageHeader from '@/components/shared/PageHeader'
import NewsReviewPanel from '@/components/admin/NewsReviewPanel'
import { requireAdmin } from '@/lib/auth'

export default async function AdminNewsReviewPage() {
  await requireAdmin()
  return <div className="admin-page"><PageHeader eyebrow="Admission news" title="News Review" /><NewsReviewPanel /></div>
}
