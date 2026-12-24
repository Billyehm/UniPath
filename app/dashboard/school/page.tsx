import SchoolPanel from '@/components/dashboard/SchoolPanel'
import { requireUser } from '@/lib/auth'

export default async function SchoolPage() {
  await requireUser()
  return (
    <div className="page-stack narrow-page">
      <section className="page-intro"><div><p className="eyebrow-dark">Schools</p><h2>Your students, in one place.</h2><p className="helper-note page-helper">Add each student with the exact email the student will use to sign up. When the school payment is complete, those students get a free pass and do not pay UniPath again.</p></div></section>
      <SchoolPanel />
    </div>
  )
}
