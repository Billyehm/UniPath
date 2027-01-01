import { Check } from 'lucide-react'
import SchoolPanel from '@/components/dashboard/SchoolPanel'
import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'

export default async function SchoolPage({ searchParams }: { searchParams: Promise<{ profile?: string }> }) {
  const user = await requireUser()
  if (!user.isSchool) redirect('/dashboard')
  const params = await searchParams
  return (
    <div className="page-stack narrow-page up-school">
      <section className="page-intro"><div><p className="eyebrow-dark">Schools</p><h2>{user.isSchool ? user.displayName : 'Your students, in one place.'}</h2><p className="helper-note page-helper">Use the exact email each student will sign up with. After school payment, they get a free pass.</p></div></section>
      {params.profile === 'complete' && <p className="school-success-note" role="status"><Check aria-hidden="true" />School profile complete. You can now add your students.</p>}
      <SchoolPanel />
    </div>
  )
}
