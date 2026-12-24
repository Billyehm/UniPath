import AccreditedCentresManager from '@/components/admin/AccreditedCentresManager'
import { requireStaff } from '@/lib/auth'

export default async function AdminAccreditedCentresPage() {
  await requireStaff()
  return (
    <div className="mx-auto max-w-6xl">
      <p className="text-sm font-bold uppercase tracking-[.16em] text-[#54725d]">Student directory</p>
      <h2 className="mt-2 text-4xl font-semibold tracking-[-.045em]">Accredited Centres</h2>
      <p className="mt-3 max-w-3xl text-[15px] leading-7 text-[#5f6d63]">Add only real centres UniPath has checked. Active centres appear inside the student app with call, WhatsApp, email, directions and map.</p>
      <AccreditedCentresManager />
    </div>
  )
}
