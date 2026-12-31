import PageHeader from '@/components/shared/PageHeader'
import SupportInbox from '@/components/admin/SupportInbox'
import { getSupportTickets } from '@/lib/data/admin'

export default async function SupportInboxPage() {
  const tickets = await getSupportTickets()
  return <div className="admin-page"><PageHeader eyebrow="Applicant support" title="Support inbox" description="Prioritize requests and keep ticket status current." /><SupportInbox initialTickets={tickets} /></div>
}
