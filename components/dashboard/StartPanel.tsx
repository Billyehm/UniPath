'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Building2, Check, CreditCard, FileCheck2, Gift } from 'lucide-react'
import Toast from '@/components/Toast'

type AccessData = {
  access: { active: boolean; source: 'individual' | 'school' | null; schoolName: string | null }
  stages: { documents: number; institutions: number; paymentReady: boolean }
}

export default function StartPanel() {
  const [data, setData] = useState<AccessData | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/access')
      .then(async (response) => {
        const result = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(result.error || 'Unable to load access.')
        setData(result)
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load access.'))
  }, [])

  if (!data) return <section className="adm-card school-card"><span className="spinner" />{error && <Toast message={error} onDismiss={() => setError('')} />}</section>

  const freePass = data.access.active && data.access.source === 'school'
  const paid = data.access.active && data.access.source === 'individual'

  return (
    <div className="school-stack">
      <section className="adm-card school-card">
        <div className="school-heading">
          <span className="school-icon"><Gift /></span>
          <div>
            <p className="eyebrow-dark">Access</p>
            <h2>{freePass ? 'Free pass active' : paid ? 'Full access active' : 'Individual access'}</h2>
          </div>
          <span className="badge">{freePass ? data.access.schoolName || 'School' : paid ? 'Paid' : 'Payment pending'}</span>
        </div>
        <p className="helper-note">{freePass ? 'Your school added your email and paid for your group, so UniPath is free for you. Use the same email your school used.' : paid ? 'Your individual UniPath access is active.' : 'Finish the steps below. Payment here is for UniPath access only. It is not JAMB fee and it is not school fees.'}</p>
      </section>

      <section className="adm-card school-card">
        <h2>Your 3 steps</h2><p className="helper-note">Do them in order. A step shows Done when UniPath can see it is complete.</p>
        <div className="start-stage-list">
          <article className="start-stage">
            <span className="start-stage-icon"><FileCheck2 /></span>
            <span><strong>Documents</strong><small>O’level or A’level result · {data.stages.documents} uploaded. Upload from your checklist or Guided Journey proof.</small></span>
            {data.stages.documents > 0 ? <span className="badge referral-status-delivered"><Check />Done</span> : <Link className="adm-button button-secondary" href="/dashboard/requirements">Add document</Link>}
          </article>
          <article className="start-stage">
            <span className="start-stage-icon"><Building2 /></span>
            <span><strong>Institutions</strong><small>{data.stages.institutions} of 3 selected. UniPath will show news for these schools.</small></span>
            {data.stages.institutions >= 3 ? <span className="badge referral-status-delivered"><Check />Done</span> : <Link className="adm-button button-secondary" href="/dashboard/my-institutions">Choose</Link>}
          </article>
          <article className="start-stage">
            <span className="start-stage-icon"><CreditCard /></span>
            <span><strong>Payment</strong><small>{freePass ? 'Free pass from your school. Nothing to pay here.' : paid ? 'Paid. Your access is active.' : data.stages.paymentReady ? 'Ready. Check the amount before you pay.' : 'Locked until documents and 3 institutions are done.'}</small></span>
            {freePass || paid ? <span className="badge referral-status-delivered"><Check />Done</span> : data.stages.paymentReady ? <Link className="adm-button button-primary" href="/dashboard/payment">Pay</Link> : <span className="badge">Locked</span>}
          </article>
        </div>
      </section>
      {error && <Toast message={error} onDismiss={() => setError('')} />}
    </div>
  )
}
