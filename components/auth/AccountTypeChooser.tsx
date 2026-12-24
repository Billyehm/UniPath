'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Building2, GraduationCap, LogOut } from 'lucide-react'
import Logo from '@/components/Logo'
import { createClient } from '@/lib/supabase/client'
import type { AccountType } from '@/lib/account-type'

export default function AccountTypeChooser({ email }: { email: string }) {
  const [busy, setBusy] = useState<AccountType | null>(null)
  const [error, setError] = useState('')

  async function choose(accountType: AccountType) {
    if (busy) return
    setBusy(accountType)
    setError('')
    try {
      const response = await fetch('/api/account-type', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountType }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        // Already set in the database (for example by an admin): go where it says.
        if (result.redirectTo) {
          window.location.href = result.redirectTo
          return
        }
        throw new Error(result.error || 'Unable to save your choice. Please try again.')
      }
      window.location.href = result.redirectTo || (accountType === 'school' ? '/dashboard/school/setup' : '/dashboard')
    } catch (chooseError) {
      setError(chooseError instanceof Error ? chooseError.message : 'Unable to save your choice. Please try again.')
      setBusy(null)
    }
  }

  async function signOut() {
    await createClient().auth.signOut()
    document.cookie = 'unipath_last_active=; path=/; max-age=0'
    window.location.href = '/auth'
  }

  return (
    <main className="account-type-shell">
      <div className="account-type-wrap">
        <Link href="/" className="account-type-brand" aria-label="UniPath home">
          <Logo variant="light" className="h-10 w-auto" />
        </Link>
        <p className="eyebrow-dark">One quick choice</p>
        <h1>Are you a student or a school?</h1>
        <p className="account-type-helper">
          Choose how you will use UniPath{email ? <> with <strong>{email}</strong></> : null}.
          You can contact support if you chose wrong.
        </p>

        <div className="account-type-cards" role="group" aria-label="Choose account type">
          <button
            type="button"
            className="account-type-card"
            disabled={Boolean(busy)}
            onClick={() => choose('student')}
          >
            <span className="account-type-card-icon"><GraduationCap aria-hidden="true" /></span>
            <strong>Student</strong>
            <small>I am applying to a university, polytechnic or college myself.</small>
            <span className="account-type-card-action">{busy === 'student' ? 'Saving…' : 'Continue as student'}</span>
          </button>

          <button
            type="button"
            className="account-type-card"
            disabled={Boolean(busy)}
            onClick={() => choose('school')}
          >
            <span className="account-type-card-icon"><Building2 aria-hidden="true" /></span>
            <strong>School</strong>
            <small>I manage students for my secondary school.</small>
            <span className="account-type-card-action">{busy === 'school' ? 'Saving…' : 'Continue as school'}</span>
          </button>
        </div>

        <p className="account-type-note">
          School accounts complete a short profile setup and school verification before adding students.
        </p>
        {error && <p role="alert" className="account-type-error">{error}</p>}
        <button type="button" className="account-type-signout" onClick={signOut}>
          <LogOut aria-hidden="true" /> Sign out
        </button>
      </div>
    </main>
  )
}
