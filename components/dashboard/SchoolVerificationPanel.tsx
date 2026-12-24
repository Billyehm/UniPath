'use client'

import { FormEvent, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  BadgeCheck,
  Building2,
  Check,
  CircleAlert,
  Clock3,
  FileUp,
  Landmark,
  ShieldCheck,
} from 'lucide-react'
import Toast from '@/components/Toast'
import {
  DOCUMENT_SLOTS,
  requiredSlots,
  VERIFICATION_STATUS_LABELS,
  type DocumentSlot,
  type OwnershipType,
  type SchoolVerificationStatus,
} from '@/lib/school-verification'

type Submission = {
  ownershipType: string
  approvalNumber: string | null
  issuingBody: string | null
  approvalExpiryDate: string | null
  cacNumber: string | null
  waecCentreNumber: string | null
  necoCentreNumber: string | null
  stateSchoolCode: string | null
  nappsId: string | null
  notes: string | null
  documents: Array<{ slot: string; label: string; name: string }>
  status: string
  reviewNote: string | null
  submittedAt: string
} | null

type VerificationState = {
  status: SchoolVerificationStatus | null
  schemaNeeded: boolean
  profileComplete: boolean
  setupRequired: boolean
  canEdit: boolean
  school: { name: string; schoolType: string; contactPhone: string } | null
  submission: Submission
  reviewNote: string | null
}

const PRIVATE_REQUIREMENTS = [
  'State Ministry of Education, SUBEB or quality-assurance approval letter, or certificate of registration',
  'CAC certificate and CAC RC/BN number',
  'Authorization letter on school letterhead, signed and stamped by the principal or proprietor',
  'Contact person government ID (NIN slip/card, voter card, driver licence or passport)',
]

const PUBLIC_REQUIREMENTS = [
  'State Ministry of Education or SUBEB approval/listing letter, or principal appointment/authorization letter',
  'Authorization letter on school letterhead, signed and stamped by the principal',
  'Contact person government ID (NIN slip/card, voter card, driver licence or passport)',
  'No CAC certificate needed for a public (government) school',
]

export default function SchoolVerificationPanel() {
  const router = useRouter()
  const [state, setState] = useState<VerificationState | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  // Main choice William asked for: Private school | Public school.
  // Faith/community/other are subtypes under Private for document rules.
  const [mainChoice, setMainChoice] = useState<'private' | 'public'>('private')
  const [privateSubtype, setPrivateSubtype] = useState<OwnershipType>('private')
  const [requirementsNote, setRequirementsNote] = useState('')
  const [fields, setFields] = useState({
    approvalNumber: '',
    issuingBody: '',
    approvalExpiryDate: '',
    cacNumber: '',
    waecCentreNumber: '',
    necoCentreNumber: '',
    stateSchoolCode: '',
    nappsId: '',
    notes: '',
  })
  const [files, setFiles] = useState<Partial<Record<DocumentSlot, File>>>({})

  const ownershipType: OwnershipType = mainChoice === 'public' ? 'public' : privateSubtype
  const required = useMemo(() => requiredSlots(ownershipType), [ownershipType])
  const visibleSlots = DOCUMENT_SLOTS.filter(
    (item) => item.slot !== 'cac_certificate' || mainChoice === 'private' || files.cac_certificate,
  )

  useEffect(() => {
    let cancelled = false
    fetch('/api/schools/verification')
      .then(async (response) => {
        const result = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(result.error || 'Unable to load school verification.')
        return result as VerificationState
      })
      .then((loaded) => {
        if (cancelled) return
        setState(loaded)
        const knownType = loaded.submission?.ownershipType || loaded.school?.schoolType || ''
        if (knownType === 'public') {
          setMainChoice('public')
        } else if (knownType) {
          setMainChoice('private')
          if (['private', 'faith', 'community', 'other'].includes(knownType)) {
            setPrivateSubtype(knownType as OwnershipType)
          }
        }
        if (loaded.submission) {
          setFields({
            approvalNumber: loaded.submission.approvalNumber || '',
            issuingBody: loaded.submission.issuingBody || '',
            approvalExpiryDate: loaded.submission.approvalExpiryDate || '',
            cacNumber: loaded.submission.cacNumber || '',
            waecCentreNumber: loaded.submission.waecCentreNumber || '',
            necoCentreNumber: loaded.submission.necoCentreNumber || '',
            stateSchoolCode: loaded.submission.stateSchoolCode || '',
            nappsId: loaded.submission.nappsId || '',
            notes: loaded.submission.notes || '',
          })
        }
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Unable to load school verification.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  function chooseMain(choice: 'private' | 'public') {
    if (choice === mainChoice) return
    setMainChoice(choice)
    setRequirementsNote(
      choice === 'public'
        ? 'Requirements changed to Public school: CAC certificate and CAC number are no longer required. Anything you already typed or selected is kept.'
        : 'Requirements changed to Private school: CAC certificate and CAC RC/BN number are now required. Anything you already typed or selected is kept.',
    )
  }

  function updateField(field: keyof typeof fields, value: string) {
    setFields((current) => ({ ...current, [field]: value }))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!state?.canEdit || busy) return
    for (const slot of required) {
      if (!files[slot]) {
        const label = DOCUMENT_SLOTS.find((item) => item.slot === slot)?.label ?? slot
        setError(`Upload the ${label.toLowerCase()} before submitting.`)
        return
      }
    }
    setBusy(true)
    setError('')
    setMessage('')
    const form = new FormData()
    form.set('ownershipType', ownershipType)
    for (const [key, value] of Object.entries(fields)) form.set(key, value)
    for (const [slot, file] of Object.entries(files)) {
      if (file) form.set(slot, file)
    }
    const response = await fetch('/api/schools/verification', { method: 'POST', body: form })
    const result = await response.json().catch(() => ({}))
    setBusy(false)
    if (!response.ok) {
      setError(result.error || 'Unable to submit school verification. Please try again.')
      return
    }
    setMessage(result.message || 'Documents submitted for UniPath review.')
    setState((current) =>
      current ? { ...current, status: 'pending_review', submission: result.submission ?? current.submission } : current,
    )
    router.refresh()
  }

  if (loading) return <section className="adm-card school-card"><span className="spinner" /></section>

  if (!state) {
    return (
      <section className="adm-card school-card">
        <h2>Verify your school</h2>
        <p className="helper-note">We could not load school verification. Try again, or message Help &amp; Support.</p>
        {error && <Toast message={error} onDismiss={() => setError('')} />}
      </section>
    )
  }

  const status = state.status
  const statusLabel = status ? VERIFICATION_STATUS_LABELS[status] : 'Not submitted'

  return (
    <section className="adm-card school-card school-verification-card" id="verify">
      <div className="school-heading">
        <span className="school-icon"><ShieldCheck /></span>
        <div>
          <p className="eyebrow-dark">Stage 2 of 2 · School verification</p>
          <h2>Verify your school</h2>
          <p className="helper-note">
            This stops one person opening a fake school account to get school pricing.
            UniPath checks the documents before students can be added. This is a UniPath
            review, not automatic government verification.
          </p>
        </div>
        <span className={`badge ${status === 'approved' ? 'badge-success' : ''}`}>{statusLabel}</span>
      </div>

      {state.schemaNeeded && (
        <p className="helper-note school-setup-alert">
          School verification is waiting for the database update. You will not be locked out before it runs.
        </p>
      )}

      {!state.profileComplete && !state.schemaNeeded && (
        <p className="helper-note school-setup-alert">
          Finish Stage 1, your school profile above, then come back here to verify the school.
        </p>
      )}

      {status === 'approved' && (
        <div className="school-verification-state approved">
          <BadgeCheck aria-hidden="true" />
          <div>
            <strong>Your school is verified.</strong>
            <p className="helper-note">You can now add students, import your list, pay for free passes and use Analysis.</p>
            <Link className="adm-button button-primary" href="/dashboard/school">Open Student Dashboard</Link>
          </div>
        </div>
      )}

      {status === 'pending_review' && (
        <div className="school-verification-state pending">
          <Clock3 aria-hidden="true" />
          <div>
            <strong>Documents under review.</strong>
            <p className="helper-note">
              UniPath is checking your documents. Your Student Dashboard opens after approval.
              We may call the school phone number to confirm the contact person.
            </p>
            {state.submission?.documents?.length ? (
              <ul className="school-verification-docs">
                {state.submission.documents.map((doc) => (
                  <li key={doc.slot}><Check aria-hidden="true" />{doc.label}: {doc.name}</li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      )}

      {(status === 'rejected' || status === 'needs_more_info') && (
        <div className="school-verification-state attention">
          <CircleAlert aria-hidden="true" />
          <div>
            <strong>{status === 'rejected' ? 'Verification was not approved.' : 'UniPath needs more information.'}</strong>
            <p className="helper-note">{state.reviewNote || state.submission?.reviewNote || 'Check your documents and submit again.'}</p>
            <p className="helper-note">Correct the issue below and submit again. Your earlier submission is kept in the review history.</p>
          </div>
        </div>
      )}

      {status !== 'approved' && status !== 'pending_review' && !state.schemaNeeded && (
        <form className="school-form school-verification-form" onSubmit={submit}>
          <div className="school-field-wide">
            <span className="school-verification-choice-label">Is this a private school or a public school?</span>
            <div className={`account-type-toggle school-ownership-toggle ${mainChoice}`} role="tablist" aria-label="Private or public school">
              <span className="account-type-thumb" />
              <button
                type="button"
                role="tab"
                aria-selected={mainChoice === 'private'}
                className={mainChoice === 'private' ? 'active' : ''}
                onClick={() => chooseMain('private')}
              >
                <Building2 aria-hidden="true" />Private school
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mainChoice === 'public'}
                className={mainChoice === 'public' ? 'active' : ''}
                onClick={() => chooseMain('public')}
              >
                <Landmark aria-hidden="true" />Public school
              </button>
            </div>
            <p className="helper-note">
              Choose the type that matches your approval document. You can change it before you submit.
              Faith-based and community schools choose Private.
            </p>
            {requirementsNote && <p className="helper-note school-setup-alert" role="status">{requirementsNote}</p>}
          </div>

          {mainChoice === 'private' && (
            <label>
              Private school type
              <select
                value={privateSubtype}
                onChange={(event) => setPrivateSubtype(event.target.value as OwnershipType)}
                disabled={!state.canEdit}
              >
                <option value="private">Private</option>
                <option value="faith">Faith-based</option>
                <option value="community">Community</option>
                <option value="other">Other</option>
              </select>
            </label>
          )}

          <div className="school-field-wide school-requirements-box">
            <strong>{mainChoice === 'private' ? 'Private school requirements' : 'Public school requirements'}</strong>
            <ul>
              {(mainChoice === 'private' ? PRIVATE_REQUIREMENTS : PUBLIC_REQUIREMENTS).map((item) => (
                <li key={item}><Check aria-hidden="true" />{item}</li>
              ))}
              <li>
                <Check aria-hidden="true" />
                Optional if you have them: WAEC centre number, NECO centre number, state EMIS/school code
                {mainChoice === 'private' ? ', NAPPS membership ID' : ''}. These support the check but do not replace the approval document.
              </li>
            </ul>
          </div>

          <label>
            {mainChoice === 'public' ? 'Approval or listing number (if shown)' : 'Approval / registration number'}
            <input
              value={fields.approvalNumber}
              onChange={(event) => updateField('approvalNumber', event.target.value)}
              placeholder="Number on the ministry document"
              required={mainChoice === 'private'}
              disabled={!state.canEdit}
            />
          </label>
          <label>
            Issuing body
            <input
              value={fields.issuingBody}
              onChange={(event) => updateField('issuingBody', event.target.value)}
              placeholder="e.g. Akwa Ibom State Ministry of Education"
              required
              disabled={!state.canEdit}
            />
            <small className="helper-note">The ministry, SUBEB or quality-assurance body that issued the approval.</small>
          </label>
          <label>
            Approval expiry / renewal date <span className="optional-label">If shown</span>
            <input
              type="date"
              value={fields.approvalExpiryDate}
              onChange={(event) => updateField('approvalExpiryDate', event.target.value)}
              disabled={!state.canEdit}
            />
          </label>

          {mainChoice === 'private' && (
            <label>
              CAC RC / BN number
              <input
                value={fields.cacNumber}
                onChange={(event) => updateField('cacNumber', event.target.value)}
                placeholder="e.g. RC1234567 or BN1234567"
                required
                disabled={!state.canEdit}
              />
            </label>
          )}

          <label>
            WAEC centre number <span className="optional-label">Optional</span>
            <input value={fields.waecCentreNumber} onChange={(event) => updateField('waecCentreNumber', event.target.value)} disabled={!state.canEdit} />
          </label>
          <label>
            NECO centre number <span className="optional-label">Optional</span>
            <input value={fields.necoCentreNumber} onChange={(event) => updateField('necoCentreNumber', event.target.value)} disabled={!state.canEdit} />
          </label>
          <label>
            State EMIS / school code <span className="optional-label">Optional</span>
            <input value={fields.stateSchoolCode} onChange={(event) => updateField('stateSchoolCode', event.target.value)} disabled={!state.canEdit} />
          </label>
          {mainChoice === 'private' && (
            <label>
              NAPPS membership ID <span className="optional-label">Optional</span>
              <input value={fields.nappsId} onChange={(event) => updateField('nappsId', event.target.value)} disabled={!state.canEdit} />
            </label>
          )}

          {visibleSlots.map((item) => {
            const isRequired = required.includes(item.slot)
            const keptExtra = item.slot === 'cac_certificate' && mainChoice === 'public' && files.cac_certificate
            return (
              <label key={item.slot} className="school-field-wide school-upload-field">
                <span>
                  {item.label}{' '}
                  {isRequired ? <span className="required-label">Required</span> : <span className="optional-label">Optional</span>}
                </span>
                <span className="school-upload-box">
                  <FileUp aria-hidden="true" />
                  <span>{files[item.slot]?.name || 'Choose PDF, JPG, PNG or WebP, up to 10MB'}</span>
                  <input
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    disabled={!state.canEdit}
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      setFiles((current) => ({ ...current, [item.slot]: file }))
                    }}
                  />
                </span>
                <small className="helper-note">
                  {keptExtra
                    ? 'Kept from your Private selection. It is not required for a public school and will be sent as an extra supporting document.'
                    : item.helper}
                </small>
              </label>
            )
          })}

          <label className="school-field-wide">
            Note for UniPath review <span className="optional-label">Optional</span>
            <textarea
              value={fields.notes}
              onChange={(event) => updateField('notes', event.target.value)}
              rows={3}
              placeholder="Explain any name or address difference between the documents, for example proprietor name on CAC and school name on approval."
              disabled={!state.canEdit}
            />
          </label>

          <p className="helper-note school-field-wide">
            Documents are private. Only the UniPath review team can see them. Never upload
            passwords, OTPs or bank details. UniPath may call {state.school?.contactPhone || 'the school phone number'} to confirm.
          </p>
          {!state.canEdit && (
            <p className="helper-note school-setup-alert school-field-wide">
              Only the school owner or admin can submit verification. Ask them to sign in and finish this stage.
            </p>
          )}
          <button
            className="adm-button button-primary full-button school-field-wide"
            disabled={busy || !state.canEdit || !state.profileComplete}
            type="submit"
          >
            {busy ? <><span className="spinner" />Submitting documents…</> : 'Submit for UniPath review'}
          </button>
        </form>
      )}

      {message && <p className="school-success-note" role="status"><Check aria-hidden="true" />{message}</p>}
      {error && <Toast message={error} onDismiss={() => setError('')} />}
    </section>
  )
}
