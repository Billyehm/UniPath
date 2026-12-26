'use client'

import { FormEvent, useEffect, useState } from 'react'
import { Building2, Check, CreditCard, Download, FileUp, Trash2, UserPlus } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Toast from '@/components/Toast'
import { UploadInfoButton } from '@/components/UploadInfo'
import { csvGuide } from '@/lib/upload-guides'

type Student = { id: string; email: string; full_name: string | null; user_id: string | null; status: string }
type Summary = {
  school: { id: string; name: string; contact_email: string; state: string | null; address?: string; city?: string; contact_name?: string; profile_complete?: boolean; schema_needed?: boolean; price_per_student_kobo: number; status: string }
  students: Student[]
  totals: { students: number; registered: number; freePass: number; pricePerStudentKobo: number; amountKobo: number; paid: boolean }
}

function naira(kobo: number) {
  return `₦${(kobo / 100).toLocaleString('en-NG')}`
}

function parseCsv(text: string) {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    const next = text[i + 1]
    if (quoted) {
      if (char === '"' && next === '"') { cell += '"'; i += 1 }
      else if (char === '"') quoted = false
      else cell += char
    } else if (char === '"') quoted = true
    else if (char === ',') { row.push(cell.trim()); cell = '' }
    else if (char === '\n') { row.push(cell.trim()); rows.push(row); row = []; cell = '' }
    else if (char !== '\r') cell += char
  }
  if (cell || row.length) { row.push(cell.trim()); rows.push(row) }
  return rows.filter((item) => item.some(Boolean))
}

function guessColumn(headers: string[], words: string[]) {
  const index = headers.findIndex((header) => words.some((word) => header.toLowerCase().includes(word)))
  return index >= 0 ? String(index) : ''
}

function statusLabel(status: string) {
  if (status === 'free_pass') return 'Free pass'
  if (status === 'registered') return 'Registered'
  return 'Invited'
}

export default function SchoolPanel() {
  const router = useRouter()
  const [summary, setSummary] = useState<Summary | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [csvName, setCsvName] = useState('')
  const [csvHeaders, setCsvHeaders] = useState<string[]>([])
  const [csvRows, setCsvRows] = useState<string[][]>([])
  const [nameColumn, setNameColumn] = useState('')
  const [emailColumn, setEmailColumn] = useState('')

  async function load() {
    setLoading(true)
    const response = await fetch('/api/schools')
    const result = await response.json().catch(() => ({}))
    setLoading(false)
    if (!response.ok) {
      if (result.setupRequired || result.verificationRequired) { router.replace('/dashboard/school/setup'); return }
      setError(result.error || 'Unable to load student dashboard.')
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
        name: form.get('name') ?? '',
        contactEmail: form.get('contactEmail') ?? '',
        contactPhone: form.get('contactPhone') ?? '',
        state: form.get('state') ?? '',
      }),
    })
    const result = await response.json().catch(() => ({}))
    setBusy(false)
    if (!response.ok) {
      if (result.setupRequired || result.verificationRequired) { router.replace('/dashboard/school/setup'); return }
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
      body: JSON.stringify({ schoolId: summary.school.id, students: form.get('students') ?? '' }),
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

  async function addOneStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!summary) return
    const form = new FormData(event.currentTarget)
    const name = String(form.get('studentName') ?? '').trim()
    const email = String(form.get('studentEmail') ?? '').trim()
    if (!name || !email) return
    setBusy(true); setError(''); setMessage('')
    const response = await fetch('/api/schools/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ schoolId: summary.school.id, students: `${name}, ${email}` }),
    })
    const result = await response.json().catch(() => ({}))
    setBusy(false)
    if (!response.ok) {
      setError(result.error || 'Unable to add student.')
      return
    }
    event.currentTarget.reset()
    setMessage(result.added ? 'Student added' : 'Student already on the list')
    await load()
  }

  function downloadTemplate() {
    const csv = 'S/N,Name,Email\n1,Adaeze Okafor,adaeze@example.com\n2,Tunde Bello,tunde@example.com\n'
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'unipath-student-template.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  async function readCsv(file: File) {
    setError(''); setMessage('')
    const rows = parseCsv(await file.text())
    if (rows.length < 2) {
      setError('CSV needs a header row and at least one student row.')
      return
    }
    const headers = rows[0].map((header, index) => header || `Column ${index + 1}`)
    setCsvName(file.name)
    setCsvHeaders(headers)
    setCsvRows(rows.slice(1))
    setNameColumn(guessColumn(headers, ['full name', 'student name', 'name']))
    setEmailColumn(guessColumn(headers, ['email', 'e-mail', 'mail']))
  }

  async function importCsv() {
    if (!summary || emailColumn === '') {
      setError('Match the Email column before importing.')
      return
    }
    const lines = csvRows.map((row) => {
      const email = row[Number(emailColumn)]?.trim() || ''
      const name = nameColumn === '' ? '' : row[Number(nameColumn)]?.trim() || ''
      return email ? `${name ? `${name}, ` : ''}${email}` : ''
    }).filter(Boolean)
    if (!lines.length) {
      setError('No student email found in the matched column.')
      return
    }
    setBusy(true); setError(''); setMessage('')
    const response = await fetch('/api/schools/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ schoolId: summary.school.id, students: lines.join('\n') }),
    })
    const result = await response.json().catch(() => ({}))
    setBusy(false)
    if (!response.ok) {
      setError(result.error || 'Unable to import students.')
      return
    }
    setMessage(`${result.added} imported${result.skipped ? ` · ${result.skipped} skipped` : ''}`)
    setCsvName(''); setCsvHeaders([]); setCsvRows([]); setNameColumn(''); setEmailColumn('')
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
        <div className="school-heading"><span className="school-icon"><Building2 /></span><div><p className="eyebrow-dark">Student Dashboard</p><h2>Create your school list</h2></div></div>
        <form className="school-form" onSubmit={createSchool}>
          <label>School name<input name="name" required /></label>
          <label>Contact email<input name="contactEmail" type="email" required /></label>
          <label>Contact phone<input name="contactPhone" type="tel" /></label>
          <button className="adm-button button-primary full-button" disabled={busy} type="submit">{busy ? <><span className="spinner" />Creating…</> : 'Create school list'}</button>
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
          <div><p className="eyebrow-dark">Student Dashboard</p><h2>{summary.school.name}</h2><p className="helper-note">{[summary.school.address, summary.school.city, summary.school.state].filter(Boolean).join(', ') || summary.school.contact_name || summary.school.contact_email}</p></div>
          <span className="badge">{summary.totals.paid ? 'Paid' : 'Payment pending'}</span>
        </div>
        {summary.school.schema_needed ? <p className="helper-note school-setup-alert">School profile setup is not available yet. You can keep working.</p> : summary.school.profile_complete === false ? <p className="helper-note school-setup-alert">Complete your school profile before adding students or paying. <Link href="/dashboard/school/setup">Complete school profile</Link></p> : null}
        <div className="referral-stats">
          <div><small>Students</small><strong>{summary.totals.students}</strong></div>
          <div><small>Registered</small><strong>{summary.totals.registered}</strong></div>
          <div><small>Free pass</small><strong>{summary.totals.freePass}</strong></div>
          <div><small>Total</small><strong>{naira(summary.totals.amountKobo)}</strong></div>
        </div>
        <p className="helper-note">Total = price per student × students on the list. Sandbox payment collects no real money.</p>
        <div className="school-payment-row">
          <span><small>Per student</small><strong>{naira(summary.totals.pricePerStudentKobo)}</strong></span>
          <button className="adm-button button-primary" type="button" disabled={busy || !summary.totals.students} onClick={pay}>
            {busy ? <><span className="spinner" />Please wait…</> : <><CreditCard />Pay in sandbox</>}
          </button>
        </div>
        {message && <p className="save-success"><Check />{message}</p>}
      </section>

      <section className="adm-card school-card">
        <h2>Add your students</h2><p className="helper-note">Email must match the student sign-up email, or the free pass will not connect.</p>
        <form className="school-single-form" onSubmit={addOneStudent}>
          <label>Student name<input name="studentName" autoComplete="name" placeholder="Adaeze Okafor" required /></label>
          <label>Student email<input name="studentEmail" type="email" autoComplete="email" placeholder="adaeze@example.com" required /></label>
          <button className="adm-button button-primary" disabled={busy} type="submit"><UserPlus />Add</button>
        </form>
        <div className="school-csv-import">
          <div className="up-info-heading-row">
            <strong>Import students from CSV</strong>
            <span className="optional-pill">Optional</span>
            <UploadInfoButton guide={csvGuide} label="What should the CSV file contain?" />
          </div>
          <p className="helper-note">CSV columns: S/N, Name, Email. One student per row. Tap the (i) to see a sample.</p>
          <div className="school-csv-actions">
          <label className="school-csv-upload">
            <FileUp />
            <span>{csvName || 'Import CSV'}</span>
            <input type="file" accept=".csv,text/csv" onChange={(event) => { const file = event.target.files?.[0]; if (file) void readCsv(file); event.target.value = '' }} />
          </label>
          <button className="adm-button button-secondary" type="button" onClick={downloadTemplate}><Download />Download template</button>
          </div>
          {csvHeaders.length > 0 && <>
            <div className="school-csv-mapping">
              <label>Full name column
                <select value={nameColumn} onChange={(event) => setNameColumn(event.target.value)}>
                  <option value="">Not in CSV</option>
                  {csvHeaders.map((header, index) => <option key={`${header}-${index}`} value={index}>{header}</option>)}
                </select>
              </label>
              <label>Email column
                <select value={emailColumn} onChange={(event) => setEmailColumn(event.target.value)} required>
                  <option value="">Select column</option>
                  {csvHeaders.map((header, index) => <option key={`${header}-${index}`} value={index}>{header}</option>)}
                </select>
              </label>
            </div>
            <div className="school-csv-preview">
              {csvRows.slice(0, 5).map((row, index) => <div key={index}><span>{nameColumn === '' ? '—' : row[Number(nameColumn)] || '—'}</span><span>{emailColumn === '' ? '—' : row[Number(emailColumn)] || '—'}</span></div>)}
              <small>{csvRows.length} student rows found. Check names and emails before importing.</small>
            </div>
            <button className="adm-button button-primary" type="button" disabled={busy || emailColumn === ''} onClick={importCsv}>{busy ? <><span className="spinner" />Importing…</> : 'Import students'}</button>
          </>}
        </div>
        {!summary.students.length && <div className="no-file">No students yet. Add one above or import a CSV list.</div>}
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
