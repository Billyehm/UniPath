'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, MapPin, Search } from 'lucide-react'
import type { Institution, InstitutionType } from '@/lib/models'
import { typeLabel } from '@/lib/models'

const TYPE_FILTERS: { value: '' | InstitutionType; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'university', label: 'Universities' },
  { value: 'polytechnic', label: 'Polytechnics' },
  { value: 'college_of_education', label: 'Colleges' },
]

function initials(name: string) {
  return name.replace(/^The /, '').split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()
}

import { institutionMatchesQuery } from '@/lib/institution-search'
import Pagination from '@/components/Pagination'

const PAGE_SIZE = 24

export default function AdminInstitutionsBrowser({ initialInstitutions }: { initialInstitutions: Institution[] }) {
  const [query, setQuery] = useState('')
  const [type, setType] = useState<'' | InstitutionType>('')
  const [page, setPage] = useState(1)

  const visible = useMemo(() => {
    return initialInstitutions.filter((item) => {
      if (type && item.type !== type) return false
      return institutionMatchesQuery(item, query)
    })
  }, [initialInstitutions, query, type])

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = visible.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  return <>
    <div className="flex flex-col gap-4">
      <label className="flex h-12 w-full max-w-xl items-center gap-2 rounded-full border border-white/80 bg-white/75 backdrop-blur px-3">
        <Search className="size-4 shrink-0 text-muted" /><span className="sr-only">Search institutions</span>
        <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1) }} placeholder="Search by name, state or ownership" className="h-full w-full bg-transparent text-base outline-none placeholder:text-muted" />
      </label>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by institution type">
        {TYPE_FILTERS.map((filter) => (
          <button key={filter.label} type="button" onClick={() => { setType(filter.value); setPage(1) }} aria-pressed={type === filter.value}
            className={`rounded-full border min-h-10 px-4 text-sm font-semibold transition ${type === filter.value ? 'border-forest bg-forest text-white' : 'border-white/80 bg-white/65 text-ink backdrop-blur hover:border-forest'}`}>
            {filter.label}
          </button>
        ))}
      </div>
      <p className="text-sm text-muted">{visible.length} of {initialInstitutions.length} institutions</p>
    </div>
    {visible.length ? (
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {paged.map((institution) => (
          <article key={institution.id} className="glass-light rounded-3xl flex flex-col p-4 sm:p-5">
            <div className="flex items-start justify-between">
              <span className="grid size-11 place-items-center rounded-full bg-forest font-bold text-lime">{initials(institution.name)}</span>
              <span className="rounded-full bg-soft px-3 py-1 text-xs font-bold text-forest-2 font-mono">{typeLabel(institution.type)}</span>
            </div>
            <h3 className="mt-4 font-bold">{institution.name}</h3>
            <p className="mt-1 flex items-center gap-1 text-sm text-muted"><MapPin className="size-3.5" />{institution.state} · <span className="capitalize">{institution.ownership}</span></p>
            {institution.yearEstablished ? <p className="mt-1 text-sm text-muted">Established {institution.yearEstablished}</p> : null}
            <Link href={`/admin/institutions/${institution.id}`} className="mt-auto flex min-h-9 items-center gap-2 pt-3 text-sm font-bold text-forest-2">View courses<ArrowRight className="size-4" /></Link>
          </article>
        ))}
      </section>
    ) : (
      <div className="glass-light rounded-3xl p-12 text-center">
        <h3 className="font-bold">No institutions found</h3>
        
      </div>
    )}
    <Pagination page={safePage} totalPages={totalPages} onPage={setPage} />
  </>
}
