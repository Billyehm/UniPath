'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, CalendarDays, Check, Circle, ExternalLink, FileCheck2, Printer, ShieldCheck, UploadCloud } from 'lucide-react'
import Toast from '@/components/Toast'
import EpinPurchasePanel from '@/components/dashboard/EpinPurchasePanel'
import { guidedStages } from '@/lib/guided-journey'
import { UploadInfoButton } from '@/components/UploadInfo'
import { guidedStageGuides } from '@/lib/upload-guides'

type ProofDocument = { id: string; documentType: string; originalName: string; status: string }
type ProgressRow = { stageId: string; completed: boolean; checkedItems: string[] }

const storageKey = 'unipath-guided-journey-v1'

const checkStatusLabels: Record<string, string> = {
  pending: 'Checking',
  approved: 'Checked OK',
  rejected: 'Not correct',
  resubmission_requested: 'Send a clearer copy',
}

export default function GuidedJourney({ initialProgress, proofDocuments }: { initialProgress: ProgressRow[]; proofDocuments: ProofDocument[] }) {
  const [completed, setCompleted] = useState<Set<string>>(() => new Set(initialProgress.filter((row) => row.completed).map((row) => row.stageId)))
  const [checked, setChecked] = useState<Record<string, string[]>>(() => Object.fromEntries(initialProgress.map((row) => [row.stageId, row.checkedItems])))
  const [activeId, setActiveId] = useState(() => guidedStages.find((stage) => !initialProgress.some((row) => row.stageId === stage.id && row.completed))?.id ?? guidedStages[guidedStages.length - 1].id)
  const [busyStage, setBusyStage] = useState('')
  const [error, setError] = useState('')
  const [savedOnDevice, setSavedOnDevice] = useState(false)
  const checklistHeadingRef = useRef<HTMLHeadingElement>(null)

  const activeStage = guidedStages.find((stage) => stage.id === activeId) ?? guidedStages[0]
  const activeIndex = guidedStages.findIndex((stage) => stage.id === activeStage.id)
  const percent = Math.round((completed.size / guidedStages.length) * 100)
  const proofByStage = useMemo(() => {
    const map = new Map<string, ProofDocument>()
    for (const stage of guidedStages) {
      const document = proofDocuments.find((item) => item.documentType.toLowerCase() === `guided journey: ${stage.title}`.toLowerCase())
      if (document) map.set(stage.id, document)
    }
    return map
  }, [proofDocuments])
  const [uploadedProof, setUploadedProof] = useState<Record<string, string>>({})

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey)
      if (!raw) return
      const local = JSON.parse(raw) as ProgressRow[]
      if (!Array.isArray(local)) return
      setCompleted((current) => new Set([...current, ...local.filter((row) => row.completed).map((row) => row.stageId)]))
      setChecked((current) => ({ ...Object.fromEntries(local.map((row) => [row.stageId, row.checkedItems ?? []])), ...current }))
    } catch {
      // Saved device progress is optional.
    }
  }, [])

  function saveOnDevice(nextCompleted: Set<string>, nextChecked: Record<string, string[]>) {
    const rows = guidedStages.map((stage) => ({ stageId: stage.id, completed: nextCompleted.has(stage.id), checkedItems: nextChecked[stage.id] ?? [] }))
    window.localStorage.setItem(storageKey, JSON.stringify(rows))
    setSavedOnDevice(true)
  }

  async function persist(stageId: string, nextCompleted: Set<string>, nextChecked: Record<string, string[]>) {
    saveOnDevice(nextCompleted, nextChecked)
    try {
      const response = await fetch('/api/guided-progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stageId, completed: nextCompleted.has(stageId), checkedItems: nextChecked[stageId] ?? [] }),
      })
      if (response.ok) setSavedOnDevice(false)
    } catch {
      // Device copy remains available until account saving is ready.
    }
  }

  function toggleChecked(item: string) {
    const current = checked[activeStage.id] ?? []
    const nextItems = current.includes(item) ? current.filter((value) => value !== item) : [...current, item]
    const nextChecked = { ...checked, [activeStage.id]: nextItems }
    setChecked(nextChecked)
    void persist(activeStage.id, completed, nextChecked)
  }

  function selectStage(stageId: string) {
    setActiveId(stageId)
    // On stacked layouts the stage list sits above the detail, so take the
    // student straight down to the checklist for the stage they tapped.
    if (window.innerWidth <= 980) {
      window.requestAnimationFrame(() => {
        checklistHeadingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
    }
  }

  function toggleCompleted() {
    const nextCompleted = new Set(completed)
    if (nextCompleted.has(activeStage.id)) nextCompleted.delete(activeStage.id)
    else nextCompleted.add(activeStage.id)
    setCompleted(nextCompleted)
    void persist(activeStage.id, nextCompleted, checked)
    if (nextCompleted.has(activeStage.id) && activeIndex < guidedStages.length - 1) selectStage(guidedStages[activeIndex + 1].id)
  }

  function markStageDone(stageId: string) {
    if (completed.has(stageId)) return
    const nextCompleted = new Set(completed)
    nextCompleted.add(stageId)
    setCompleted(nextCompleted)
    void persist(stageId, nextCompleted, checked)
  }

  async function uploadProof(file: File | null) {
    if (!file) return
    setBusyStage(activeStage.id)
    setError('')
    const form = new FormData()
    form.set('documentType', `Guided journey: ${activeStage.title}`)
    form.set('file', file)
    try {
      const response = await fetch('/api/documents', { method: 'POST', body: form })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error || 'Sending failed. Try again.')
      setUploadedProof((current) => ({ ...current, [activeStage.id]: file.name }))
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Sending failed. Try again.')
    } finally {
      setBusyStage('')
    }
  }

  const proofName = uploadedProof[activeStage.id] ?? proofByStage.get(activeStage.id)?.originalName
  const proofStatus = uploadedProof[activeStage.id]
    ? 'Checking'
    : checkStatusLabels[proofByStage.get(activeStage.id)?.status ?? 'pending'] ?? 'Checking'
  const proofBusy = busyStage === activeStage.id
  const activeChecked = checked[activeStage.id] ?? []

  return (
    <div className="guided-journey">
      <section className="adm-card guided-summary">
        <div>
          <span className="card-eyebrow">2027 admission journey</span>
          <h2>{completed.size} of {guidedStages.length} stages done</h2>
          <p className="helper-note">Follow the stages in order. Do and pay for official steps on the JAMB or school site yourself. Cyber café: printing and scanning only. Biometrics: accredited centre only.</p>
          <div className="progress-track guided-progress"><span className="progress-fill" style={{ width: `${percent}%` }} /></div>
        </div>
        <div className="guided-summary-actions">
          {savedOnDevice ? <span className="status-badge status-processing"><ShieldCheck />Saved on this device</span> : null}
          <button className="adm-button button-secondary" type="button" onClick={() => window.print()}><Printer />Print pack</button>
        </div>
      </section>

      <div className="guided-layout">
        <nav className="adm-card guided-stage-list" aria-label="Guided journey stages">
          {guidedStages.map((stage, index) => {
            const done = completed.has(stage.id)
            return (
              <button key={stage.id} type="button" className={`guided-stage-row ${stage.id === activeId ? 'active' : ''}`} onClick={() => selectStage(stage.id)}>
                <span className={`guided-stage-number ${done ? 'done' : ''}`}>{done ? <Check /> : index + 1}</span>
                <span><strong>{stage.title}</strong><small>{stage.deadline}</small></span>
                <ArrowRight />
              </button>
            )
          })}
        </nav>

        <section className="adm-card guided-stage-detail">
          <div className="guided-stage-heading">
            <div>
              <span className="card-eyebrow">Stage {activeIndex + 1} of {guidedStages.length}</span>
              <h2>{activeStage.title}</h2>
            </div>
            <span className={`status-badge ${completed.has(activeStage.id) ? 'status-completed' : 'status-action-needed'}`}>{completed.has(activeStage.id) ? <Check /> : <Circle />}{completed.has(activeStage.id) ? 'Done' : 'Action needed'}</span>
          </div>
          <div className="guided-explainer">
            <p><strong>What happens here:</strong> {activeStage.summary}</p>
            <p><strong>Where:</strong> {activeStage.where}</p>
            {activeStage.safetyNote ? <p className="helper-note">{activeStage.safetyNote}</p> : null}
          </div>

          <div className="guided-facts">
            <div><CalendarDays /><span><small>Deadline</small><strong>{activeStage.deadline}</strong></span></div>
            {activeStage.feeLabel ? <div><FileCheck2 /><span><small>Official fee</small><strong>{activeStage.feeLabel}</strong></span></div> : null}
            <div><Printer /><span><small>Cyber café</small><strong>{activeStage.partnerTask}</strong></span></div>
          </div>

          <h3 ref={checklistHeadingRef} className="guided-checklist-heading">Get these ready</h3>
          <div className="guided-checklist">
            {activeStage.prepare.map((item) => {
              const isChecked = activeChecked.includes(item)
              return (
                <button key={item} type="button" className={isChecked ? 'checked' : ''} onClick={() => toggleChecked(item)} aria-pressed={isChecked}>
                  <span>{isChecked ? <Check /> : <Circle />}</span>{item}
                </button>
              )
            })}
          </div>

          {activeStage.id === 'epin' ? <EpinPurchasePanel onDelivered={() => markStageDone('epin')} /> : null}

          <h3>Do the official step</h3>
          {activeStage.external ? <p className="helper-note">Opens the official site. Enter your password, OTP and payment details there yourself, then come back here.</p> : null}
          {activeStage.external ? (
            <a className="adm-button button-primary guided-official-button" href={activeStage.officialUrl} target="_blank" rel="noreferrer">{activeStage.officialLabel}<ExternalLink /></a>
          ) : (
            <Link className="adm-button button-primary guided-official-button" href={activeStage.officialUrl}>{activeStage.officialLabel}<ArrowRight /></Link>
          )}

          <div className="up-attach-heading-row">
            <h3 className="guided-attach-heading">
              <UploadInfoButton guide={guidedStageGuides[activeStage.id]} text="Tap to see exactly what to attach" />
            </h3>
            <span className="optional-pill">Optional</span>
          </div>
          <p className="helper-note">Optional. Only attach if you want UniPath to check it. You can skip this and still mark the stage done.</p>
          {proofName ? (
            <div className="sent-checking-card">
              <span className="sent-checking-icon"><Check /></span>
              <div className="sent-checking-copy">
                <strong>Sent for checking</strong>
                <small>{proofName}</small>
                <small>Status: {proofBusy ? 'Sending…' : proofStatus}</small>
              </div>
              <label className={`adm-button button-secondary sent-again-button ${proofBusy ? 'is-disabled' : ''}`}>
                <UploadCloud />{proofBusy ? 'Sending…' : 'Send again'}
                <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" disabled={proofBusy} onChange={(event) => { const file = event.target.files?.[0] ?? null; event.target.value = ''; void uploadProof(file) }} />
              </label>
            </div>
          ) : (
            <label className={`guided-proof-upload ${proofBusy ? 'is-disabled' : ''}`}>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" disabled={proofBusy} onChange={(event) => { const file = event.target.files?.[0] ?? null; event.target.value = ''; void uploadProof(file) }} />
              <span className="upload-icon"><UploadCloud /></span>
              <strong>{proofBusy ? 'Sending…' : activeStage.proofLabel}</strong>
              <small>{proofBusy ? 'Please wait' : 'Tap to send PDF, JPG, PNG or WebP for checking'}</small>
            </label>
          )}

          <p className="helper-note guided-done-note">Mark done only after the official step. Marking done here does not do the official step for you.</p>
          <div className="guided-stage-actions">
            <button className="adm-button button-secondary" type="button" disabled={activeIndex === 0} onClick={() => selectStage(guidedStages[activeIndex - 1].id)}>Previous</button>
            <button className="adm-button button-primary" type="button" onClick={toggleCompleted}>{completed.has(activeStage.id) ? 'Mark not done' : 'Mark done'}<Check /></button>
            <button className="adm-button button-secondary" type="button" disabled={activeIndex === guidedStages.length - 1} onClick={() => selectStage(guidedStages[activeIndex + 1].id)}>Next<ArrowRight /></button>
          </div>
        </section>
      </div>
      {error ? <Toast message={error} onDismiss={() => setError('')} /> : null}
    </div>
  )
}
