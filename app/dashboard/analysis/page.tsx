import AnalysisPanel from '@/components/dashboard/AnalysisPanel'

export default function AnalysisPage() {
  return (
    <div className="page-stack">
      <section className="page-intro"><div><p className="eyebrow-dark">Schools</p><h2>See who needs help.</h2><p className="helper-note page-helper">Percentages show how many of your students have reached each step. A low percentage means many students still need follow-up at that stage.</p></div></section>
      <AnalysisPanel />
    </div>
  )
}
