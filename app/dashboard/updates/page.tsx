import UpdatesBrowser from '@/components/dashboard/UpdatesBrowser'
import { requireUser } from '@/lib/auth'
import { getUniversityUpdates } from '@/lib/data/application'

export default async function UpdatesPage() {
  const user = await requireUser()
  return <div className="page-stack"><section className="page-intro"><div><p className="eyebrow-dark">News</p><h2>News from your schools.</h2><p className="helper-note page-helper">“Your news” shows updates for the schools you picked in My Institutions. Always open the official source and confirm the date, fee and deadline there before you act or pay.</p></div></section><UpdatesBrowser updates={await getUniversityUpdates(user.id)} /></div>
}
