import AccreditedCentresPanel from '@/components/dashboard/AccreditedCentresPanel'
import { requireUser } from '@/lib/auth'

export default async function AccreditedCentresPage() {
  await requireUser()
  return (
    <div className="page-stack up-centres">
      <section className="page-intro">
        <div>
          <p className="eyebrow-dark">Accredited centres</p>
          <h2>Find a centre near you.</h2>
          <p className="helper-note page-helper">Biometric registration and the UTME happen at accredited centres, not cyber cafés.</p>
        </div>
      </section>
      <AccreditedCentresPanel />
    </div>
  )
}
