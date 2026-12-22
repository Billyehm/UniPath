import AnalysisPanel from '@/components/dashboard/AnalysisPanel'

export default function AnalysisPage() {
  return (
    <div className="page-stack">
      <section className="page-intro"><div><p className="eyebrow-dark">Schools</p><h2>Analysis.</h2></div></section>
      <AnalysisPanel />
    </div>
  )
}
