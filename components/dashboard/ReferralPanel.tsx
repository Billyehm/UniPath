'use client'

import { useEffect, useState } from 'react'
import { Check, Copy, Gift, Share2 } from 'lucide-react'
import Toast from '@/components/Toast'

type Reward = {
  id: string
  amount_kobo: number
  status: string
  network: string | null
  claim_phone_last4: string | null
  created_at: string
  delivered_at: string | null
}

type ReferralData = {
  code: string
  link: string
  rewardAmountKobo: number
  environment: string
  simulated: boolean
  rewards: Reward[]
  totals: { invited: number; qualified: number; available: number; delivered: number }
}

const networks = [
  { value: 'mtn', label: 'MTN' },
  { value: 'airtel', label: 'Airtel' },
  { value: 'glo', label: 'Glo' },
  { value: 'etisalat', label: 'T2 / 9mobile' },
]

function statusLabel(status: string) {
  if (status === 'available') return 'Available'
  if (status === 'delivered') return 'Delivered'
  if (status === 'failed') return 'Failed'
  if (status === 'pending' || status === 'processing') return 'Pending'
  return status
}

export default function ReferralPanel() {
  const [data, setData] = useState<ReferralData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [claiming, setClaiming] = useState('')
  const [forms, setForms] = useState<Record<string, { network: string; phone: string }>>({})

  async function load() {
    setLoading(true)
    const storedCode = window.localStorage.getItem('unipath_referral_code')
    if (storedCode) {
      await fetch('/api/referrals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: storedCode }),
      }).catch(() => null)
      window.localStorage.removeItem('unipath_referral_code')
    }
    const response = await fetch('/api/referrals')
    const result = await response.json().catch(() => ({}))
    setLoading(false)
    if (!response.ok) {
      setError(result.error || 'Unable to load referral rewards.')
      return
    }
    setData(result)
  }

  useEffect(() => { void load() }, [])

  async function copyLink() {
    if (!data) return
    await navigator.clipboard.writeText(data.link)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }

  async function claim(reward: Reward) {
    const form = forms[reward.id] || { network: 'mtn', phone: '' }
    setClaiming(reward.id)
    setError('')
    const response = await fetch('/api/referrals/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rewardId: reward.id, network: form.network, phone: form.phone }),
    })
    const result = await response.json().catch(() => ({}))
    setClaiming('')
    if (!response.ok && result.status !== 'pending') {
      setError(result.error || result.message || 'Unable to claim airtime.')
    }
    await load()
  }

  async function checkStatus(reward: Reward) {
    setClaiming(reward.id)
    setError('')
    const response = await fetch('/api/referrals/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rewardId: reward.id }),
    })
    const result = await response.json().catch(() => ({}))
    setClaiming('')
    if (!response.ok) setError(result.error || 'Unable to check airtime status.')
    await load()
  }

  if (loading && !data) return <section className="adm-card referral-card"><span className="spinner" /></section>
  if (!data) return <section className="adm-card referral-card"><h2>Referral rewards</h2>{error && <Toast message={error} onDismiss={() => setError('')} />}</section>

  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`Join UniPath with my referral link: ${data.link}`)}`

  return (
    <div className="referral-stack">
      <section className="adm-card referral-card">
        <div className="referral-heading">
          <span className="referral-icon"><Gift /></span>
          <div>
            <p className="eyebrow-dark">Referral rewards</p>
            <h2>₦100 airtime</h2>
          </div>
          <span className="badge">{data.simulated ? 'Sandbox simulation' : data.environment === 'sandbox' ? 'VTpass sandbox' : 'Live'}</span>
        </div>
        <ol className="simple-steps">
          <li><strong>Share your link</strong><span>Send it to a new student. The student must join with your link.</span></li>
          <li><strong>Student verifies and pays</strong><span>Your friend must complete verification and payment. A school free pass alone does not earn you airtime.</span></li>
          <li><strong>Claim ₦100 airtime</strong><span>When the reward shows Available, choose your network and phone number below.</span></li>
        </ol>
        <p className="helper-note">One new student can earn you airtime once. The same phone number cannot be used again and again. You cannot refer yourself. {data.simulated || data.environment === 'sandbox' ? 'Airtime is still in sandbox test mode, so a claim now will not send real airtime yet.' : ''}</p>
        <div className="referral-link-row">
          <input value={data.link} readOnly aria-label="Referral link" />
          <button className="adm-button button-secondary" type="button" onClick={copyLink}>{copied ? <Check /> : <Copy />}{copied ? 'Copied' : 'Copy link'}</button>
          <a className="adm-button button-primary" href={whatsapp} target="_blank" rel="noreferrer"><Share2 />WhatsApp</a>
        </div>
        <div className="referral-stats">
          <div><small>Invited</small><strong>{data.totals.invited}</strong></div>
          <div><small>Qualified</small><strong>{data.totals.qualified}</strong></div>
          <div><small>Available</small><strong>{data.totals.available}</strong></div>
          <div><small>Delivered</small><strong>{data.totals.delivered}</strong></div>
        </div>
      </section>

      <section className="adm-card referral-card">
        <h2>Your rewards</h2><p className="helper-note">Available means you can claim. Pending means wait and check status, do not claim again. Delivered means the airtime has been sent.</p>
        {!data.rewards.length && <div className="no-file">No rewards yet. Share your link above. A reward will appear after your invited student verifies and pays.</div>}
        <div className="referral-reward-list">
          {data.rewards.map((reward) => {
            const form = forms[reward.id] || { network: 'mtn', phone: '' }
            const claimable = reward.status === 'available' || reward.status === 'failed'
            const pending = reward.status === 'pending' || reward.status === 'processing'
            return (
              <article className="referral-reward" key={reward.id}>
                <div className="referral-reward-heading">
                  <strong>₦{(reward.amount_kobo / 100).toLocaleString('en-NG')} airtime</strong>
                  <span className={`badge referral-status-${reward.status}`}>{statusLabel(reward.status)}</span>
                </div>
                {reward.claim_phone_last4 && <small>{reward.network?.toUpperCase()} · ****{reward.claim_phone_last4}</small>}
                {claimable && (
                  <div className="referral-claim-grid">
                    <label>Network
                      <select value={form.network} onChange={(event) => setForms((current) => ({ ...current, [reward.id]: { ...form, network: event.target.value } }))}>
                        {networks.map((network) => <option key={network.value} value={network.value}>{network.label}</option>)}
                      </select>
                    </label>
                    <label>Phone number for the airtime
                      <input inputMode="tel" autoComplete="tel" value={form.phone} onChange={(event) => setForms((current) => ({ ...current, [reward.id]: { ...form, phone: event.target.value } }))} />
                    </label>
                    <button className="adm-button button-primary" type="button" disabled={claiming === reward.id} onClick={() => claim(reward)}>
                      {claiming === reward.id ? <><span className="spinner" />Sending…</> : 'Claim airtime'}
                    </button>
                  </div>
                )}
                {pending && (
                  <button className="adm-button button-secondary" type="button" disabled={claiming === reward.id} onClick={() => checkStatus(reward)}>
                    {claiming === reward.id ? <><span className="spinner" />Checking…</> : 'Check status'}
                  </button>
                )}
              </article>
            )
          })}
        </div>
      </section>
      {error && <Toast message={error} onDismiss={() => setError('')} />}
    </div>
  )
}
