'use client'

import { useEffect, useState } from 'react'
import { BarChart3 } from 'lucide-react'
import Toast from '@/components/Toast'

type Milestone = { id: string; label: string; count: number; total: number; percent: number }
type StudentRow = { id: string; name: string; email: string; status: string; documents: number; institutions: number; stagesDone: number; stagesTotal: number; percent: number }
type Analysis = { total: number; overall: number; milestones: Milestone[]; students: StudentRow[] }

export default function AnalysisPanel() {
  const [data, setData] = useState<Analysis | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/schools/analysis')
      .then(async (response) => {
        const result = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(result.error || 'Unable to load analysis.')
        setData(result)
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load analysis.'))
  }, [])

  if (!data) return <section className="adm-card school-card">{error ? <p>{error}</p> : <span className="spinner" />}{error && <Toast message={error} onDismiss={() => setError('')} />}</section>

  return (
    <div className="school-stack">
      <section className="adm-card school-card">
        <div className="school-heading">
          <span className="school-icon"><BarChart3 /></span>
          <div><p className="eyebrow-dark">Analysis</p><h2>Student progress</h2></div>
          <span className="badge">{data.overall}% overall</span>
        </div>
        <p className="helper-note">Overall progress is the average Guided Journey progress of your students. It is not an admission score and it does not mean a student has been admitted.</p>
        <div className="referral-stats">
          <div><small>Students</small><strong>{data.total}</strong></div>
          <div><small>Overall progress</small><strong>{data.overall}%</strong></div>
          <div><small>Completed journey</small><strong>{data.students.filter((s) => s.percent === 100).length}</strong></div>
          <div><small>Not started</small><strong>{data.students.filter((s) => s.percent === 0).length}</strong></div>
        </div>
      </section>

      <section className="adm-card school-card">
        <h2>Steps your students have reached</h2><p className="helper-note">Example: 60% means 6 out of every 10 students on your list have reached that step. Use the lowest steps to know where to remind students.</p>
        <div className="analysis-list">
          {data.milestones.map((item) => (
            <div className="analysis-row" key={item.id}>
              <span><strong>{item.label}</strong><small>{item.count} of {item.total} students</small></span>
              <span className="analysis-bar"><span style={{ width: `${item.percent}%` }} /></span>
              <strong>{item.percent}%</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="adm-card school-card">
        <h2>Each student</h2><p className="helper-note">Students with low percentages or few documents need help first. When a student finishes a Guided Journey stage, school members get a notification.</p>
        {!data.students.length && <div className="no-file">No students added yet. Add students in Student Dashboard first, then come back here to track them.</div>}
        <div className="analysis-list">
          {data.students.map((student) => (
            <div className="analysis-row" key={student.id}>
              <span><strong>{student.name}</strong><small>{student.email} · {student.documents} documents · {student.institutions} institutions · {student.stagesDone}/{student.stagesTotal} stages</small></span>
              <span className="analysis-bar"><span style={{ width: `${student.percent}%` }} /></span>
              <strong>{student.percent}%</strong>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
