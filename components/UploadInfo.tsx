'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Info, ShieldAlert, X } from 'lucide-react'
import type { SampleKind, UploadGuide } from '@/lib/upload-guides'

export type { SampleKind, UploadGuide }

const DOC_FIELDS: Record<string, { heading: string; fields: string[] }> = {
  'olevel-result': { heading: 'O’LEVEL RESULT', fields: ['Name', 'Exam body and year', 'Subjects and grades', 'Candidate number'] },
  'jamb-slip': { heading: 'JAMB SLIP', fields: ['Name', 'Registration number', 'Course and institution', 'Score / choices'] },
  'exam-slip': { heading: 'EXAMINATION SLIP', fields: ['Name', 'Registration number', 'Exam centre', 'Date and time'] },
  'summary-form': { heading: 'SUMMARY FORM', fields: ['Name', 'Choices entered', 'Subjects', 'Confirmation'] },
  'admission-letter': { heading: 'ADMISSION LETTER', fields: ['Name', 'Course offered', 'Institution', 'Session'] },
  certificate: { heading: 'CERTIFICATE', fields: ['School / registered name', 'Number', 'Issuing body', 'Date and seal'] },
  'letterhead-letter': { heading: 'SCHOOL LETTERHEAD', fields: ['School name and address', 'Contact person named', 'Signature', 'School stamp'] },
  'generic-document': { heading: 'DOCUMENT', fields: ['Name', 'Document title', 'Date', 'Reference number'] },
}

function SampleArt({ kind }: { kind: SampleKind }) {
  if (kind === 'caps-screen' || kind === 'sms-confirmation') {
    return (
      <div className="up-info-sample up-info-sample-phone" aria-hidden="true">
        <div className="up-info-phone">
          <span className="up-info-phone-notch" />
          {kind === 'sms-confirmation' ? (
            <>
              <span className="up-info-phone-title">JAMB</span>
              <span className="up-info-bubble">Your profile has been created.</span>
              <span className="up-info-bubble up-info-bubble-covered">Code: ••••••••••</span>
              <span className="up-info-phone-note">Cover the code</span>
            </>
          ) : (
            <>
              <span className="up-info-phone-title">JAMB CAPS</span>
              <span className="up-info-phone-row"><i>Name</i><b /></span>
              <span className="up-info-phone-row"><i>Status</i><em>Showing correctly</em></span>
              <span className="up-info-phone-row"><i>Subjects</i><b /></span>
              <span className="up-info-phone-row"><i>Grades</i><b /></span>
            </>
          )}
        </div>
        <span className="up-info-watermark">SAMPLE</span>
      </div>
    )
  }
  if (kind === 'passport-photo' || kind === 'profile-photo') {
    return (
      <div className="up-info-sample" aria-hidden="true">
        <div className={`up-info-portrait ${kind === 'passport-photo' ? 'is-passport' : ''}`}>
          <span className="up-info-portrait-head" />
          <span className="up-info-portrait-shoulders" />
        </div>
        <span className="up-info-sample-caption">{kind === 'passport-photo' ? 'Face centred, red background' : 'Clear photo of your face'}</span>
        <span className="up-info-watermark">SAMPLE</span>
      </div>
    )
  }
  if (kind === 'csv-table') {
    return (
      <div className="up-info-sample" aria-hidden="true">
        <div className="up-info-table">
          <span className="up-info-table-head"><b>S/N</b><b>Name</b><b>Email</b></span>
          <span><i>1</i><i>Student name</i><i>student@email.com</i></span>
          <span><i>2</i><i>Student name</i><i>student@email.com</i></span>
          <span><i>3</i><i>Student name</i><i>student@email.com</i></span>
        </div>
        <span className="up-info-watermark">SAMPLE</span>
      </div>
    )
  }
  if (kind === 'id-card') {
    return (
      <div className="up-info-sample" aria-hidden="true">
        <div className="up-info-idcard">
          <span className="up-info-idcard-photo"><i /></span>
          <span className="up-info-idcard-lines">
            <b>Government ID</b>
            <i>Full name</i>
            <i>ID type</i>
            <i>•••• ••••</i>
          </span>
        </div>
        <span className="up-info-watermark">SAMPLE</span>
      </div>
    )
  }
  if (kind === 'receipt') {
    return (
      <div className="up-info-sample" aria-hidden="true">
        <div className="up-info-receipt">
          <b>PAYMENT RECEIPT</b>
          <span><i>Name</i><em /></span>
          <span><i>Amount</i><em /></span>
          <span><i>Date</i><em /></span>
          <span><i>Reference</i><em /></span>
          <small>Cover any PIN or code</small>
        </div>
        <span className="up-info-watermark">SAMPLE</span>
      </div>
    )
  }
  const doc = DOC_FIELDS[kind] ?? DOC_FIELDS['generic-document']
  return (
    <div className="up-info-sample" aria-hidden="true">
      <div className="up-info-doc">
        <span className="up-info-doc-head">{doc.heading}</span>
        {doc.fields.map((field) => (
          <span key={field} className="up-info-doc-row"><i>{field}</i><b /></span>
        ))}
        <span className="up-info-doc-stamp">Checked</span>
      </div>
      <span className="up-info-watermark">SAMPLE</span>
    </div>
  )
}

export function UploadInfoButton({ guide, label, text }: { guide: UploadGuide; label?: string; text?: string }) {
  const [open, setOpen] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <>
      <button
        type="button"
        className={text ? 'up-info-text-button' : 'up-info-button'}
        aria-label={label ?? 'What document should I attach?'}
        title={label ?? 'What document should I attach?'}
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          setOpen(true)
        }}
      >
        {text ? <span>{text}</span> : null}
        <Info aria-hidden="true" />
      </button>
      {open ? (
        <div
          className="up-info-overlay"
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            setOpen(false)
          }}
        >
          <div
            className="up-info-card"
            role="dialog"
            aria-modal="true"
            aria-label={guide.title}
            onClick={(event) => { event.preventDefault(); event.stopPropagation() }}
          >
            <button
              ref={closeRef}
              type="button"
              className="up-info-close"
              aria-label="Close"
              onClick={(event) => { event.preventDefault(); event.stopPropagation(); setOpen(false) }}
            >
              <X aria-hidden="true" />
            </button>
            <p className="up-info-eyebrow">What to attach</p>
            <h3 className="up-info-title">{guide.title}</h3>
            <p className="up-info-what">{guide.what}</p>
            <SampleArt kind={guide.sample} />
            <p className="up-info-subtitle">Make sure it shows</p>
            <ul className="up-info-checklist">
              {guide.mustShow.map((item) => (
                <li key={item}>
                  <Check aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            {guide.avoid ? (
              <p className="up-info-avoid">
                <ShieldAlert aria-hidden="true" />
                <span>{guide.avoid}</span>
              </p>
            ) : null}
            <button type="button" className="adm-button button-primary full-button up-info-done" onClick={(event) => { event.preventDefault(); event.stopPropagation(); setOpen(false) }}>
              Got it
            </button>
          </div>
        </div>
      ) : null}
    </>
  )
}

export default UploadInfoButton
