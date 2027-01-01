'use client'

import { FormEvent, useMemo, useState } from 'react'
import { Search, Send, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import type { University } from '@/lib/models'
import { institutionMatchesQuery } from '@/lib/institution-search'
import Toast from '@/components/Toast'

export default function UpdateComposer({ universities }: { universities: { id: string; name: string; shortName: string; location: string }[] }) {
  const router = useRouter()
  const [target, setTarget] = useState<'all' | 'university'>('all')
  const [query, setQuery] = useState('')
  const [universityId, setUniversityId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<'general' | 'important' | 'deadline'>('general')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const selected = universities.find((university) => university.id === universityId)
  const matches = useMemo(() => universities.filter((university) => institutionMatchesQuery({ id: university.id, name: university.name, state: university.location, ownership: '' }, query)).slice(0, 6), [query, universities])

  async function publish(event: FormEvent) {
    event.preventDefault()
    if (target === 'university' && !universityId) { setMessage('Select a university before publishing.'); return }
    setSaving(true); setMessage('')
    const response = await fetch('/api/admin/updates', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, description, category, universityId: target === 'university' ? universityId : null }) })
    const result = await response.json()
    if (!response.ok) { setMessage(result.error || 'Unable to publish update.'); setSaving(false); return }
    setTitle(''); setDescription(''); setCategory('general'); setQuery(''); setUniversityId(null); setTarget('all'); setSaving(false); setMessage('News published.')
    router.refresh()
  }

  return <form onSubmit={publish} className="glass-light rounded-3xl p-4 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-bold">Publish news</h3><p className="mt-1 text-sm text-muted">All applicants or one university.</p></div><div className="grid w-full grid-cols-2 rounded-full border border-white/70 bg-soft/80 p-1 backdrop-blur text-sm font-bold sm:w-auto"><button type="button" onClick={() => { setTarget('all'); setUniversityId(null) }} className={`min-h-10 rounded-full px-4 transition active:scale-[.97] ${target === 'all' ? 'bg-white text-forest shadow-sm' : 'text-moss'}`}>All students</button><button type="button" onClick={() => setTarget('university')} className={`min-h-10 rounded-full px-4 transition active:scale-[.97] ${target === 'university' ? 'bg-white text-forest shadow-sm' : 'text-moss'}`}>University</button></div></div>{target === 'university' && <div className="mt-5 rounded-3xl bg-soft/70 p-4"><label className="flex h-11 items-center gap-2 rounded-full border border-white/80 bg-white/75 backdrop-blur px-3"><Search className="size-4 text-muted" /><input value={query} onChange={(event) => { setQuery(event.target.value); setUniversityId(null) }} placeholder="Search a university" className="min-w-0 flex-1 outline-none" /></label>{selected ? <div className="mt-3 flex items-center justify-between rounded-2xl border border-white/80 bg-white/75 backdrop-blur px-3 py-2 text-sm"><span><strong>{selected.name}</strong><span className="ml-2 text-muted">{selected.shortName}</span></span><button type="button" onClick={() => setUniversityId(null)} aria-label="Clear selected university"><X className="size-4" /></button></div> : query && <div className="mt-3 grid gap-2">{matches.map((university) => <button type="button" key={university.id} onClick={() => { setUniversityId(university.id); setQuery('') }} className="rounded-2xl border border-white/80 bg-white/75 backdrop-blur px-3 py-3 text-left text-sm hover:border-moss"><strong>{university.name}</strong><span className="ml-2 text-muted">{university.location}</span></button>)}{!matches.length && <p className="text-sm text-muted">No university found.</p>}</div>}</div>}<div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-[1fr_180px]"><label className="text-sm font-semibold">Title<input value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 h-12 w-full rounded-full border border-line px-3 font-normal outline-none focus:border-moss focus:ring-4 focus:ring-lime/40" placeholder="News title" required /></label><label className="text-sm font-semibold">Category<select value={category} onChange={(event) => setCategory(event.target.value as typeof category)} className="mt-1 h-12 w-full rounded-full border border-white/80 bg-white/75 backdrop-blur px-3 font-normal outline-none focus:border-moss focus:ring-4 focus:ring-lime/40"><option value="general">Normal</option><option value="important">Important</option><option value="deadline">Deadline</option></select></label></div><label className="mt-4 block text-sm font-semibold">Message<textarea value={description} onChange={(event) => setDescription(event.target.value)} className="mt-1 min-h-28 w-full rounded-3xl border border-line bg-white/75 backdrop-blur p-3 font-normal outline-none focus:border-moss focus:ring-4 focus:ring-lime/40" placeholder="Write the news students should receive" required /></label><div className="mt-4 flex flex-wrap items-center justify-between gap-3"><button disabled={saving} className="inline-flex h-12 w-full justify-center sm:w-auto items-center gap-2 rounded-full bg-forest px-4 text-sm font-bold text-white transition-transform active:scale-95 disabled:opacity-60">{saving ? <><span className="spinner" />Publishing…</> : <><Send className="size-4" />Publish news</>}</button></div>{message && <Toast message={message} onDismiss={() => setMessage('')} />}</form>
}
