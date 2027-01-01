import PageHeader from '@/components/shared/PageHeader'
import ApplicantMessages from '@/components/dashboard/ApplicantMessages'
import { requireUser } from '@/lib/auth'
import { getApplicantTickets } from '@/lib/data/applicant'

export default async function MessagesPage() {
  const user = await requireUser()
  const tickets = await getApplicantTickets(user.id)
  return <div className="page-stack up-messages"><PageHeader eyebrow="Human support" title="Message UniPath support." description="Include your full name, your stage, and the payment reference if it is about money. Never send your JAMB password or OTP." /><ApplicantMessages initialTickets={tickets} userId={user.id} /></div>
}
