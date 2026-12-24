import ApplicantMessages from '@/components/dashboard/ApplicantMessages'
import { requireUser } from '@/lib/auth'
import { getApplicantTickets } from '@/lib/data/applicant'

export default async function MessagesPage() {
  const user = await requireUser()
  const tickets = await getApplicantTickets(user.id)
  return <div className="space-y-6"><section><p className="eyebrow-dark">Human support</p><h2 className="mt-2 text-4xl font-semibold tracking-[-.045em]">Message UniPath support.</h2><p className="helper-note page-helper">Tell us your full name, the stage you are on, and what went wrong. For payment issues, add the payment reference. Never send your JAMB password or OTP.</p></section><ApplicantMessages initialTickets={tickets} userId={user.id} /></div>
}
