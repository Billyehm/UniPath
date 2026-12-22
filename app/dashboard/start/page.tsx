import StartPanel from '@/components/dashboard/StartPanel'
import { requireUser } from '@/lib/auth'

export default async function StartPage() {
  await requireUser()
  return (
    <div className="page-stack narrow-page">
      <section className="page-intro"><div><p className="eyebrow-dark">Start</p><h2>Your access.</h2></div></section>
      <StartPanel />
    </div>
  )
}
