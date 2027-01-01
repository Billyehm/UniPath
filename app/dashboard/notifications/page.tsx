import NotificationsPanel from '@/components/dashboard/NotificationsPanel'
import { requireUser } from '@/lib/auth'
import { getNotifications } from '@/lib/data/application'

export default async function NotificationsPage() {
  const user = await requireUser()
  const data = await getNotifications(user.id)
  return <div className="page-stack up-notifications"><section className="page-intro"><div><p className="eyebrow-dark">Notifications</p><h2>Things that need your attention.</h2></div></section><NotificationsPanel initialItems={data.notifications} initialPreferences={data.preferences} /></div>
}
