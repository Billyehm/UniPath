import NewsReviewPanel from '@/components/admin/NewsReviewPanel'
import { requireAdmin } from '@/lib/auth'

export default async function AdminNewsReviewPage() {
  await requireAdmin()
  return <div className="mx-auto max-w-6xl"><p className="text-sm font-bold uppercase tracking-[.16em] text-[#54725d]">Admission news</p><h2 className="mt-2 text-4xl font-semibold tracking-[-.045em]">News Review</h2><NewsReviewPanel /></div>
}
