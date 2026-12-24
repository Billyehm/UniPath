'use client'

import { useState } from 'react'

type Value = '' | 'student' | 'school'

export default function AccountTypeAdminControl({
  userId,
  initialAccountType,
}: {
  userId: string
  initialAccountType: 'student' | 'school' | null
}) {
  const [value, setValue] = useState<Value>(initialAccountType ?? '')
  const [saved, setSaved] = useState<Value>(initialAccountType ?? '')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function save() {
    setBusy(true)
    setMessage('')
    setError('')
    const response = await fetch(`/api/admin/users/${userId}/account-type`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accountType: value || null }),
    })
    const result = await response.json().catch(() => ({}))
    setBusy(false)
    if (!response.ok) {
      setError(result.error || 'Unable to change the account type.')
      return
    }
    setSaved(value)
    setMessage(
      value === 'school'
        ? 'Saved as School. On next login or refresh they enter school setup/verification.'
        : value === 'student'
          ? 'Saved as Student. On next login or refresh they enter the student dashboard; any school workspace stays dormant.'
          : 'Saved blank. On next login they will choose Student or School.',
    )
  }

  return (
    <div className="rounded-2xl border border-[#dfe3da] bg-[#f7f8f3] p-4">
      <label className="text-xs font-bold uppercase tracking-wide text-[#7c857f]" htmlFor={`account-type-${userId}`}>
        Account type
      </label>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <select
          id={`account-type-${userId}`}
          value={value}
          onChange={(event) => setValue(event.target.value as Value)}
          className="h-11 rounded-xl border border-[#dfe3da] bg-white px-3 text-sm font-semibold outline-none focus:border-[#6c8d75]"
        >
          <option value="">Blank — user chooses on login</option>
          <option value="student">Student</option>
          <option value="school">School</option>
        </select>
        <button
          type="button"
          onClick={save}
          disabled={busy || value === saved}
          className="h-11 rounded-xl bg-[#17351f] px-4 text-sm font-bold text-[#d8ff63] transition active:scale-[.97] disabled:opacity-50"
        >
          {busy ? 'Saving…' : 'Save account type'}
        </button>
      </div>
      <p className="mt-2 text-xs leading-5 text-[#667069]">
        This is the same field as <strong>public.users.account_type</strong> in Supabase Table Editor.
        School data is kept when changed to Student; it just stops being used.
      </p>
      {message && <p role="status" className="mt-2 text-sm font-medium text-emerald-700">{message}</p>}
      {error && <p role="alert" className="mt-2 text-sm font-medium text-red-600">{error}</p>}
    </div>
  )
}
