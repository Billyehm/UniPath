'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, ExternalLink, Mail, RefreshCw, Rss, Save, Search, X } from 'lucide-react'
import { formatDate, formatDateTime } from '@/lib/format'
import Toast from '@/components/Toast'

type Candidate = {
  id: string
  institution_id: string
  institutionName: string
  institutionType: string
  canonical_url: string
  title: string
  summary: string
  category: string
  matched_keywords: string[]
  published_at: string | null
  discovered_at: string
  status: string
}

type Source = {
  institution_id: string
  institution_name: string
  institution_type: string
  state: string
  source_url: string | null
  source_kind: string
  verification_status: string
  health_status: string
  last_checked_at: string | null
  last_success_at: string | null
  last_error: string | null
  polling_enabled: boolean
}

type ReviewData = {
  coverage: { total: number; verified: number; candidate: number; missing: number }
  liveByType: Record<string, { total: number; verified: number; candidate: number; missing: number }>
  health: { healthy: number; failing: number; neverChecked: number; skipped: number }
  pendingCount: number
  emailConfigured: boolean
  emails: Record<string, number>
  candidates: Candidate[]
  sources: Source[]
}

const TYPE_LABELS: Record<string, string> = {
  university: 'Universities',
  polytechnic: 'Polytechnics',
  college_of_education: 'Colleges of Education',
}
const CATEGORIES = ['admission', 'post-utme', 'admission-list', 'cut-off', 'deadline', 'acceptance', 'clearance', 'direct-entry']

export default function NewsReviewPanel() {
  const [data, setData] = useState<ReviewData | null>(null)
  const [status, setStatus] = useState<'pending' | 'approved' | 'rejected'>('pending')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState('')
  const [edits, setEdits] = useState<Record<string, { title: string; summary: string; category: string }>>({})
  const [sourceQuery, setSourceQuery] = useState('')
  const [sourceFilter, setSourceFilter] = useState('all')
  const [sourceEdits, setSourceEdits] = useState<Record<string, { url: string; verification: string }>>({})

  const load = useCallback(async (nextStatus = status) => {
    const response = await fetch(`/api/admin/news-review?status=${nextStatus}`)
    const result = await response.json()
    if (!response.ok) { setMessage(result.error || 'Unable to load news review.'); return }
    setData(result)
  }, [status])

  useEffect(() => { void load() }, [load])

  async function act(key: string, request: () => Promise<Response>, success: string) {
    setBusy(key)
    try {
      const response = await request()
      const result = await response.json().catch(() => ({}))
      if (!response.ok) { setMessage(result.error || 'Request failed.'); return }
      setMessage(success)
      await load()
    } finally {
      setBusy('')
    }
  }

  const visibleSources = useMemo(() => {
    if (!data) return []
    const query = sourceQuery.trim().toLowerCase()
    return data.sources.filter((source) => {
      if (sourceFilter !== 'all' && source.verification_status !== sourceFilter && source.institution_type !== sourceFilter && source.health_status !== sourceFilter) return false
      return !query || source.institution_name.toLowerCase().includes(query) || source.state.toLowerCase().includes(query)
    }).slice(0, 80)
  }, [data, sourceQuery, sourceFilter])

  if (!data) return <section className="glass-light rounded-3xl p-8"><span className="spinner" /></section>

  const stats = [
    ['Institutions', data.coverage.total],
    ['Verified sources', data.coverage.verified],
    ['Candidate sources', data.coverage.candidate],
    ['Missing sources', data.coverage.missing],
    ['Pending review', data.pendingCount],
    ['Healthy', data.health.healthy],
    ['Failing', data.health.failing],
    ['Not checked', data.health.neverChecked],
  ] as const

  return <div className="grid grid-cols-1 gap-4 sm:p-5">
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map(([label, value]) => <article key={label} className="glass-light rounded-3xl p-4"><p className="text-sm text-muted">{label}</p><p className="mt-1 text-2xl font-bold leading-tight tracking-tight font-mono tabular-nums">{value}</p></article>)}
    </section>

    <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
      {Object.entries(TYPE_LABELS).map(([type, label]) => {
        const bucket = data.liveByType[type] ?? { total: 0, verified: 0, candidate: 0, missing: 0 }
        return <article key={type} className="glass-light rounded-3xl p-4"><h3 className="font-bold">{label}</h3><div className="mt-3 flex flex-wrap gap-2 text-xs font-bold"><span className="rounded-full bg-soft px-2.5 py-1">{bucket.total} total</span><span className="rounded-full bg-lime px-2.5 py-1 text-forest">{bucket.verified} verified</span><span className="rounded-full bg-warning-soft px-2.5 py-1">{bucket.candidate} candidate</span><span className="rounded-full bg-danger-soft px-2.5 py-1 text-danger">{bucket.missing} missing</span></div></article>
      })}
    </section>

    <section className="flex flex-wrap gap-3">
      <button disabled={Boolean(busy)} onClick={() => void act('poll', () => fetch('/api/admin/news-review', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'poll' }) }), 'Poll finished.')} className="inline-flex h-11 items-center gap-2 rounded-full bg-forest px-4 text-sm font-bold text-white transition-transform active:scale-95 disabled:opacity-60">{busy === 'poll' ? <span className="spinner" /> : <Rss className="size-4" />}Run poll</button>
      <button disabled={Boolean(busy)} onClick={() => void act('email', () => fetch('/api/admin/news-review', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'process-email' }) }), 'Email queue processed.')} className="inline-flex h-11 items-center gap-2 rounded-full border border-white/80 bg-white/75 backdrop-blur px-4 text-sm font-bold transition-transform active:scale-95 disabled:opacity-60">{busy === 'email' ? <span className="spinner" /> : <Mail className="size-4" />}Send queued email</button>
      <span className={`inline-flex h-11 items-center rounded-full px-3 text-xs font-bold font-mono ${data.emailConfigured ? 'bg-soft text-forest' : 'bg-warning-soft text-warning'}`}>{data.emailConfigured ? 'Brevo connected' : 'Brevo not connected'}</span>
      {Object.entries(data.emails).map(([key, value]) => <span key={key} className="inline-flex h-11 items-center rounded-full bg-cream px-3 text-xs font-bold capitalize font-mono">{key.replace('_', ' ')}: {value}</span>)}
    </section>

    <section className="overflow-hidden glass-light rounded-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4 sm:p-5">
        <h3 className="text-lg font-bold">Review queue</h3>
        <div className="flex rounded-full border border-white/70 bg-soft/80 p-1 backdrop-blur text-sm font-bold">
          {(['pending', 'approved', 'rejected'] as const).map((item) => <button key={item} onClick={() => { setStatus(item); void load(item) }} className={`min-h-10 rounded-full px-3 capitalize transition-transform active:scale-95 ${status === item ? 'bg-white text-forest shadow-sm' : 'text-moss'}`}>{item}</button>)}
        </div>
      </div>
      {data.candidates.map((candidate) => {
        const edit = edits[candidate.id] ?? { title: candidate.title, summary: candidate.summary, category: candidate.category }
        return <article key={candidate.id} className="border-b border-line p-4 sm:p-5 last:border-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="rounded-full bg-soft px-2.5 py-1">{candidate.institutionName}</span>
            <span className="rounded-full bg-cream px-2.5 py-1 capitalize">{TYPE_LABELS[candidate.institutionType] ?? candidate.institutionType}</span>
            <span className="rounded-full bg-lime px-2.5 py-1 capitalize text-forest">{candidate.category.replace('-', ' ')}</span>
            <span className="text-muted">{formatDate(candidate.published_at ?? candidate.discovered_at)}</span>
            <a href={candidate.canonical_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-forest underline transition-transform active:scale-95">Official source <ExternalLink className="size-3.5" /></a>
          </div>
          <label className="mt-4 block text-sm font-semibold">Title<input disabled={status !== 'pending'} value={edit.title} onChange={(event) => setEdits({ ...edits, [candidate.id]: { ...edit, title: event.target.value } })} className="mt-1 h-11 w-full rounded-full border border-line px-3 font-normal outline-none focus:border-moss focus:ring-4 focus:ring-lime/40" /></label>
          <label className="mt-3 block text-sm font-semibold">Summary<textarea disabled={status !== 'pending'} value={edit.summary} onChange={(event) => setEdits({ ...edits, [candidate.id]: { ...edit, summary: event.target.value } })} className="mt-1 min-h-20 w-full rounded-3xl border border-line bg-white/75 backdrop-blur p-3 font-normal outline-none focus:border-moss focus:ring-4 focus:ring-lime/40" /></label>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <label className="text-sm font-semibold">Category<select disabled={status !== 'pending'} value={edit.category} onChange={(event) => setEdits({ ...edits, [candidate.id]: { ...edit, category: event.target.value } })} className="mt-1 h-11 rounded-full border border-white/80 bg-white/75 backdrop-blur px-3 font-normal outline-none focus:border-moss focus:ring-4 focus:ring-lime/40">{CATEGORIES.map((category) => <option key={category} value={category}>{category.replace('-', ' ')}</option>)}</select></label>
            {status === 'pending' && <>
              <button disabled={Boolean(busy)} onClick={() => void act(`edit-${candidate.id}`, () => fetch('/api/admin/news-review', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ candidateId: candidate.id, action: 'edit', ...edit }) }), 'Saved.')} className="inline-flex h-11 items-center gap-2 rounded-full border border-white/80 bg-white/75 backdrop-blur px-4 text-sm font-bold transition-transform active:scale-95 disabled:opacity-60"><Save className="size-4" />Save</button>
              <button disabled={Boolean(busy)} onClick={() => void act(`approve-${candidate.id}`, async () => { await fetch('/api/admin/news-review', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ candidateId: candidate.id, action: 'edit', ...edit }) }); return fetch('/api/admin/news-review', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ candidateId: candidate.id, action: 'approve' }) }) }, 'Published to News.')} className="inline-flex h-11 items-center gap-2 rounded-full bg-forest px-4 text-sm font-bold text-white transition-transform active:scale-95 disabled:opacity-60">{busy === `approve-${candidate.id}` ? <span className="spinner" /> : <Check className="size-4" />}Approve</button>
              <button disabled={Boolean(busy)} onClick={() => void act(`reject-${candidate.id}`, () => fetch('/api/admin/news-review', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ candidateId: candidate.id, action: 'reject' }) }), 'Rejected.')} className="inline-flex h-11 items-center gap-2 rounded-full border border-danger-soft bg-danger-soft px-4 text-sm font-bold text-danger transition-transform active:scale-95 disabled:opacity-60"><X className="size-4" />Reject</button>
            </>}
          </div>
        </article>
      })}
      {!data.candidates.length && <p className="p-12 text-center text-sm text-muted">No {status} news.</p>}
    </section>

    <section className="overflow-hidden glass-light rounded-3xl">
      <div className="grid grid-cols-1 gap-3 border-b border-line p-4 sm:p-5 md:grid-cols-[1fr_220px]">
        <h3 className="text-lg font-bold">Sources</h3>
        <span className="text-sm font-bold text-moss md:text-right">{data.sources.length} institutions</span>
        <label className="flex h-11 items-center gap-2 rounded-full border border-white/80 bg-white/75 backdrop-blur px-3"><Search className="size-4 text-muted" /><input value={sourceQuery} onChange={(event) => setSourceQuery(event.target.value)} placeholder="Search institutions" className="h-full min-w-0 flex-1 bg-transparent outline-none" /></label>
        <select value={sourceFilter} onChange={(event) => setSourceFilter(event.target.value)} className="h-11 rounded-full border border-white/80 bg-white/75 backdrop-blur px-3 outline-none focus:border-moss focus:ring-4 focus:ring-lime/40">
          <option value="all">All sources</option>
          <option value="verified_official">Verified</option>
          <option value="candidate_unverified">Candidate</option>
          <option value="missing">Missing</option>
          <option value="healthy">Healthy</option>
          <option value="failing">Failing</option>
          <option value="university">Universities</option>
          <option value="polytechnic">Polytechnics</option>
          <option value="college_of_education">Colleges of Education</option>
        </select>
      </div>
      {visibleSources.map((source) => {
        const edit = sourceEdits[source.institution_id] ?? { url: source.source_url ?? '', verification: source.verification_status }
        return <article key={source.institution_id} className="border-b border-line p-4 sm:p-5 last:border-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="text-sm">{source.institution_name}</span>
            <span className="rounded-full bg-soft px-2.5 py-1">{TYPE_LABELS[source.institution_type] ?? source.institution_type}</span>
            <span className="rounded-full bg-cream px-2.5 py-1">{source.state}</span>
            <span className={`rounded-full px-2.5 py-1 capitalize ${source.verification_status === 'verified_official' ? 'bg-lime text-forest' : source.verification_status === 'candidate_unverified' ? 'bg-warning-soft' : 'bg-danger-soft text-danger'}`}>{source.verification_status.replace('_', ' ')}</span>
            <span className="rounded-full bg-cream px-2.5 py-1 capitalize">{source.health_status.replace('_', ' ')}</span>
            {source.last_checked_at && <span className="text-muted">{formatDateTime(source.last_checked_at)}</span>}
          </div>
          {source.last_error && <p className="mt-2 text-sm font-semibold text-danger">{source.last_error}</p>}
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_200px_auto]">
            <input value={edit.url} onChange={(event) => setSourceEdits({ ...sourceEdits, [source.institution_id]: { ...edit, url: event.target.value } })} placeholder="Official website" className="h-11 rounded-full border border-line px-3 outline-none focus:border-moss focus:ring-4 focus:ring-lime/40" />
            <select value={edit.verification} onChange={(event) => setSourceEdits({ ...sourceEdits, [source.institution_id]: { ...edit, verification: event.target.value } })} className="h-11 rounded-full border border-white/80 bg-white/75 backdrop-blur px-3 outline-none focus:border-moss focus:ring-4 focus:ring-lime/40">
              <option value="verified_official">Verified official</option>
              <option value="candidate_unverified">Candidate</option>
              <option value="missing">Missing</option>
            </select>
            <button disabled={Boolean(busy)} onClick={() => void act(`source-${source.institution_id}`, () => fetch('/api/admin/news-review', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ institutionId: source.institution_id, action: 'source', sourceUrl: edit.url, verificationStatus: edit.verification }) }), 'Source saved.')} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-forest px-4 text-sm font-bold text-white transition-transform active:scale-95 disabled:opacity-60"><RefreshCw className="size-4" />Save source</button>
          </div>
        </article>
      })}
      {!visibleSources.length && <p className="p-12 text-center text-sm text-muted">No sources found.</p>}
    </section>
    {message && <Toast message={message} onDismiss={() => setMessage('')} />}
  </div>
}
