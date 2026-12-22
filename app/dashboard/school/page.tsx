import SchoolPanel from '@/components/dashboard/SchoolPanel'
import { requireUser } from '@/lib/auth'

export default async function SchoolPage() {
  await requireUser()
  return (
    <div className="page-stack narrow-page">
      <section className="page-intro"><div><p className="eyebrow-dark">Schools</p><h2>Student Dashboard.</h2></div></section>
      <SchoolPanel />
    </div>
  )
}
