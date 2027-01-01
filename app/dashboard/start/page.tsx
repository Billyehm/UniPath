import StartPanel from '@/components/dashboard/StartPanel'
import { requireUser } from '@/lib/auth'

export default async function StartPage() {
  await requireUser()
  return (
    <div className="page-stack narrow-page up-start">
      <section className="page-intro"><div><p className="eyebrow-dark">Start here</p><h2>Three simple steps.</h2></div></section>
      <StartPanel />
    </div>
  )
}
