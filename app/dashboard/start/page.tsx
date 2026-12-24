import StartPanel from '@/components/dashboard/StartPanel'
import { requireUser } from '@/lib/auth'

export default async function StartPage() {
  await requireUser()
  return (
    <div className="page-stack narrow-page">
      <section className="page-intro"><div><p className="eyebrow-dark">Start here</p><h2>Three simple steps.</h2><p className="helper-note page-helper">First add your documents, then choose up to 3 institutions to follow, then payment opens if your account needs it. School free-pass students do not pay again here.</p></div></section>
      <StartPanel />
    </div>
  )
}
