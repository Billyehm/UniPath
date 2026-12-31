import PageHeader from '@/components/shared/PageHeader'
import DocumentReviewList from '@/components/admin/DocumentReviewList'
import { getDocumentsForReview } from '@/lib/data/admin'

export default async function AdminDocumentsPage() {
  const documents = await getDocumentsForReview()
  return <div className="admin-page"><PageHeader eyebrow="Checking queue" title="Check documents" description="Check each document is correct and okay to use, then record the result." /><DocumentReviewList documents={documents} /></div>
}
