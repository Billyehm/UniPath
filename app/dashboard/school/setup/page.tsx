import { redirect } from 'next/navigation'
import SchoolProfilePanel from '@/components/dashboard/SchoolProfilePanel'
import { requireUser } from '@/lib/auth'

export default async function SchoolSetupPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const user = await requireUser()
  if (!user.isSchool) redirect('/dashboard')
  const params = await searchParams
  if (user.schoolProfileComplete && params.edit !== '1') redirect('/dashboard/school')
  return (
    <div className="page-stack narrow-page">
      <section className="page-intro"><div><p className="eyebrow-dark">Schools</p><h2>One short setup, then your Student Dashboard opens.</h2><p className="helper-note page-helper">UniPath will show your school name, not your email. Add the school address and the person we can contact.</p></div></section>
      <SchoolProfilePanel mode="setup" />
    </div>
  )
}
