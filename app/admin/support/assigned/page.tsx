import PageHeader from '@/components/shared/PageHeader'
import SupportInbox from '@/components/admin/SupportInbox'
import { requireStaff } from '@/lib/auth'
import { getSupportTickets } from '@/lib/data/admin'

export default async function AssignedTicketsPage() {
  const user = await requireStaff()
  const tickets = await getSupportTickets(user.id)
  return <div className="admin-page"><PageHeader eyebrow="Personal queue" title="Assigned tickets" description={<>Conversations currently assigned to {user.displayName}.</>} /><SupportInbox initialTickets={tickets} /></div>
}
