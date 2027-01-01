import RequirementsBrowser from '@/components/dashboard/RequirementsBrowser'
import { requireUser } from '@/lib/auth'
import { getRequirements } from '@/lib/data/application'

export default async function RequirementsPage() {
  const user = await requireUser()
  const requirements = await getRequirements(user.id)
  return <div className="page-stack up-requirements"><section className="page-intro"><div><p className="eyebrow-dark">Your checklist</p><h2>Do these one by one.</h2><p className="helper-note page-helper">Check this: your turn. Checking: UniPath is checking if it looks correct. Checked OK: this looks correct to us and okay to use. The official decision is still JAMB’s or your school’s.</p></div></section><RequirementsBrowser requirements={requirements} /></div>
}
