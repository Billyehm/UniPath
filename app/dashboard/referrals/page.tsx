import ReferralPanel from '@/components/dashboard/ReferralPanel'
import { requireUser } from '@/lib/auth'

export default async function ReferralsPage() {
  await requireUser()
  return (
    <div className="page-stack narrow-page">
      <section className="page-intro">
        <div>
          <p className="eyebrow-dark">Referrals</p>
          <h2>Invite a student. Earn ₦100 airtime.</h2>
          <p className="helper-note page-helper">You earn only when a new student joins with your link, completes verification, and pays. Signing up alone does not earn airtime.</p>
        </div>
      </section>
      <ReferralPanel />
    </div>
  )
}
