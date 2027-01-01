import PageHeader from '@/components/shared/PageHeader'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import StaffGroupChat from '@/components/admin/StaffGroupChat'
import { requireStaff } from '@/lib/auth'
import { getStaffChatMessages } from '@/lib/data/admin'

export default async function StaffChatPage() {
  const user = await requireStaff()
  const messages = await getStaffChatMessages()
  return <div className="admin-page"><Link href="/admin/help" className="inline-flex w-fit min-h-9 items-center gap-2 text-sm font-semibold text-forest-2"><ArrowLeft className="size-4" />Back to Help & Support</Link><PageHeader eyebrow="Team space" title="Ask another team member" description="Messages can’t be deleted in the app; edits keep their history." /><StaffGroupChat initialMessages={messages} currentUserId={user.id} /></div>
}
