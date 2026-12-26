'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Check, Download, FileText, UploadCloud, X } from 'lucide-react'
import StatusBadge from '@/components/dashboard/StatusBadge'
import MonnifyPaymentFlow from '@/components/dashboard/MonnifyPaymentFlow'
import type { Requirement } from '@/lib/models'
import Toast from '@/components/Toast'
import { UploadInfoButton } from '@/components/UploadInfo'
import { requirementGuide } from '@/lib/upload-guides'

const checkStatusLabels: Record<string, string> = {
  pending: 'Checking',
  approved: 'Checked OK',
  rejected: 'Not correct',
  resubmission_requested: 'Send clearer copy',
}

export default function RequirementDetail({ requirement, backHref = '/dashboard/requirements', backLabel = 'Back to requirements' }: { requirement: Requirement; backHref?: string; backLabel?: string }) {
  const router = useRouter()
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [text, setText] = useState(requirement.responseText || '')
  const [replacing, setReplacing] = useState(false)
  const [justSentName, setJustSentName] = useState('')

  const fileAllowed = requirement.submissionType !== 'text'
  const textAllowed = requirement.submissionType !== 'file'
  const guide = requirementGuide(requirement)
  const sentDocument = justSentName
    ? { name: justSentName, status: 'pending' }
    : requirement.document
      ? { name: requirement.document.name, status: requirement.document.status }
      : null
  const showSent = fileAllowed && Boolean(sentDocument) && !replacing
  const needsClearerCopy = sentDocument?.status === 'rejected' || sentDocument?.status === 'resubmission_requested'

  async function upload(event: FormEvent) {
    event.preventDefault()
    if (!file) return
    setBusy(true)
    setError('')
    const form = new FormData()
    form.set('documentType', requirement.title)
    form.set('file', file)
    const response = await fetch('/api/documents', { method: 'POST', body: form })
    const result = await response.json()
    if (!response.ok) {
      setError(result.error || 'Sending failed. Try again.')
      setBusy(false)
      return
    }
    setJustSentName(file.name)
    setFile(null)
    setReplacing(false)
    setBusy(false)
    router.refresh()
  }

  async function saveText() {
    if (!text.trim()) return
    setBusy(true)
    setError('')
    const response = await fetch(`/api/requirements/${requirement.id}/text`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    })
    const result = await response.json()
    if (!response.ok) {
      setError(result.error || 'Unable to save your response')
      setBusy(false)
      return
    }
    setBusy(false)
    router.refresh()
  }

  return (
    <div className="page-stack narrow-page">
      <Link className="back-link" href={backHref}><ArrowLeft />{backLabel}</Link>
      <section className="adm-card requirement-detail-card">
        <div className="detail-title">
          <div>
            <p className="eyebrow-dark">Document check</p>
            <h2>{requirement.title}</h2>
            <p>{requirement.description}</p>
            <p className="helper-note">
              {requirement.status === 'completed'
                ? 'Checked. This document is correct and okay to use.'
                : requirement.status === 'processing'
                  ? 'Checking your document. Do not send it again unless we ask.'
                  : 'Send a copy for UniPath to check it is correct and okay to use. You still do the official step yourself on the JAMB or school site.'}
            </p>
          </div>
          <StatusBadge status={requirement.status} />
        </div>

        {requirement.submissionType === 'payment' && requirement.amountKobo ? (
          <MonnifyPaymentFlow requirementId={requirement.id} amountKobo={requirement.amountKobo} />
        ) : (
          <div className="detail-grid">
            <form onSubmit={upload} className="upload-panel">
              <div className="up-info-heading-row">
                <h3>
                  {requirement.submissionType === 'text'
                    ? 'Write your answer'
                    : showSent
                      ? 'Sent for checking'
                      : 'Send for checking'}
                </h3>
                <span className="optional-pill">Optional</span>
                {fileAllowed && <UploadInfoButton guide={guide} />}
              </div>
              <p className="helper-note">
                {fileAllowed
                  ? 'Optional. Only send if you want UniPath to check it.'
                  : 'Optional. Only write this if you want UniPath to check it.'}
              </p>
              <p className="guidance-line">
                <strong>What to check:</strong> {requirement.guidance || 'Make sure names and dates match your other documents.'}
              </p>

              {textAllowed && (
                <label className="mt-4 block text-sm font-semibold">
                  Your response
                  <textarea
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    onBlur={saveText}
                    className="mt-2 min-h-32 w-full rounded-xl border border-[#cfd6cc] p-3 text-sm outline-none focus:border-[#64806b]"
                    placeholder="Write your answer here"
                  />
                </label>
              )}

              {fileAllowed && showSent && sentDocument && (
                <div className="sent-checking-card">
                  <span className="sent-checking-icon"><Check /></span>
                  <div className="sent-checking-copy">
                    <strong>Sent for checking</strong>
                    <small>{sentDocument.name}</small>
                    <small>Status: {checkStatusLabels[sentDocument.status] ?? sentDocument.status}</small>
                  </div>
                  <button
                    type="button"
                    className="adm-button button-secondary sent-again-button"
                    onClick={() => setReplacing(true)}
                  >
                    <UploadCloud />{needsClearerCopy ? 'Send a clearer copy' : 'Send again'}
                  </button>
                </div>
              )}

              {fileAllowed && !showSent && (
                <>
                  <label
                    className={`drop-zone ${file ? 'has-file' : ''}`}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => { event.preventDefault(); setFile(event.dataTransfer.files[0] || null) }}
                  >
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      onChange={(event) => { setFile(event.target.files?.[0] || null); event.target.value = '' }}
                    />
                    <span className="upload-icon"><UploadCloud /></span>
                    <strong>Tap to choose your {guide.shortName || 'document'}</strong>
                    <span>or <em className="text-button">choose a file</em></span>
                    <small>{requirement.accepted || 'PDF, JPG, PNG or WebP up to 10 MB'}</small>
                  </label>
                  {file && (
                    <div className="selected-files">
                      <div>
                        <span><FileText /></span>
                        <p>
                          <strong>{file.name}</strong>
                          <small>{(file.size / 1024 / 1024).toFixed(2)} MB</small>
                        </p>
                        <button type="button" onClick={() => setFile(null)}><X /></button>
                      </div>
                    </div>
                  )}
                  {file && (
                    <button disabled={busy} className="adm-button button-primary full-button" type="submit">
                      {busy ? <><span className="spinner" />Sending…</> : <><UploadCloud />Send for checking</>}
                    </button>
                  )}
                  {replacing && sentDocument && (
                    <button
                      type="button"
                      className="adm-button button-secondary full-button"
                      disabled={busy}
                      onClick={() => { setReplacing(false); setFile(null) }}
                    >
                      Cancel
                    </button>
                  )}
                </>
              )}
            </form>
            {error && <Toast message={error} onDismiss={() => setError('')} />}
            <aside className="document-summary">
              <h3>What you sent for checking</h3>
              <p className="helper-note">If we ask for a clearer copy, send a new file here.</p>
              {requirement.responseText && (
                <div className="no-file">
                  <strong>Written answer</strong>
                  <p className="mt-2 whitespace-pre-wrap">{requirement.responseText}</p>
                </div>
              )}
              {requirement.document ? (
                <div className="current-file">
                  <span><FileText /></span>
                  <div>
                    <strong>{requirement.document.name}</strong>
                    <small>Check status: {checkStatusLabels[requirement.document.status] ?? requirement.document.status}</small>
                  </div>
                </div>
              ) : !requirement.responseText && <div className="no-file">Nothing sent for checking yet.</div>}
              {requirement.document?.previewUrl && (
                <a href={requirement.document.previewUrl} target="_blank" rel="noreferrer" className="adm-button button-secondary full-button">
                  <Download />View document
                </a>
              )}
            </aside>
          </div>
        )}
      </section>
    </div>
  )
}
