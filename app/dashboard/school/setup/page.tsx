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
    <div className="page-stack narrow-page">
      <section className="page-intro">
        <div>
          <p className="eyebrow-dark">Schools</p>
          <h2>Two short stages, then your Student Dashboard opens.</h2>
          <p className="helper-note page-helper">
            Stage 1 is your school profile. Stage 2 is school verification, so one person
            cannot open a fake school account to get school pricing. UniPath will show your
            school name, not your email.
          </p>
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
            Finish Stage 1 above first. Then choose Private school or Public school and
            upload the documents for that type. You can change Private/Public before you submit.
          </p>
        </section>
      )}
    </div>
  )
}
