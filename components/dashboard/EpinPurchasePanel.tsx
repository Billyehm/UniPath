'use client'

import { useEffect, useState } from 'react'
import { CheckCircle2, RefreshCw, ShieldCheck, TicketCheck } from 'lucide-react'
import Toast from '@/components/Toast'

type Variation = { code: 'utme-no-mock' | 'utme-mock'; name: string; amountKobo: number }
type OrderState = { requestId: string; status: string; message?: string; simulated?: boolean }

function formatNaira(kobo: number) {
  return `₦${(kobo / 100).toLocaleString('en-NG')}`
}

export default function EpinPurchasePanel({ onDelivered }: { onDelivered: () => void }) {
  const [variations, setVariations] = useState<Variation[]>([
    { code: 'utme-no-mock', name: 'UTME PIN (without mock)', amountKobo: 720000 },
    { code: 'utme-mock', name: 'UTME PIN (with mock)', amountKobo: 870000 },
  ])
  const [variationCode, setVariationCode] = useState<Variation['code']>('utme-no-mock')
  const [profileCode, setProfileCode] = useState('')
  const [phone, setPhone] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [order, setOrder] = useState<OrderState | null>(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [simulated, setSimulated] = useState(false)

  useEffect(() => {
    fetch('/api/epin/variations')
      .then(async (response) => {
        const result = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(result.error || 'Could not load e-PIN options.')
        setVariations(result.variations)
        setSimulated(Boolean(result.simulated))
      })
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Could not load e-PIN options.'))
  }, [])

  const selected = variations.find((item) => item.code === variationCode) ?? variations[0]

  async function verify() {
    setBusy('verify')
    setError('')
    setCustomerName('')
    try {
      const response = await fetch('/api/epin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileCode, variationCode }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok || !result.valid) throw new Error(result.error || result.message || 'Profile verification failed.')
      setCustomerName(result.customerName)
      setSimulated(Boolean(result.simulated))
    } catch (verifyError) {
      setError(verifyError instanceof Error ? verifyError.message : 'Profile verification failed.')
    } finally {
      setBusy('')
    }
  }

  async function purchase() {
    setBusy('purchase')
    setError('')
    try {
      const response = await fetch('/api/epin/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileCode, phone, variationCode }),
      })
      const result = await response.json().catch(() => ({}))
      if (result.requestId) setOrder(result)
      if (!response.ok && result.status !== 'pending') throw new Error(result.error || result.message || 'e-PIN purchase failed.')
      if (result.status === 'delivered') onDelivered()
      if (result.status === 'pending') setError(result.error || 'Purchase is pending. Check status before trying again.')
    } catch (purchaseError) {
      setError(purchaseError instanceof Error ? purchaseError.message : 'e-PIN purchase failed.')
    } finally {
      setBusy('')
    }
  }

  async function checkStatus() {
    if (!order) return
    setBusy('status')
    setError('')
    try {
      const response = await fetch('/api/epin/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId: order.requestId }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error || 'Could not check e-PIN status.')
      setOrder(result)
      if (result.status === 'delivered') onDelivered()
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : 'Could not check e-PIN status.')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="epin-panel">
      <div className="epin-panel-heading">
        <span className="epin-panel-icon"><TicketCheck /></span>
        <div><h3>Buy e-PIN in UniPath</h3><p className="helper-note">This is still sandbox test mode. It does not buy a real JAMB e-PIN and no real PIN will be sent. For a real e-PIN, use an authorised seller and confirm your profile name before paying.</p><span className="status-badge status-processing"><ShieldCheck />{simulated ? 'Sandbox simulation' : 'VTpass sandbox'}</span></div>
      </div>

      <div className="epin-options" role="radiogroup" aria-label="e-PIN type">
        {variations.map((variation) => (
          <button key={variation.code} type="button" role="radio" aria-checked={variationCode === variation.code} className={variationCode === variation.code ? 'selected' : ''} onClick={() => { setVariationCode(variation.code); setCustomerName(''); setOrder(null) }}>
            <span>{variation.name}</span><strong>{formatNaira(variation.amountKobo)}</strong>
          </button>
        ))}
      </div>

      <div className="epin-form-grid">
        <label>JAMB profile code<input inputMode="numeric" autoComplete="off" maxLength={10} value={profileCode} onChange={(event) => { setProfileCode(event.target.value.replace(/\D/g, '')); setCustomerName('') }} placeholder="0123456789" /></label>
        <label>Your phone number<input inputMode="tel" autoComplete="tel" maxLength={13} value={phone} onChange={(event) => setPhone(event.target.value.replace(/[^\d+]/g, ''))} placeholder="08012345678" /></label>
      </div>

      {customerName ? <div className="epin-verified"><CheckCircle2 /><span><small>Profile name</small><strong>{customerName}</strong></span></div> : null}
      {order ? <div className={`epin-order-status ${order.status}`}><strong>{order.status === 'delivered' ? 'e-PIN delivered' : `Status: ${order.status}`}</strong><small>{order.requestId}</small></div> : null}

      <div className="epin-actions">
        <button className="adm-button button-secondary" type="button" disabled={busy !== '' || profileCode.length !== 10} onClick={() => void verify()}>{busy === 'verify' ? <><span className="spinner" />Verifying…</> : 'Check profile name'}</button>
        <button className="adm-button button-primary" type="button" disabled={busy !== '' || !customerName || phone.length < 11 || order?.status === 'delivered'} onClick={() => void purchase()}>{busy === 'purchase' ? <><span className="spinner" />Buying…</> : `Test sandbox e-PIN · ${selected ? formatNaira(selected.amountKobo) : ''}`}</button>
        {order && order.status !== 'delivered' ? <button className="adm-button button-secondary" type="button" disabled={busy !== ''} onClick={() => void checkStatus()}><RefreshCw />Check status</button> : null}
      </div>
      {error ? <Toast message={error} onDismiss={() => setError('')} /> : null}
    </div>
  )
}
