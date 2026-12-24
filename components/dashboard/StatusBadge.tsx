import { AlertCircle, CheckCircle2, Circle, Clock3 } from 'lucide-react'
import type { RequirementStatus } from '@/lib/database.types'

const statusIcons = {
  not_started: Circle,
  processing: Clock3,
  action_needed: AlertCircle,
  completed: CheckCircle2,
}

const statusLabels: Record<RequirementStatus, string> = {
  not_started: 'Not checked yet',
  processing: 'Checking',
  action_needed: 'Check this',
  completed: 'Checked OK',
}

export default function StatusBadge({ status }: { status: RequirementStatus }) {
  const Icon = statusIcons[status]
  const label = statusLabels[status]
  return <span className={`status-badge status-${status.replaceAll('_', '-')}`}><Icon aria-hidden="true" />{label}</span>
}
