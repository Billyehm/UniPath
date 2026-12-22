'use client'

import { FormEvent, useEffect, useState } from 'react'
import { Building2, Check, CreditCard, Trash2, UserPlus } from 'lucide-react'
import Toast from '@/components/Toast'

type Student = { id: string; email: string; full_name: string | null; user_id: string | null; status: string }
type Summary = {
  school: { id: string; name: string; contact_email: string; state: string | null; price_per_student_kobo: number; status: string }
  students: Student[]
  totals: { students: number; registered: number; freePass: number; pricePerStudentKobo: number; amountKobo: number; paid: boolean }
}

function naira(kobo: number) {
  return `₦${(kobo / 100).toLocaleString('en-NG')}`
}

function statusLabel(status: string) {
  if (status === 'free_pass') return 'Free pass'
  if (status === 'registered') return 'Registered'
  return 'Invited'
}

export default function SchoolPanel() {
  const [summary, setSummary] = useState<Summary | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function load() {
    setLoading(true)
    const response = await fetch('/api/schools')
    const result = await response.json().catch(() => ({}))
    setLoading(false)
    if (!response.ok) {
      setError(result.error || 'Unable to load school dashboard.')
      return
    }
    setSummary(result.summary)
  }

  useEffect(() => { void load() }, [])

  async function createSchool(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true); setError('')
    const form = new FormData(event.currentTarget)
    const response = await fetch('/api/schools', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: form.get('name'),
        contactEmail: form.get('contactEmail'),
        contactPhone: form.get('contactPhone'),
        state: form.get('state'),
      }),
    })
    const result = await response.json().catch(() => ({}))
    setBusy(false)
    if (!response.ok) {
      setError(result.error || 'Unable to create school.')
      return
    }
    setSummary(result.summary)
  }

  async function addStudents(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!summary) return
    setBusy(true); setError(''); setMessage('')
    const form = new FormData(event.currentTarget)
    const response = await fetch('/api/schools/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ schoolId: summary.school.id, students: form.get('students') }),
    })
    const result = await response.json().catch(() => ({}))
    setBusy(false)
    if (!response.ok) {
      setError(result.error || 'Unable to add students.')
      return
    }
    event.currentTarget.reset()
    setMessage(`${result.added} added${result.skipped ? ` · ${result.skipped} skipped` : ''}`)
    await load()
  }

  async function removeStudent(student: Student) {
    if (!summary) return
    setBusy(true); setError('')
    const response = await fetch('/api/schools/students', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ schoolId: summary.school.id, studentId: student.id }),
    })
    const result = await response.json().catch(() => ({}))
    setBusy(false)
    if (!response.ok) {
      setError(result.error || 'Unable to remove student.')
      return
    }
    await load()
  }

  async function pay() {
    if (!summary) return
    setBusy(true); setError(''); setMessage('')
    const response = await fetch('/api/schools/pay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ schoolId: summary.school.id }),
    })
    const result = await response.json().catch(() => ({}))
    setBusy(false)
    if (!response.ok) {
      setError(result.error || 'Unable to complete school payment.')
      return
    }
    setMessage('Sandbox payment recorded')
    await load()
  }

  if (loading && !summary) return <section className="adm-card school-card"><span className="spinner" /></section>

  if (!summary) {
    return (
      <section className="adm-card school-card">
        <div className="school-heading"><span className="school-icon"><Building2 /></span><div><p className="eyebrow-dark">School dashboard</p><h2>Create school</h2></div></div>
        <form className="school-form" onSubmit={createSchool}>
          <label>School name<input name="name" required /></label>
          <label>Contact email<input name="contactEmail" type="email" required /></label>
          <label>Contact phone<input name="contactPhone" type="tel" /></label>
          <label>State<input name="state" /></label>
          <button className="adm-button button-primary full-button" disabled={busy} type="submit">{busy ? <><span className="spinner" />Creating…</> : 'Create school dashboard'}</button>
        </form>
        {error && <Toast message={error} onDismiss={() => setError('')} />}
      </section>
    )
  }

  return (
    <div className="school-stack">
      <section className="adm-card school-card">
        <div className="school-heading">
          <span className="school-icon"><Building2 /></span>
          <div><p className="eyebrow-dark">School dashboard</p><h2>{summary.school.name}</h2></div>
          <span className="badge">{summary.totals.paid ? 'Paid' : 'Payment pending'}</span>
        </div>
        <div className="referral-stats">
          <div><small>Students</small><strong>{summary.totals.students}</strong></div>
          <div><small>Registered</small><strong>{summary.totals.registered}</strong></div>
          <div><small>Free pass</small><strong>{summary.totals.freePass}</strong></div>
          <div><small>Total</small><strong>{naira(summary.totals.amountKobo)}</strong></div>
        </div>
        <div className="school-payment-row">
          <span><small>Per student</small><strong>{naira(summary.totals.pricePerStudentKobo)}</strong></span>
          <button className="adm-button button-primary" type="button" disabled={busy || !summary.totals.students} onClick={pay}>
            {busy ? <><span className="spinner" />Please wait…</> : <><CreditCard />Pay in sandbox</>}
          </button>
        </div>
        {message && <p className="save-success"><Check />{message}</p>}
      </section>

      <section className="adm-card school-card">
        <h2>Students</h2>
        <form className="school-students-form" onSubmit={addStudents}>
          <label>Student names and emails
            <textarea name="students" rows={6} placeholder={'Adaeze Okafor, adaeze@example.com\nTunde Bello, tunde@example.com'} required />
          </label>
          <button className="adm-button button-primary" disabled={busy} type="submit"><UserPlus />Add students</button>
        </form>
        {!summary.students.length && <div className="no-file">No students added yet.</div>}
        <div className="school-student-list">
          {summary.students.map((student) => (
            <article className="school-student" key={student.id}>
              <span><strong>{student.full_name || student.email}</strong>{student.full_name && <small>{student.email}</small>}</span>
              <span className="badge">{statusLabel(student.status)}</span>
              <button type="button" aria-label={`Remove ${student.email}`} disabled={busy} onClick={() => removeStudent(student)}><Trash2 /></button>
            </article>
          ))}
        </div>
      </section>
      {error && <Toast message={error} onDismiss={() => setError('')} />}
    </div>
  )
}
