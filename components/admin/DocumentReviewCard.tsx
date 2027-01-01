'use client'

import { FormEvent, useState } from 'react'
import { Check, Copy, Download, FileText } from 'lucide-react'
import Toast from '@/components/Toast'
import Link from 'next/link'
import type { ReviewStatus } from '@/lib/database.types'
import type { DocumentReviewItem } from '@/lib/models'
import StatusBadge from '@/components/shared/StatusBadge'

const adminTimestamp = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' })

export default function DocumentReviewCard({ document }: { document: DocumentReviewItem }) {
  const [status, setStatus] = useState<ReviewStatus>(document.reviewStatus)
  const [notes, setNotes] = useState(document.latestInternalNote ?? '')
  const [applicantMessage, setApplicantMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [busyDecision, setBusyDecision] = useState<string | null>(null)
  const [feedback, setFeedback] = useState('')
  const [copied, setCopied] = useState(false)

  async function copyWrittenResponse() {
    if (!document.writtenResponse) return
    await navigator.clipboard.writeText(document.writtenResponse)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1500)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement
    const decision = submitter.value as Exclude<ReviewStatus, 'pending'>
    setSaving(true); setFeedback('')
    const response = await fetch(`/api/admin/documents/${document.id}/review`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: decision, internalNotes: notes, applicantMessage }),
    })
    const result = await response.json()
    if (!response.ok) setFeedback(result.error || 'Unable to save check result')
    else { setStatus(decision); setFeedback('Check result saved') }
    setSaving(false); setBusyDecision(null)
  }

  return <article className="glass-light rounded-3xl min-w-0 p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 flex-[1_1_220px] items-start gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-soft/85 text-forest"><FileText className="size-5" /></span><div className="min-w-0"><h3 className="font-bold leading-snug break-words">{document.originalName}</h3><p className="text-sm text-muted">{document.documentType}{document.kind === 'file' ? ` · ${(document.sizeBytes / 1024).toFixed(0)} KB` : ''}</p></div></div><StatusBadge value={status} /></div>
    <div className="mt-4 flex items-start justify-between gap-3 rounded-2xl bg-soft/70 p-3 text-sm"><div className="min-w-0 break-words"><Link href={`/admin/students/${document.userId}`} className="font-bold text-forest underline-offset-2 hover:underline">{document.applicantName}</Link><p className="text-muted">{document.applicantEmail}</p><p className="mt-2 text-xs text-muted">Sent {adminTimestamp.format(new Date(document.submittedAt))}</p></div>{document.kind === 'file' && document.previewUrl && <a href={document.previewUrl} download target="_blank" rel="noreferrer" title="Download file" className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-white/80 bg-white/75 backdrop-blur px-3 text-sm font-semibold text-forest-2 hover:bg-soft"><Download className="size-4" />Download</a>}</div>
    {document.writtenResponse && <div className="mt-4 glass-light rounded-3xl p-4"><div className="flex items-center justify-between gap-3"><strong className="text-sm">Written response</strong><button type="button" onClick={copyWrittenResponse} title="Copy written response" aria-label="Copy written response" className="grid size-9 place-items-center rounded-full text-forest-2 hover:bg-soft">{copied ? <Check className="size-4" /> : <Copy className="size-4" />}</button></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-muted">{document.writtenResponse}</p></div>}
    {document.kind === 'file' && !document.previewUrl && <p className="mt-4 rounded-2xl bg-warning-soft/85 p-3 text-sm text-warning">File download is unavailable. Metadata remains available.</p>}
    {document.kind === 'file' && <form onSubmit={submit} className="mt-4 space-y-3"><label className="block text-sm font-semibold">Internal checking notes<textarea value={notes} onChange={(event) => setNotes(event.target.value)} className="mt-1 min-h-20 w-full rounded-3xl border border-line bg-white/75 backdrop-blur p-3 text-base font-normal outline-none focus:border-moss focus:ring-4 focus:ring-lime/40" placeholder="Visible only to staff" /></label><label className="block text-sm font-semibold">Message to applicant<textarea value={applicantMessage} onChange={(event) => setApplicantMessage(event.target.value)} className="mt-1 min-h-20 w-full rounded-3xl border border-line bg-white/75 backdrop-blur p-3 text-base font-normal outline-none focus:border-moss focus:ring-4 focus:ring-lime/40" placeholder="Optional note for the student" /></label><div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3"><button name="decision" value="approved" disabled={saving} onClick={() => setBusyDecision('approved')} className="flex items-center justify-center gap-2 rounded-full bg-forest min-h-11 px-3 py-2 text-sm font-semibold leading-tight text-white transition-transform active:scale-95 disabled:opacity-50">{busyDecision === 'approved' ? <span className="spinner" /> : null}Correct, okay to use</button><button name="decision" value="resubmission_requested" disabled={saving} onClick={() => setBusyDecision('resubmission_requested')} className="flex items-center justify-center gap-2 rounded-full bg-warning-soft min-h-11 px-3 py-2 text-sm font-semibold leading-tight text-warning transition-transform active:scale-95 disabled:opacity-50">{busyDecision === 'resubmission_requested' ? <span className="spinner" /> : null}Ask for clearer copy</button><button name="decision" value="rejected" disabled={saving} onClick={() => setBusyDecision('rejected')} className="flex items-center justify-center gap-2 rounded-full bg-danger-soft min-h-11 px-3 py-2 text-sm font-semibold leading-tight text-danger transition-transform active:scale-95 disabled:opacity-50">{busyDecision === 'rejected' ? <span className="spinner" /> : null}Not correct</button></div></form>}{feedback && <Toast message={feedback} onDismiss={() => setFeedback('')} />}
  </article>
}
