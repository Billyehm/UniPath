import PageHeader from '@/components/shared/PageHeader'
import { getAdminPayments } from '@/lib/data/admin'
import type { AdminPayment } from '@/lib/models'
import { formatNaira } from '@/lib/monnify'

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'object' && error !== null && 'message' in error) return String((error as { message: unknown }).message)
  return 'Could not load payments.'
}

const statusStyle: Record<string, string> = {
  successful: 'bg-soft text-forest-2',
  pending: 'bg-warning-soft text-warning',
  failed: 'bg-danger-soft text-danger',
}

export default async function AdminPaymentsPage() {
  let payments: AdminPayment[] = []
  let loadError: string | null = null
  try {
    payments = await getAdminPayments()
  } catch (error) {
    loadError = errorMessage(error)
  }
  return <div className="admin-page">
    <PageHeader eyebrow="Money in" title="Payments" description="Every Monnify payment attempt, newest first." />
    {loadError && <div className="rounded-3xl border border-white/70 bg-danger-soft/85 backdrop-blur p-5 text-sm font-medium text-danger">{loadError}</div>}
    {!loadError && <section className="overflow-hidden glass-light rounded-3xl">
      <div className="divide-y divide-line">
        {payments.map((payment) => (
          <article key={payment.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_auto_104px] sm:px-6">
            <div className="min-w-0">
              <p className="truncate font-bold">{payment.studentName}</p>
              <p className="truncate text-sm text-muted">{payment.studentEmail}</p>
            </div>
            <div className="text-right">
              <p className="font-mono font-bold tabular-nums">{formatNaira(payment.amountKobo)}</p>
              <p className="font-mono text-xs text-muted">{payment.reference}</p>
            </div>
            <span className={`w-fit rounded-full sm:justify-self-end px-2.5 py-1 text-xs font-bold capitalize font-mono ${statusStyle[payment.status]}`}>{payment.status}</span>
          </article>
        ))}
        {!payments.length && <div className="px-6 py-16 text-center text-sm text-muted">No payments yet.</div>}
      </div>
    </section>}
  </div>
}
