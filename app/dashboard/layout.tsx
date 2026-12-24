import '../../styles/unipath.css'
import DashboardShell from '@/components/dashboard/DashboardShell'
import SessionWatchdog from '@/components/SessionWatchdog'
import { requireUser } from '@/lib/auth'
import { getUnreadNotificationCount } from '@/lib/data/application'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser()
  if (user.role === 'admin') redirect('/admin')
  if (user.role === 'support_agent') redirect('/admin/support')
  if (user.isSchool && !user.schoolProfileComplete && !user.schoolSchemaNeeded) {
    const pathname = (await headers()).get('x-pathname') || ''
    const allowed = pathname === '/dashboard/school/setup' || pathname === '/dashboard/profile' || pathname === '/dashboard/settings' || pathname === '/dashboard/messages' || pathname === '/dashboard/support' || pathname.startsWith('/dashboard/support/')
    if (pathname && !allowed) redirect('/dashboard/school/setup')
  }
  const unreadNotifications = await getUnreadNotificationCount(user.id)
  return <><SessionWatchdog /><DashboardShell name={user.displayName} secondaryLabel={user.secondaryLabel} avatarUrl={user.avatarUrl} unreadNotifications={unreadNotifications} isSchool={user.isSchool}>{children}</DashboardShell></>
}
