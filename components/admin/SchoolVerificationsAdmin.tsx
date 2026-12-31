'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  BadgeCheck,
  Building2,
  CircleAlert,
  ExternalLink,
  Landmark,
  Phone,
  ShieldCheck,
} from 'lucide-react'

type ListItem = {
  schoolId: string
  name: string
  city: string | null
  state: string | null
  contactName: string | null
  contactEmail: string
  contactPhone: string | null
  schoolType: string | null
  status: string
  submittedAt: string | null
  ownershipType: string | null
  documentCount: number
  warnings: string[]
}

type Detail = {
  school: {
    id: string
    name: string
    address: string | null
    city: string | null
    state: string | null
    contactName: string | null
    contactEmail: string
    contactPhone: string | null
    schoolType: string | null
    website: string | null
    status: string
    reviewNote: string | null
  }
  submission: {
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
    status: string
    reviewNote: string | null
    submittedAt: string
    documents: Array<{ slot: string; label: string; name: string; url: string | null }>
  } | null
  history: Array<{ id: string; status: string; reviewNote: string | null; submittedAt: string; reviewedAt: string | null }>
  warnings: string[]
}

function statusLabel(status: string) {
  return status.replaceAll('_', ' ')
}

function ownershipLabel(value: string | null | undefined) {
  if (!value) return 'Not chosen'
  if (value === 'public') return 'Public school'
  if (value === 'faith') return 'Private school · Faith-based'
  if (value === 'community') return 'Private school · Community'
  if (value === 'other') return 'Private school · Other'
  return 'Private school'
}

export default function SchoolVerificationsAdmin() {
  const [items, setItems] = useState<ListItem[]>([])
  const [schemaNeeded, setSchemaNeeded] = useState(false)
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [detail, setDetail] = useState<Detail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [note, setNote] = useState('')
  const [manual, setManual] = useState(false)
  const [checklist, setChecklist] = useState({
    approvalMatch: false,
    cacMatch: false,
    authorizationMatch: false,
    callbackDone: false,
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadList = useCallback(async () => {
    const response = await fetch('/api/admin/school-verifications')
    const result = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(result.error || 'Unable to load school verifications.')
    setItems(result.items ?? [])
    setSchemaNeeded(Boolean(result.schemaNeeded))
    return result.items as ListItem[]
  }, [])

  useEffect(() => {
    loadList()
      .then((loaded) => {
        const firstPending = loaded.find((item) => item.status === 'pending_review') ?? loaded[0]
        if (firstPending) setSelectedId(firstPending.schoolId)
      })
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Unable to load school verifications.'))
      .finally(() => setLoading(false))
  }, [loadList])

  useEffect(() => {
    if (!selectedId) return
    let cancelled = false
    setDetailLoading(true)
    setNote('')
    setManual(false)
    setChecklist({ approvalMatch: false, cacMatch: false, authorizationMatch: false, callbackDone: false })
    fetch(`/api/admin/school-verifications/${selectedId}`)
      .then(async (response) => {
        const result = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(result.error || 'Unable to load this school.')
        return result as Detail
      })
      .then((loaded) => {
        if (!cancelled) setDetail(loaded)
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Unable to load this school.')
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedId])

  async function review(action: 'approve' | 'reject' | 'needs_more_info') {
    if (!selectedId || busy) return
    setBusy(true)
    setError('')
    setMessage('')
    const response = await fetch(`/api/admin/school-verifications/${selectedId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, note, checklist, manual }),
    })
    const result = await response.json().catch(() => ({}))
    setBusy(false)
    if (!response.ok) {
      setError(result.error || 'Unable to save this review.')
      return
    }
    setMessage(
      action === 'approve'
        ? 'School approved. Their Student Dashboard is now open.'
        : action === 'reject'
          ? 'School not approved. They can see your reason and send again.'
          : 'More information requested. They can see your message and send again.',
    )
    await loadList().catch(() => null)
    const refreshed = await fetch(`/api/admin/school-verifications/${selectedId}`)
      .then((res) => res.json().catch(() => null))
      .catch(() => null)
    if (refreshed?.school) setDetail(refreshed as Detail)
  }

  if (loading) return <p className="text-sm text-[#667069]">Loading school verifications…</p>

  if (schemaNeeded) {
    return (
      <div className="rounded-2xl border border-[#f0d9b5] bg-[#fff4e8] p-5 text-sm text-[#7a4a12]">
        School verification is waiting for the database update
        (<strong>20261224000003_school_verification.sql</strong>). Schools are not locked out before it runs.
      </div>
    )
  }

  const pendingCount = items.filter((item) => item.status === 'pending_review').length

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(280px,340px)_minmax(0,1fr)]">
      <section className="space-y-3">
        <p className="text-sm text-[#667069]">
          <strong className="text-[#17231b]">{pendingCount}</strong> waiting for review · {items.length} school
          {items.length === 1 ? '' : 's'} total. Schools waiting for checking are listed first.
        </p>
        {items.map((item) => (
          <button
            key={item.schoolId}
            type="button"
            onClick={() => setSelectedId(item.schoolId)}
            className={`w-full rounded-2xl border bg-white p-4 text-left transition active:scale-[.99] ${
              selectedId === item.schoolId ? 'border-[#17351f] shadow-sm' : 'border-[#dfe3da] hover:border-[#8ea992]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-bold leading-snug">{item.name}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#31583b]">
                  {item.ownershipType === 'public' ? <Landmark className="size-3.5" /> : <Building2 className="size-3.5" />}
                  {ownershipLabel(item.ownershipType)}
                </p>
                <p className="mt-1 truncate text-sm text-[#667069]">
                  {[item.city, item.state].filter(Boolean).join(', ') || 'Location not added'} · {item.contactName || item.contactEmail}
                </p>
                <p className="mt-1 text-xs text-[#667069]">
                  {item.submittedAt
                    ? `Sent ${new Date(item.submittedAt).toLocaleDateString()} · ${item.documentCount} document${item.documentCount === 1 ? '' : 's'}`
                    : 'No documents sent yet'}
                </p>
                {item.warnings.length > 0 && (
                  <p className="mt-2 flex items-start gap-1.5 text-xs font-semibold text-[#a55218]">
                    <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
                    {item.warnings.length} duplicate warning{item.warnings.length === 1 ? '' : 's'}
                  </p>
                )}
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold capitalize ${
                  item.status === 'approved'
                    ? 'bg-[#eff8d2] text-[#31583b]'
                    : item.status === 'pending_review'
                      ? 'bg-[#fff4e8] text-[#a55218]'
                      : item.status === 'rejected' || item.status === 'needs_more_info'
                        ? 'bg-[#fff0ee] text-[#a63c36]'
                        : 'bg-[#eff4ea] text-[#667069]'
                }`}
              >
                {statusLabel(item.status)}
              </span>
            </div>
          </button>
        ))}
        {!items.length && <p className="py-10 text-center text-sm text-[#667069]">No school accounts yet.</p>}
      </section>

      <section className="rounded-2xl border border-[#dfe3da] bg-white p-4 sm:p-6">
        {detailLoading && <p className="text-sm text-[#667069]">Loading school…</p>}
        {!detailLoading && !detail && <p className="text-sm text-[#667069]">Choose a school to check.</p>}
        {!detailLoading && detail && (
          <div className="space-y-6">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.08em] text-[#54725d]">
                {detail.submission?.ownershipType === 'public' || detail.school.schoolType === 'public'
                  ? <Landmark className="size-4" />
                  : <Building2 className="size-4" />}
                {ownershipLabel(detail.submission?.ownershipType ?? detail.school.schoolType)}
              </p>
              <h2 className="mt-1 text-xl font-bold leading-tight tracking-tight sm:text-2xl">{detail.school.name}</h2>
              <p className="mt-2 text-sm leading-6 text-[#667069]">
                {[detail.school.address, detail.school.city, detail.school.state].filter(Boolean).join(', ') || 'Address not added'}
                <br />
                {detail.school.contactName || 'Contact not added'} · {detail.school.contactEmail}
                {detail.school.contactPhone ? (
                  <>
                    {' · '}
                    <a className="font-bold text-[#31583b]" href={`tel:${detail.school.contactPhone}`}>
                      <Phone className="mr-1 inline size-3.5" />
                      {detail.school.contactPhone}
                    </a>
                  </>
                ) : null}
                {detail.school.website ? (
                  <>
                    <br />
                    <a className="font-bold text-[#31583b]" href={detail.school.website} target="_blank" rel="noreferrer">
                      {detail.school.website.replace(/^https?:\/\//, '')}
                    </a>
                  </>
                ) : null}
              </p>
              <p className="mt-3 text-sm">
                Status: <strong className="capitalize">{statusLabel(detail.school.status)}</strong>
                {detail.school.reviewNote ? <span className="text-[#667069]"> · {detail.school.reviewNote}</span> : null}
              </p>
            </div>

            {detail.warnings.length > 0 && (
              <div className="rounded-2xl border border-[#f0d9b5] bg-[#fff4e8] p-4">
                <h3 className="flex items-center gap-2 font-bold text-[#7a4a12]">
                  <CircleAlert className="size-4" /> Duplicate warnings — check, do not auto-reject
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#7a4a12]">
                  {detail.warnings.map((warning) => <li key={warning}>{warning}</li>)}
                </ul>
              </div>
            )}

            {detail.submission ? (
              <>
                <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                  {[
                    ['Approval / registration number', detail.submission.approvalNumber],
                    ['Issuing body', detail.submission.issuingBody],
                    ['Approval expiry / renewal', detail.submission.approvalExpiryDate],
                    ['CAC RC / BN number', detail.submission.cacNumber],
                    ['WAEC centre number', detail.submission.waecCentreNumber],
                    ['NECO centre number', detail.submission.necoCentreNumber],
                    ['State EMIS / school code', detail.submission.stateSchoolCode],
                    ['NAPPS membership ID', detail.submission.nappsId],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl bg-[#f7f8f3] p-3">
                      <span className="text-xs font-bold uppercase tracking-wide text-[#667069]">{label}</span>
                      <strong className="mt-1 block break-words">{value || 'Not provided'}</strong>
                    </div>
                  ))}
                </div>
                {detail.submission.notes && (
                  <p className="rounded-xl bg-[#f7f8f3] p-4 text-sm leading-6">
                    <strong>School note:</strong> {detail.submission.notes}
                  </p>
                )}
                <div>
                  <h3 className="font-bold">Documents</h3>
                  <p className="mt-1 text-xs text-[#667069]">
                    Private documents. Links expire in 10 minutes; reload this page for fresh links.
                  </p>
                  <ul className="mt-3 space-y-2">
                    {detail.submission.documents.map((doc) => (
                      <li key={doc.slot} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dfe3da] p-3 text-sm">
                        <span>
                          <strong>{doc.label}</strong>
                          <span className="block text-xs text-[#667069]">{doc.name}</span>
                        </span>
                        {doc.url ? (
                          <a
                            href={doc.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#17351f] px-3 font-bold text-[#d8ff63] transition active:scale-[.97]"
                          >
                            View <ExternalLink className="size-4" />
                          </a>
                        ) : (
                          <span className="text-xs font-semibold text-[#a63c36]">Link unavailable</span>
                        )}
                      </li>
                    ))}
                    {!detail.submission.documents.length && (
                      <li className="text-sm text-[#667069]">No documents sent with this record (manual/offline record).</li>
                    )}
                  </ul>
                </div>
              </>
            ) : (
              <p className="rounded-2xl bg-[#f7f8f3] p-4 text-sm leading-6 text-[#667069]">
                This school has not sent documents yet. If you already checked a known pilot
                school offline, you can manually approve below and write how it was checked.
              </p>
            )}

            <div className="border-t border-[#edf0e9] pt-5">
              <h3 className="flex items-center gap-2 font-bold">
                <ShieldCheck className="size-5 text-[#31583b]" /> Review checklist
              </h3>
              <div className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                {[
                  ['approvalMatch', 'Approval issuer, school name and address match'],
                  ['cacMatch', 'CAC name/address match, or difference explained'],
                  ['authorizationMatch', 'Authorization signer and contact person/email/phone match'],
                  ['callbackDone', 'Callback to the school phone number done'],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-start gap-2 rounded-xl bg-[#f7f8f3] p-3">
                    <input
                      type="checkbox"
                      className="mt-0.5 size-4 accent-[#17351f]"
                      checked={checklist[key as keyof typeof checklist]}
                      onChange={(event) =>
                        setChecklist((current) => ({ ...current, [key]: event.target.checked }))
                      }
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <label className="mt-4 flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 accent-[#17351f]"
                  checked={manual}
                  onChange={(event) => setManual(event.target.checked)}
                />
                <span>
                  <strong>Manual approval.</strong> Documents were checked offline (for a known pilot
                  school). A note explaining the offline check is required and is recorded.
                </span>
              </label>

              <label className="mt-4 block text-sm font-semibold">
                Review note
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  rows={3}
                  placeholder="Required for reject, request more information, and manual approval. The school sees this message."
                  className="mt-2 w-full rounded-xl border border-[#dfe3da] p-3 font-normal outline-none focus:border-[#6c8d75]"
                />
              </label>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => review('approve')}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#17351f] px-4 text-sm font-bold text-[#d8ff63] transition active:scale-[.97] disabled:opacity-50"
                >
                  <BadgeCheck className="size-4" /> Approve school
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => review('needs_more_info')}
                  className="h-11 rounded-xl border border-[#d8b26a] bg-[#fff4e8] px-4 text-sm font-bold text-[#7a4a12] transition active:scale-[.97] disabled:opacity-50"
                >
                  Request more information
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => review('reject')}
                  className="h-11 rounded-xl border border-[#e3b3ae] bg-[#fff0ee] px-4 text-sm font-bold text-[#a63c36] transition active:scale-[.97] disabled:opacity-50"
                >
                  Reject
                </button>
              </div>
              {message && <p role="status" className="mt-3 text-sm font-medium text-emerald-700">{message}</p>}
              {error && <p role="alert" className="mt-3 text-sm font-medium text-red-600">{error}</p>}
            </div>

            {detail.history.length > 1 && (
              <div className="border-t border-[#edf0e9] pt-5">
                <h3 className="font-bold">Review history</h3>
                <ul className="mt-2 space-y-2 text-sm text-[#667069]">
                  {detail.history.map((item) => (
                    <li key={item.id}>
                      <strong className="capitalize text-[#17231b]">{statusLabel(item.status)}</strong>
                      {' · sent '}{new Date(item.submittedAt).toLocaleDateString()}
                      {item.reviewedAt ? ` · reviewed ${new Date(item.reviewedAt).toLocaleDateString()}` : ''}
                      {item.reviewNote ? ` · ${item.reviewNote}` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
