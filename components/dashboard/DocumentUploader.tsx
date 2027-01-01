'use client'

import { FormEvent, useState } from 'react'
import { UploadCloud } from 'lucide-react'
import { useRouter } from 'next/navigation'
import Toast from '@/components/Toast'
import { UploadInfoButton } from '@/components/UploadInfo'
import { documentUploaderGuides } from '@/lib/upload-guides'

const DOCUMENT_TYPES = ['WAEC Result', 'JAMB Profile', 'Passport Photograph', 'Other'] as const

export default function DocumentUploader() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [documentType, setDocumentType] = useState<(typeof DOCUMENT_TYPES)[number]>('WAEC Result')
  const guide = documentUploaderGuides[documentType]

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError('')
    const response = await fetch('/api/documents', { method: 'POST', body: new FormData(event.currentTarget) })
    const result = await response.json()
    if (!response.ok) { setError(result.error || 'Sending failed. Try again.'); setLoading(false); return }
    event.currentTarget.reset(); setOpen(false); setLoading(false); router.refresh()
  }

  if (!open) {
    return (
      <div>
        <button onClick={() => setOpen(true)} className="flex min-h-11 items-center gap-2 rounded-full bg-[#17351f] px-5 text-sm font-semibold text-white">
          <UploadCloud className="size-4" />Send document for checking
        </button>
        {error && <Toast message={error} onDismiss={() => setError('')} />}
      </div>
    )
  }

  return (
    <div>
      <form onSubmit={upload} className="rounded-3xl border border-forest/[.07] bg-white p-4 shadow-lg">
        <label className="block text-sm font-semibold">
          Document type
          <select
            name="documentType"
            value={documentType}
            onChange={(event) => setDocumentType(event.target.value as (typeof DOCUMENT_TYPES)[number])}
            className="mt-1 h-11 w-full rounded-xl border border-[#cfd6cc] bg-white px-3 font-normal"
            required
          >
            {DOCUMENT_TYPES.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </label>
        <div className="up-info-heading-row mt-3">
          <span className="text-sm font-semibold">Attach your {guide.shortName || 'document'}</span>
          <UploadInfoButton guide={guide} />
        </div>
        <p className="helper-note">{guide.what}</p>
        <label className="mt-2 block text-sm font-semibold">
          File
          <input name="file" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" className="mt-1 block w-full rounded-xl border border-[#cfd6cc] p-2 text-sm font-normal" required />
        </label>
        <div className="mt-4 flex gap-2">
          <button disabled={loading} className="rounded-full bg-[#17351f] px-5 py-2.5 text-sm font-semibold text-white transition-transform active:scale-95 disabled:opacity-50">
            {loading ? <span className="flex items-center gap-2"><span className="spinner" />Sending…</span> : 'Send for checking'}
          </button>
          <button type="button" onClick={() => setOpen(false)} className="rounded-full px-4 py-2.5 text-sm font-semibold">Cancel</button>
        </div>
      </form>
      {error && <Toast message={error} onDismiss={() => setError('')} />}
    </div>
  )
}
