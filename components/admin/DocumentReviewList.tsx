'use client'

import { useMemo, useState } from 'react'
import { ArrowDownAZ } from 'lucide-react'
import DocumentReviewCard from '@/components/admin/DocumentReviewCard'
import type { DocumentReviewItem } from '@/lib/models'

type SortOption = 'uploaded-desc' | 'uploaded-asc' | 'size-desc' | 'size-asc'

export default function DocumentReviewList({ documents }: { documents: DocumentReviewItem[] }) {
  const [sort, setSort] = useState<SortOption>('uploaded-desc')
  const ordered = useMemo(() => [...documents].sort((left, right) => {
    if (sort === 'size-desc') return right.sizeBytes - left.sizeBytes
    if (sort === 'size-asc') return left.sizeBytes - right.sizeBytes
    const difference = new Date(left.submittedAt).getTime() - new Date(right.submittedAt).getTime()
    return sort === 'uploaded-desc' ? -difference : difference
  }), [documents, sort])

  return <div className="flex flex-col gap-4"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex flex-wrap gap-2 text-sm"><span className="rounded-full bg-white/70 px-4 py-2 backdrop-blur ring-1 ring-line">All {documents.length}</span><span className="rounded-full bg-warning-soft ring-1 ring-warning/20 px-4 py-2 text-warning">Checking {documents.filter((item) => item.reviewStatus === 'pending').length}</span></div><label className="flex h-11 items-center gap-2 rounded-full border border-white/80 bg-white/75 backdrop-blur px-3 text-sm font-semibold"><ArrowDownAZ className="size-4 text-moss" /><span>Sort</span><select value={sort} onChange={(event) => setSort(event.target.value as SortOption)} className="h-full bg-transparent text-sm font-normal outline-none"><option value="uploaded-desc">Newest sent</option><option value="uploaded-asc">Oldest sent</option><option value="size-desc">Largest file</option><option value="size-asc">Smallest file</option></select></label></div><section className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 2xl:grid-cols-3">{ordered.map((document) => <DocumentReviewCard key={document.id} document={document} />)}{!ordered.length && <div className="col-span-full rounded-3xl border border-dashed border-line bg-white/50 backdrop-blur bg-white py-20 text-center text-muted">No documents sent for checking yet.</div>}</section></div>
}
