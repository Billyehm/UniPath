import SchoolVerificationsAdmin from '@/components/admin/SchoolVerificationsAdmin'
import { requireAdmin } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function SchoolVerificationsPage() {
  await requireAdmin()
  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-7">
        <p className="text-sm font-bold uppercase tracking-[.16em] text-[#54725d]">Schools</p>
        <h2 className="mt-2 text-4xl font-semibold tracking-[-.045em]">School verification</h2>
        <p className="mt-2 max-w-3xl text-[#667069]">
          Check the ministry approval, CAC (private schools), authorization letter and contact ID
          before a school can add students. CAC alone does not prove a school, and WAEC/NECO
          centre numbers are supporting evidence only. This is a UniPath review, not automatic
          government verification.
        </p>
      </div>
      <SchoolVerificationsAdmin />
    </div>
  )
}
