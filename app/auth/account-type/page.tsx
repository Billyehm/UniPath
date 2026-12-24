import { redirect } from 'next/navigation'
import AccountTypeChooser from '@/components/auth/AccountTypeChooser'
import { requireUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function AccountTypePage() {
  const user = await requireUser()
  if (user.staffRole === 'admin') redirect('/admin')
  if (user.staffRole === 'support_agent') redirect('/admin/support')
  if (!user.needsAccountType) {
    redirect(user.accountType === 'school' ? '/dashboard/school/setup' : '/dashboard')
  }
  return <AccountTypeChooser email={user.email} />
}
