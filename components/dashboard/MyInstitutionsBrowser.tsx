'use client'

import { useMemo, useState, type KeyboardEvent } from 'react'
import Link from 'next/link'
import { ArrowRight, Check, MapPin, Search, X } from 'lucide-react'
import type { University } from '@/lib/models'
import { institutionMatchesQuery } from '@/lib/institution-search'
import Pagination from '@/components/Pagination'
import Toast from '@/components/Toast'

const PAGE_SIZE = 24

export default function MyInstitutionsBrowser({ initialUniversities }: { initialUniversities: University[] }) {
  const [universities, setUniversities] = useState(initialUniversities)
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const visible = useMemo(() => universities.filter((item) => institutionMatchesQuery({ id: item.id, name: item.name, state: item.location, ownership: '' }, query) || item.shortName.toLowerCase().includes(query.trim().toLowerCase())), [universities, query])
  const selected = useMemo(() => universities.filter((item) => item.selected), [universities])
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = visible.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  async function toggle(id: string) {
    if (busyId) return
    setMessage(''); setBusyId(id)
    const response = await fetch(`/api/universities/${id}/selection`, { method: 'POST' })
    const result = await response.json()
    setBusyId(null)
    if (!response.ok) { setMessage(result.error || 'Unable to update selection'); return }
    setUniversities((items) => items.map((item) => item.id === id ? { ...item, selected: result.selected } : item))
  }

  function onCardKey(event: KeyboardEvent<HTMLElement>, id: string) {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); void toggle(id) }
  }

  return <>
    <section className="page-intro"><div><p className="eyebrow-dark">My institutions</p><h2>Choose up to 3 schools to follow.</h2><p className="helper-note page-helper">Tap a school card to select or remove it. UniPath uses your picks for news and reminders. This does not apply to the school for you, and it does not change your JAMB choices.</p></div><div className="selection-counter"><strong>{selected.length}</strong><span>of 3 selected</span></div></section>

    {selected.length > 0 && <section className="adm-card selected-names-card"><div className="section-heading"><div><h2>Your picks</h2><p className="helper-note">These are the schools UniPath is watching for you. You can change them before admission decisions are final.</p></div></div><ul className="selected-names-list">{selected.map((item) => <li key={item.id}><span>{item.name}</span><button type="button" className="pick-remove" aria-label={`Remove ${item.name} from selection`} onClick={() => void toggle(item.id)}><X /></button></li>)}</ul></section>}

    <section className="adm-card university-browser"><div className="university-toolbar"><label className="search-field large"><Search /><span className="sr-only">Search institutions</span><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1) }} placeholder="Search by name, abbreviation or state" />{query && <button type="button" className="search-clear" aria-label="Clear search" onClick={() => setQuery('')}><X /></button>}</label><span>{visible.length} institutions</span></div><div className="university-grid">{paged.map((university) => <article key={university.id} className={`university-card selectable${university.selected ? ' selected' : ''}`} onClick={() => void toggle(university.id)} onKeyDown={(event) => onCardKey(event, university.id)} tabIndex={0} role="checkbox" aria-checked={university.selected} aria-label={`${university.name}, ${university.selected ? 'selected' : 'not selected'}`}><div className="university-card-top"><span className="university-mark">{university.shortName.slice(0, 2)}</span>{busyId === university.id ? <span className="spinner" /> : university.selected ? <span className="picked-check"><Check /></span> : null}</div><h3>{university.name}</h3><p className="location"><MapPin />{university.location}</p><p>{university.description}</p><div className="university-update"><small>Latest update</small><strong>{university.latestUpdate || 'No news yet'}</strong></div><Link href={`/dashboard/institutions/${university.id}`} onClick={(event) => event.stopPropagation()}>View school <ArrowRight /></Link></article>)}</div><Pagination page={safePage} totalPages={totalPages} onPage={setPage} /></section>
    {message && <Toast message={message} onDismiss={() => setMessage('')} />}
  </>
}
