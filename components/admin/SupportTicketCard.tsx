import { Clock3, MessageCircle } from 'lucide-react'
import type { SupportTicket } from '@/lib/models'
import StatusBadge from '@/components/shared/StatusBadge'
import { formatDate } from '@/lib/format'

export default function SupportTicketCard({ ticket, active, onSelect }: { ticket: SupportTicket; active: boolean; onSelect: () => void }) {
  return <button onClick={onSelect} className={`w-full rounded-3xl border p-4 text-left backdrop-blur transition active:scale-[.99] ${active ? 'border-white/80 bg-soft/85 shadow-card' : 'border-white/70 bg-white/60 hover:bg-white/80'}`}>
    <div className="flex items-start justify-between gap-3"><StatusBadge ticket value={ticket.status} /><StatusBadge ticket value={ticket.priority} /></div>
    <h3 className="mt-2.5 font-bold leading-snug text-ink">{ticket.subject}</h3>
    <p className="mt-1 break-words text-sm text-muted">{ticket.applicantName} · {ticket.applicantEmail}</p>
    <div className="mt-3 flex items-center justify-between text-xs text-muted"><span className="flex items-center gap-1"><MessageCircle className="size-3.5" />{ticket.messages.length}</span><span className="flex items-center gap-1"><Clock3 className="size-3.5" />{formatDate(ticket.updatedAt)}</span></div>
  </button>
}
