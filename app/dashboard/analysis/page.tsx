import { redirect } from 'next/navigation'
import AnalysisPanel from '@/components/dashboard/AnalysisPanel'
import { requireUser } from '@/lib/auth'

export default async function AnalysisPage() {
  const user = await requireUser()
  if (!user.isSchool) redirect('/dashboard')
  return (
    <div className="page-stack up-analysis">
      <section className="page-intro"><div><p className="eyebrow-dark">Schools</p><h2>See who needs help.</h2></div></section>
      <AnalysisPanel />
    </div>
  )
}
