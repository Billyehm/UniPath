import { redirect } from 'next/navigation'
import SchoolProfilePanel from '@/components/dashboard/SchoolProfilePanel'
import SchoolVerificationPanel from '@/components/dashboard/SchoolVerificationPanel'
import { requireUser } from '@/lib/auth'

export default async function SchoolSetupPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; stage?: string }>
}) {
  const user = await requireUser()
  if (!user.isSchool) redirect('/dashboard')
  const params = await searchParams
  const verificationApproved =
    user.schoolVerificationSchemaNeeded || user.schoolVerificationStatus === 'approved'
  if (user.schoolProfileComplete && verificationApproved && params.edit !== '1') {
    redirect('/dashboard/school')
  }
  return (
    <div className="page-stack narrow-page up-school-setup">
      <section className="page-intro">
        <div>
          <p className="eyebrow-dark">Schools</p>
          <h2>Two short stages, then your Student Dashboard opens.</h2>
        </div>
      </section>
      <SchoolProfilePanel mode="setup" />
      {user.schoolProfileComplete ? (
        <SchoolVerificationPanel />
      ) : (
        <section className="adm-card school-card">
          <p className="eyebrow-dark">Stage 2 of 2 · School verification</p>
          <h2>Verify your school</h2>
          <p className="helper-note">
            Finish Stage 1 first. Then choose Private or Public and send the documents for checking.
          </p>
        </section>
      )}
    </div>
  )
}
