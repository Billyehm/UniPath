'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { BadgeCheck, Mail, MapPin, MessageCircle, Navigation, Phone, Search, ShieldCheck } from 'lucide-react'
import Toast from '@/components/Toast'
import { centreDirectionsUrl, centreMapEmbedUrl, normalizeNigerianPhone, type AccreditedCentre } from '@/lib/accredited-centres'

export default function AccreditedCentresPanel() {
  const [centres, setCentres] = useState<AccreditedCentre[]>([])
  const [setupNeeded, setSetupNeeded] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [state, setState] = useState('')
  const [selectedId, setSelectedId] = useState('')

  useEffect(() => {
    fetch('/api/accredited-centres')
      .then(async (response) => {
        const result = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(result.error || 'Could not load accredited centres.')
        setCentres(result.centres ?? [])
        setSetupNeeded(Boolean(result.setupNeeded))
        setSelectedId(result.centres?.[0]?.id ?? '')
      })
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Could not load accredited centres.'))
      .finally(() => setLoading(false))
  }, [])

  const states = useMemo(() => [...new Set(centres.map((centre) => centre.state))].sort(), [centres])
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return centres.filter((centre) => {
      if (state && centre.state !== state) return false
      if (!needle) return true
      return [centre.name, centre.contact_name, centre.city, centre.state, centre.address, ...(centre.services ?? [])]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle))
    })
  }, [centres, query, state])
  const selected = visible.find((centre) => centre.id === selectedId) ?? visible[0]

  if (loading) return <section className="adm-card centre-empty"><span className="spinner" /><p>Loading centres…</p></section>

  return (
    <div className="centre-stack">
      <section className="adm-card centre-safety">
        <ShieldCheck />
        <div>
          <h2>Before you go</h2>
          <p className="helper-note">These are centres added by UniPath. Call first, confirm the centre is currently JAMB-accredited, and confirm the official fee before you pay. Never share your JAMB password or OTP with anybody.</p>
        </div>
      </section>

      {centres.length > 0 && (
        <section className="adm-card centre-tools">
          <label className="search-field large">
            <Search /><span className="sr-only">Search accredited centres</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search centre, contact, city or state" />
          </label>
          <label className="centre-state-filter">State
            <select value={state} onChange={(event) => setState(event.target.value)}>
              <option value="">All states</option>
              {states.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <span className="badge">{visible.length} centre{visible.length === 1 ? '' : 's'}</span>
        </section>
      )}

      {!centres.length ? (
        <section className="adm-card centre-empty">
          <MapPin />
          <h2>No accredited centres added yet</h2>
          <p className="helper-note">{setupNeeded ? 'UniPath is still setting this list up. ' : ''}For now, ask UniPath support for help, and confirm any centre on JAMB before you pay or travel.</p>
          <div className="centre-empty-actions">
            <Link className="adm-button button-primary" href="/dashboard/messages">Message support</Link>
            <a className="adm-button button-secondary" href="https://jamb.gov.ng/" target="_blank" rel="noreferrer">Check JAMB</a>
          </div>
        </section>
      ) : !visible.length ? (
        <section className="adm-card centre-empty">
          <Search />
          <h2>No centre matches your search</h2>
          <p className="helper-note">Try another city or state, or clear the search to see every centre UniPath has added.</p>
          <button className="adm-button button-secondary" type="button" onClick={() => { setQuery(''); setState('') }}>Clear search</button>
        </section>
      ) : (
        <>
          {selected && (
            <section className="adm-card centre-map-card">
              <div className="centre-map-heading">
                <div><p className="eyebrow-dark">Map</p><h2>{selected.name}</h2><p className="helper-note">{selected.address}, {selected.city}, {selected.state}</p></div>
                <a className="adm-button button-primary" href={centreDirectionsUrl(selected)} target="_blank" rel="noreferrer"><Navigation />Directions</a>
              </div>
              <iframe title={`Map to ${selected.name}`} src={centreMapEmbedUrl(selected)} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
              <p className="helper-note">If the map does not load, tap Directions. Call the centre before you travel.</p>
            </section>
          )}

          <div className="centre-grid">
            {visible.map((centre) => {
              const phone = normalizeNigerianPhone(centre.phone)
              const whatsapp = normalizeNigerianPhone(centre.whatsapp || centre.phone)
              const isSelected = selected?.id === centre.id
              return (
                <article className={`adm-card centre-card${isSelected ? ' selected' : ''}`} key={centre.id}>
                  <div className="centre-card-heading">
                    <span className="centre-mark"><MapPin /></span>
                    <div>
                      <h2>{centre.name}</h2>
                      <p><MapPin />{centre.city}, {centre.state}</p>
                    </div>
                    {centre.is_verified && <span className="badge centre-verified"><BadgeCheck />Verified by UniPath</span>}
                  </div>
                  <div className="centre-details">
                    {centre.contact_name && <p><strong>Contact:</strong> {centre.contact_name}</p>}
                    <p><strong>Address:</strong> {centre.address}</p>
                    <p><strong>Phone:</strong> {centre.phone}</p>
                    {centre.email && <p><strong>Email:</strong> {centre.email}</p>}
                    {centre.notes && <p className="helper-note">{centre.notes}</p>}
                  </div>
                  {centre.services?.length > 0 && <div className="centre-services">{centre.services.map((service) => <span key={service}>{service}</span>)}</div>}
                  <div className="centre-actions">
                    <a className="adm-button button-primary" href={`tel:+${phone}`}><Phone />Call</a>
                    {whatsapp && <a className="adm-button button-secondary" href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hello, I found ${centre.name} on UniPath. Please confirm if you are currently JAMB-accredited and the official fee.`)}`} target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a>}
                    {centre.email && <a className="adm-button button-secondary" href={`mailto:${centre.email}`}><Mail />Email</a>}
                    <a className="adm-button button-secondary" href={centreDirectionsUrl(centre)} target="_blank" rel="noreferrer"><Navigation />Directions</a>
                    <button className="adm-button button-secondary" type="button" onClick={() => setSelectedId(centre.id)} aria-pressed={isSelected}><MapPin />{isSelected ? 'On map' : 'Show on map'}</button>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}
      {error && <Toast message={error} onDismiss={() => setError('')} />}
    </div>
  )
}
