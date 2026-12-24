'use client'

import { FormEvent, useEffect, useState } from 'react'
import { BadgeCheck, MapPin, Pencil, Plus, Trash2 } from 'lucide-react'
import Toast from '@/components/Toast'
import type { AccreditedCentre } from '@/lib/accredited-centres'

type FormState = {
  id: string
  name: string
  contactName: string
  phone: string
  whatsapp: string
  email: string
  address: string
  city: string
  state: string
  latitude: string
  longitude: string
  googleMapsUrl: string
  services: string
  notes: string
  isVerified: boolean
  isActive: boolean
  sortOrder: string
}

const emptyForm: FormState = {
  id: '', name: '', contactName: '', phone: '', whatsapp: '', email: '', address: '', city: '', state: '',
  latitude: '', longitude: '', googleMapsUrl: '', services: 'Biometric registration, UTME', notes: '',
  isVerified: false, isActive: true, sortOrder: '0',
}

function toForm(centre: AccreditedCentre): FormState {
  return {
    id: centre.id,
    name: centre.name,
    contactName: centre.contact_name ?? '',
    phone: centre.phone,
    whatsapp: centre.whatsapp ?? '',
    email: centre.email ?? '',
    address: centre.address,
    city: centre.city,
    state: centre.state,
    latitude: centre.latitude == null ? '' : String(centre.latitude),
    longitude: centre.longitude == null ? '' : String(centre.longitude),
    googleMapsUrl: centre.google_maps_url ?? '',
    services: (centre.services ?? []).join(', '),
    notes: centre.notes ?? '',
    isVerified: centre.is_verified,
    isActive: centre.is_active,
    sortOrder: String(centre.sort_order ?? 0),
  }
}

function payload(form: FormState) {
  return {
    ...form,
    latitude: form.latitude === '' ? null : Number(form.latitude),
    longitude: form.longitude === '' ? null : Number(form.longitude),
    sortOrder: Number(form.sortOrder || 0),
  }
}

export default function AccreditedCentresManager() {
  const [centres, setCentres] = useState<AccreditedCentre[]>([])
  const [form, setForm] = useState<FormState>(emptyForm)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [setupNeeded, setSetupNeeded] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function load() {
    setLoading(true)
    const response = await fetch('/api/accredited-centres?all=1')
    const result = await response.json().catch(() => ({}))
    setLoading(false)
    if (!response.ok) {
      setError(result.error || 'Could not load accredited centres.')
      return
    }
    setCentres(result.centres ?? [])
    setSetupNeeded(Boolean(result.setupNeeded))
  }

  useEffect(() => { void load() }, [])

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    setBusy(true); setError(''); setMessage('')
    const response = await fetch('/api/accredited-centres', {
      method: form.id ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload(form)),
    })
    const result = await response.json().catch(() => ({}))
    setBusy(false)
    if (!response.ok) {
      setError(result.error || 'Could not save this centre.')
      if (result.setupNeeded) setSetupNeeded(true)
      return
    }
    setMessage(form.id ? 'Centre updated.' : 'Centre added. Students can now see it if it is active.')
    setForm(emptyForm)
    await load()
  }

  async function saveCentre(centre: AccreditedCentre, changes: Partial<FormState>) {
    setBusy(true); setError(''); setMessage('')
    const next = { ...toForm(centre), ...changes }
    const response = await fetch('/api/accredited-centres', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload(next)),
    })
    const result = await response.json().catch(() => ({}))
    setBusy(false)
    if (!response.ok) {
      setError(result.error || 'Could not update this centre.')
      return
    }
    setMessage('Centre updated.')
    await load()
  }

  async function remove(centre: AccreditedCentre) {
    if (!window.confirm(`Delete ${centre.name}? Students will no longer see it.`)) return
    setBusy(true); setError(''); setMessage('')
    const response = await fetch('/api/accredited-centres', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: centre.id }),
    })
    const result = await response.json().catch(() => ({}))
    setBusy(false)
    if (!response.ok) {
      setError(result.error || 'Could not delete this centre.')
      return
    }
    if (form.id === centre.id) setForm(emptyForm)
    setMessage('Centre deleted.')
    await load()
  }

  return (
    <div className="centre-admin-stack">
      {setupNeeded && <section className="adm-card centre-admin-alert"><strong>Setup needed first.</strong><p>Run <code>supabase/migrations/20261224000000_accredited_centres.sql</code> in Supabase, then refresh this page. Students currently see an honest empty list.</p></section>}
      {message && <p className="save-success">{message}</p>}

      <section className="adm-card centre-admin-card">
        <div className="centre-admin-heading"><span><MapPin /></span><div><h2>{form.id ? 'Edit centre' : 'Add a centre'}</h2><p>Only add real centres you have checked. Students will call, WhatsApp and travel using these details.</p></div></div>
        <form className="centre-admin-form" onSubmit={save}>
          <label>Centre name *<input value={form.name} onChange={(e) => update('name', e.target.value)} required placeholder="Example CBT Centre" /></label>
          <label>Contact person<input value={form.contactName} onChange={(e) => update('contactName', e.target.value)} placeholder="Name students should ask for" /></label>
          <label>Phone *<input value={form.phone} onChange={(e) => update('phone', e.target.value)} required inputMode="tel" placeholder="08012345678" /></label>
          <label>WhatsApp number<input value={form.whatsapp} onChange={(e) => update('whatsapp', e.target.value)} inputMode="tel" placeholder="Leave empty to use phone" /></label>
          <label>Email<input value={form.email} onChange={(e) => update('email', e.target.value)} type="email" placeholder="centre@example.com" /></label>
          <label>City *<input value={form.city} onChange={(e) => update('city', e.target.value)} required placeholder="Uyo" /></label>
          <label>State *<input value={form.state} onChange={(e) => update('state', e.target.value)} required placeholder="Akwa Ibom" /></label>
          <label>Sort order<input value={form.sortOrder} onChange={(e) => update('sortOrder', e.target.value)} inputMode="numeric" /></label>
          <label className="centre-admin-wide">Address *<input value={form.address} onChange={(e) => update('address', e.target.value)} required placeholder="Street, area, landmark" /></label>
          <label className="centre-admin-wide">Google Maps link<input value={form.googleMapsUrl} onChange={(e) => update('googleMapsUrl', e.target.value)} placeholder="Paste the centre location link if you have it" /></label>
          <label>Latitude<input value={form.latitude} onChange={(e) => update('latitude', e.target.value)} inputMode="decimal" placeholder="Optional" /></label>
          <label>Longitude<input value={form.longitude} onChange={(e) => update('longitude', e.target.value)} inputMode="decimal" placeholder="Optional" /></label>
          <label className="centre-admin-wide">Services, separated by commas<input value={form.services} onChange={(e) => update('services', e.target.value)} placeholder="Biometric registration, UTME, Printing" /></label>
          <label className="centre-admin-wide">Notes for students<textarea value={form.notes} onChange={(e) => update('notes', e.target.value)} placeholder="Example: Call before coming. Bring your profile code on your own phone." /></label>
          <label className="centre-admin-check"><input type="checkbox" checked={form.isVerified} onChange={(e) => update('isVerified', e.target.checked)} /> Verified by UniPath</label>
          <label className="centre-admin-check"><input type="checkbox" checked={form.isActive} onChange={(e) => update('isActive', e.target.checked)} /> Active, students can see it</label>
          <div className="centre-admin-actions centre-admin-wide">
            <button className="adm-button button-primary" type="submit" disabled={busy}>{busy ? <><span className="spinner" />Saving…</> : form.id ? 'Save changes' : <><Plus />Add centre</>}</button>
            {form.id && <button className="adm-button button-secondary" type="button" disabled={busy} onClick={() => setForm(emptyForm)}>Cancel edit</button>}
          </div>
        </form>
      </section>

      <section className="adm-card centre-admin-card">
        <h2>Centres added ({centres.length})</h2>
        {loading ? <span className="spinner" /> : !centres.length ? <p className="helper-note">No centres added yet. Add the first real centre above.</p> : (
          <div className="centre-admin-list">
            {centres.map((centre) => (
              <article className="centre-admin-row" key={centre.id}>
                <div>
                  <strong>{centre.name} {centre.is_verified && <BadgeCheck aria-label="Verified" />}</strong>
                  <small>{centre.contact_name ? `${centre.contact_name} · ` : ''}{centre.phone} · {centre.city}, {centre.state}</small>
                  <small>{centre.address}</small>
                  <span className="badge">{centre.is_active ? 'Active' : 'Hidden from students'}</span>
                </div>
                <div className="centre-admin-row-actions">
                  <button className="adm-button button-secondary" type="button" disabled={busy} onClick={() => { setForm(toForm(centre)); window.scrollTo({ top: 0, behavior: 'smooth' }) }}><Pencil />Edit</button>
                  <button className="adm-button button-secondary" type="button" disabled={busy} onClick={() => void saveCentre(centre, { isVerified: !centre.is_verified })}>{centre.is_verified ? 'Remove verified' : 'Mark verified'}</button>
                  <button className="adm-button button-secondary" type="button" disabled={busy} onClick={() => void saveCentre(centre, { isActive: !centre.is_active })}>{centre.is_active ? 'Hide' : 'Show to students'}</button>
                  <button className="adm-button button-secondary centre-danger" type="button" disabled={busy} onClick={() => void remove(centre)}><Trash2 />Delete</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      {error && <Toast message={error} onDismiss={() => setError('')} />}
    </div>
  )
}
