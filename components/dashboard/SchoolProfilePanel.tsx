'use client'

import { FormEvent, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Building2, Check, Circle, Mail, MapPin, Pencil, Phone, UserRound } from 'lucide-react'
import Toast from '@/components/Toast'
import type { SchoolProfile } from '@/lib/school-profile'

const states = ['Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','FCT','Gombe','Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara']

type FormState = {
  name: string; address: string; city: string; state: string; contactName: string; contactPhone: string
  whatsapp: string; schoolType: string; website: string; estimatedFinalYearStudents: string
}

const emptyForm: FormState = { name: '', address: '', city: '', state: '', contactName: '', contactPhone: '', whatsapp: '', schoolType: '', website: '', estimatedFinalYearStudents: '' }

function toForm(profile: SchoolProfile): FormState {
  return {
    name: profile.name || '', address: profile.address || '', city: profile.city || '', state: profile.state || '',
    contactName: profile.contactName || '', contactPhone: profile.contactPhone || '', whatsapp: profile.whatsapp || '',
    schoolType: profile.schoolType || '', website: profile.website || '',
    estimatedFinalYearStudents: profile.estimatedFinalYearStudents == null ? '' : String(profile.estimatedFinalYearStudents),
  }
}

export default function SchoolProfilePanel({ mode }: { mode: 'setup' | 'profile' }) {
  const router = useRouter()
  const [profile, setProfile] = useState<SchoolProfile | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    fetch('/api/schools/profile')
      .then(async (response) => {
        const result = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(result.error || 'Unable to load the school profile.')
        return result.profile as SchoolProfile
      })
      .then((loaded) => {
        if (cancelled) return
        setProfile(loaded)
        setForm(toForm(loaded))
      })
      .catch((loadError) => { if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Unable to load the school profile.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  const checks = useMemo(() => [
    { label: 'School name', done: form.name.trim().length >= 2 },
    { label: 'School address', done: form.address.trim().length >= 3 },
    { label: 'City and state', done: Boolean(form.city.trim() && form.state.trim()) },
    { label: 'Contact person', done: form.contactName.trim().length >= 2 },
    { label: 'Contact phone', done: /^(\+234|234|0)[789][\d\s()-]{9,}$/.test(form.contactPhone.trim()) },
  ], [form])
  const doneCount = checks.filter((check) => check.done).length

  function update(field: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile?.canEdit) return
    setBusy(true); setError(''); setMessage('')
    const response = await fetch('/api/schools/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const result = await response.json().catch(() => ({}))
    setBusy(false)
    if (!response.ok) {
      setError(result.error || 'Unable to save the school profile.')
      return
    }
    if (result.profile) {
      setProfile(result.profile)
      setForm(toForm(result.profile))
    }
    if (result.schemaNeeded) {
      setMessage(result.message || 'Basic school details saved.')
      return
    }
    const verificationStatus = result.profile?.verificationStatus ?? result.verificationStatus
    const verificationSchemaNeeded = result.profile?.verificationSchemaNeeded ?? result.verificationSchemaNeeded
    if (!verificationSchemaNeeded && verificationStatus && verificationStatus !== 'approved') {
      setMessage('School profile complete. Next, verify your school so you can add students.')
      router.push('/dashboard/school/setup?stage=verify')
      router.refresh()
      return
    }
    setMessage('School profile complete.')
    router.push('/dashboard/school?profile=complete')
    router.refresh()
  }

  if (loading) return <section className="adm-card school-card"><span className="spinner" /></section>

  if (!profile) {
    return <section className="adm-card school-card"><h2>School profile</h2><p className="helper-note">We could not load your school profile. Try again, or message Help &amp; Support.</p>{error && <Toast message={error} onDismiss={() => setError('')} />}</section>
  }

  if (mode === 'profile') {
    const headline = profile.name?.trim() || 'Set up school profile'
    return (
      <div className="school-stack">
        <section className="adm-card school-card school-profile-card">
          <div className="school-heading">
            <span className="school-icon"><Building2 /></span>
            <div>
              <p className="eyebrow-dark">School profile</p>
              <h2>{headline}</h2>
              <p className="helper-note">{profile.contactName ? `${profile.contactName} · ` : ''}{profile.contactEmail}</p>
            </div>
            <span className={`badge ${profile.complete ? 'badge-success' : ''}`}>{profile.complete ? 'Profile complete' : 'Setup needed'}</span>
          </div>

          <div className="school-profile-details">
            <p><MapPin aria-hidden="true" /><span>{[profile.address, profile.city, profile.state].filter(Boolean).join(', ') || 'School address not added yet'}</span></p>
            <p><UserRound aria-hidden="true" /><span>{profile.contactName || 'Contact person not added yet'}</span></p>
            <p><Phone aria-hidden="true" /><span>{profile.contactPhone || 'Contact phone not added yet'}{profile.whatsapp ? ` · WhatsApp ${profile.whatsapp}` : ''}</span></p>
            <p><Mail aria-hidden="true" /><span>{profile.contactEmail}</span></p>
            {profile.schoolType && <p><Building2 aria-hidden="true" /><span>{profile.schoolType[0].toUpperCase() + profile.schoolType.slice(1)} school{profile.estimatedFinalYearStudents != null ? ` · about ${profile.estimatedFinalYearStudents.toLocaleString('en-NG')} final-year students` : ''}</span></p>}
            {profile.website && <p><Building2 aria-hidden="true" /><span><a href={profile.website} target="_blank" rel="noreferrer">{profile.website.replace(/^https?:\/\//, '')}</a></span></p>}
          </div>

          {!profile.verificationSchemaNeeded && (
            <p className="helper-note school-setup-alert">
              School verification: <strong>{profile.verificationStatus === 'approved' ? 'Approved' : profile.verificationStatus === 'pending_review' ? 'Under review' : profile.verificationStatus === 'needs_more_info' ? 'More information needed' : profile.verificationStatus === 'rejected' ? 'Not approved' : 'Not submitted'}</strong>.
              {profile.verificationStatus !== 'approved' ? ' Your Student Dashboard opens after UniPath approves your school documents.' : ' You can add students and give them free passes.'}
            </p>
          )}
          {profile.schemaNeeded && <p className="helper-note school-setup-alert">Full school profile saving is waiting for the school profile database update. Your basic school details are safe.</p>}
          {!profile.complete && !profile.schemaNeeded && <p className="helper-note school-setup-alert">Complete the school profile to add students, import your list, pay for free passes and use Analysis.</p>}
          {!profile.canEdit && <p className="helper-note">Only the school owner or admin can edit this profile.</p>}

          <div className="school-profile-actions">
            <Link className="adm-button button-primary" href="/dashboard/school/setup?edit=1"><Pencil aria-hidden="true" />{profile.complete ? 'Edit school profile' : 'Complete school profile'}</Link>
            {profile.complete && (profile.verificationSchemaNeeded || profile.verificationStatus === 'approved'
              ? <Link className="adm-button" href="/dashboard/school">Student Dashboard</Link>
              : <Link className="adm-button" href="/dashboard/school/setup?stage=verify">Verify your school</Link>)}
          </div>
          {error && <Toast message={error} onDismiss={() => setError('')} />}
        </section>
      </div>
    )
  }

  return (
    <section className="adm-card school-card school-setup-card">
      <div className="school-heading">
        <span className="school-icon"><Building2 /></span>
        <div>
          <p className="eyebrow-dark">School setup</p>
          <h2>{profile.complete ? 'Edit your school profile' : 'Set up your school profile'}</h2>
          <p className="helper-note">Stage 1 of 2: add a few school details. Stage 2 is school verification. After both, you can add students and give them free passes.</p>
        </div>
        <span className="badge">{doneCount}/{checks.length} done</span>
      </div>

      <div className="school-setup-progress" aria-label={`Profile setup ${doneCount} of ${checks.length} complete`}>
        <span style={{ width: `${(doneCount / checks.length) * 100}%` }} />
      </div>
      <ul className="school-setup-checklist">
        {checks.map((check) => (
          <li key={check.label} className={check.done ? 'done' : ''}>{check.done ? <Check aria-hidden="true" /> : <Circle aria-hidden="true" />}{check.label}</li>
        ))}
      </ul>

      {profile.schemaNeeded && <p className="helper-note school-setup-alert">Full profile saving is waiting for the school profile database update. You can save the basic school name, state and phone now, and you will not be locked out.</p>}
      {!profile.canEdit && <p className="helper-note school-setup-alert">Only the school owner or admin can complete this profile. Ask them to sign in and finish setup.</p>}

      <form className="school-form school-setup-form" onSubmit={submit}>
        <label className="school-field-wide">School name<input value={form.name} onChange={(e) => update('name', e.target.value)} autoComplete="organization" placeholder="e.g. Government Secondary School, Uyo" required disabled={!profile.canEdit} /></label>
        <label className="school-field-wide">School address<input value={form.address} onChange={(e) => update('address', e.target.value)} autoComplete="street-address" placeholder="Street and area" required disabled={!profile.canEdit} /></label>
        <label>City or town<input value={form.city} onChange={(e) => update('city', e.target.value)} autoComplete="address-level2" placeholder="e.g. Uyo" required disabled={!profile.canEdit} /></label>
        <label>State<select value={form.state} onChange={(e) => update('state', e.target.value)} required disabled={!profile.canEdit}><option value="">Choose state</option>{states.map((state) => <option key={state} value={state}>{state}</option>)}</select></label>
        <label>Contact person<input value={form.contactName} onChange={(e) => update('contactName', e.target.value)} autoComplete="name" placeholder="Person UniPath can reach" required disabled={!profile.canEdit} /></label>
        <label>Contact phone<input value={form.contactPhone} onChange={(e) => update('contactPhone', e.target.value)} type="tel" autoComplete="tel" placeholder="08012345678" required disabled={!profile.canEdit} /></label>
        <label>School email<input value={profile.contactEmail} readOnly aria-readonly="true" /><small className="helper-note">This is the account email. Students do not see it as the school name.</small></label>
        <label>WhatsApp number <span className="optional-label">Optional</span><input value={form.whatsapp} onChange={(e) => update('whatsapp', e.target.value)} type="tel" autoComplete="tel" placeholder="08012345678" disabled={!profile.canEdit} /></label>
        <label>School type <span className="optional-label">Optional</span><select value={form.schoolType} onChange={(e) => update('schoolType', e.target.value)} disabled={!profile.canEdit}><option value="">Choose type</option><option value="public">Public (government)</option><option value="private">Private</option><option value="faith">Faith-based</option><option value="community">Community</option><option value="other">Other</option></select></label>
        <label>Estimated final-year students <span className="optional-label">Optional</span><input value={form.estimatedFinalYearStudents} onChange={(e) => update('estimatedFinalYearStudents', e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" placeholder="e.g. 120" disabled={!profile.canEdit} /></label>
        <label className="school-field-wide">School website <span className="optional-label">Optional</span><input value={form.website} onChange={(e) => update('website', e.target.value)} inputMode="url" placeholder="schoolwebsite.edu.ng" disabled={!profile.canEdit} /></label>
        <button className="adm-button button-primary full-button" disabled={busy || !profile.canEdit} type="submit">{busy ? <><span className="spinner" />Saving…</> : profile.complete ? 'Save school profile' : 'Complete setup and continue'}</button>
      </form>

      {message && <p className="school-success-note" role="status"><Check aria-hidden="true" />{message}</p>}
      {error && <Toast message={error} onDismiss={() => setError('')} />}
    </section>
  )
}
