import AccreditedCentresPanel from '@/components/dashboard/AccreditedCentresPanel'
import { requireUser } from '@/lib/auth'

export default async function AccreditedCentresPage() {
  await requireUser()
  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <p className="eyebrow-dark">Accredited centres</p>
          <h2>Find a centre near you.</h2>
          <p className="helper-note page-helper">This is where biometric registration and the UTME happen. UniPath cannot do biometrics for you, and a cyber café cannot replace an accredited centre.</p>
        </div>
      </section>
      <AccreditedCentresPanel />
    </div>
  )
}
