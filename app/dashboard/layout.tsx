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
  if (user.staffRole === 'admin' || user.role === 'admin') redirect('/admin')
  if (user.staffRole === 'support_agent' || user.role === 'support_agent') redirect('/admin/support')
  // Blank account_type in the database: choose Student or School first.
  if (user.needsAccountType) redirect('/auth/account-type')
  const schoolBlocked =
    user.isSchool &&
    ((!user.schoolProfileComplete && !user.schoolSchemaNeeded) ||
      (!user.schoolVerificationSchemaNeeded && user.schoolVerificationStatus !== 'approved'))
  if (schoolBlocked) {
    const pathname = (await headers()).get('x-pathname') || ''
    const allowed = pathname === '/dashboard/school/setup' || pathname === '/dashboard/profile' || pathname === '/dashboard/settings' || pathname === '/dashboard/messages' || pathname === '/dashboard/notifications' || pathname === '/dashboard/support' || pathname.startsWith('/dashboard/support/')
    if (pathname && !allowed) redirect('/dashboard/school/setup')
  }
  const unreadNotifications = await getUnreadNotificationCount(user.id)
  return <><SessionWatchdog /><DashboardShell name={user.displayName} secondaryLabel={user.secondaryLabel} avatarUrl={user.avatarUrl} unreadNotifications={unreadNotifications} isSchool={user.isSchool} schoolBlocked={schoolBlocked}>{children}</DashboardShell></>
}
