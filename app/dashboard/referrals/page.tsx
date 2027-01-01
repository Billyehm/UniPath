import ReferralPanel from '@/components/dashboard/ReferralPanel'
import { requireUser } from '@/lib/auth'

export default async function ReferralsPage() {
  await requireUser()
  return (
    <div className="page-stack narrow-page up-referrals">
      <section className="page-intro">
        <div>
          <p className="eyebrow-dark">Referrals</p>
          <h2>Invite a student. Earn ₦100 airtime.</h2>
        </div>
      </section>
      <ReferralPanel />
    </div>
  )
}
