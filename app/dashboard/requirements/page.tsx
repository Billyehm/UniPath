import RequirementsBrowser from '@/components/dashboard/RequirementsBrowser'
import { requireUser } from '@/lib/auth'
import { getRequirements } from '@/lib/data/application'

export default async function RequirementsPage() {
  const user = await requireUser()
  const requirements = await getRequirements(user.id)
  return <div className="page-stack"><section className="page-intro"><div><p className="eyebrow-dark">Your checklist</p><h2>Do these one by one.</h2><p className="helper-note page-helper">Action needed means it is your turn. Processing means UniPath is checking. Completed means that item is done. Open any item to see what to upload or write.</p></div></section><RequirementsBrowser requirements={requirements} /></div>
}
