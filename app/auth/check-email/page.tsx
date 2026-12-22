'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Check, GraduationCap, MailCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

function CheckEmailContent() {
  const searchParams = useSearchParams()
  const email = searchParams.get('email') ?? ''
  const nextParam = searchParams.get('next') ?? ''
  const next = nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/dashboard'
  const [code, setCode] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [resending, setResending] = useState(false)
  const [notice, setNotice] = useState('')
  const [noticeType, setNoticeType] = useState<'success' | 'error'>('success')

  useEffect(() => {
    const supabase = createClient()
    let stopped = false
    async function checkConfirmed() {
      const { data } = await supabase.auth.getSession()
      if (stopped) return
      if (data.session) { window.location.href = next; return }
      if (!email) return
      const response = await fetch('/api/auth/confirmation-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
        cache: 'no-store',
      }).catch(() => null)
      const result = await response?.json().catch(() => null) as { confirmed?: boolean } | null
      if (!stopped && result?.confirmed) {
        window.location.href = `/auth?confirmed=1&email=${encodeURIComponent(email)}`
      }
    }
    checkConfirmed()
    const timer = window.setInterval(checkConfirmed, 5000)
    const onVisible = () => { if (document.visibilityState === 'visible') checkConfirmed() }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', checkConfirmed)
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!stopped && session) window.location.href = next
    })
    return () => {
      stopped = true
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', checkConfirmed)
      listener.subscription.unsubscribe()
    }
  }, [email, next])

  async function resend() {
    if (!email || resending) return
    setResending(true)
    setNotice('')
    const supabase = createClient()
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    })
    if (error) {
      setNotice(error.message)
      setNoticeType('error')
    } else {
      setNotice('Confirmation email resent. Check your inbox.')
      setNoticeType('success')
    }
    setResending(false)
  }

  async function verifyCode() {
    if (!email || code.length !== 6 || verifying) return
    setVerifying(true)
    setNotice('')
    const supabase = createClient()
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'signup' })
    if (error) {
      setNotice(error.message)
      setNoticeType('error')
      setVerifying(false)
      return
    }
    window.location.href = next
  }

  return <div className="auth-form-wrap">
    <div className="auth-mobile-brand"><GraduationCap />UniPath</div>
    <div className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-50 text-emerald-700"><MailCheck className="size-8" /></div>
    <p className="eyebrow-dark mt-6 text-center">Almost there</p>
    <h2 className="text-center">Check your email</h2>
    <p className="mt-3 text-center text-[#667069]">We sent a confirmation code and link to <strong className="text-[#17351f]">{email || 'your email address'}</strong>. Enter the code here, or click the link in the email.</p>
    <p className="mt-3 text-center text-sm text-[#667069]">Can’t find it? Check your spam or junk folder.</p>
    {notice && <p role="alert" className={noticeType === 'success' ? 'mt-4 text-center text-sm font-medium text-emerald-700' : 'mt-4 text-center text-sm font-medium text-red-600'}>{notice}</p>}
    <form className="auth-form mt-6" onSubmit={(event) => { event.preventDefault(); verifyCode() }}>
      <label>Confirmation code<input value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="123456" required /></label>
      <button type="submit" disabled={verifying || !email || code.length !== 6} className="adm-button button-primary full-button">{verifying ? <><span className="spinner" />Verifying…</> : 'Verify code'}</button>
    </form>
    <div className="mt-4">
      <button type="button" onClick={resend} disabled={resending || !email} className="adm-button button-primary full-button">{resending ? <><span className="spinner" />Resending…</> : 'Resend confirmation email'}</button>
    </div>
    <div className="auth-switch"><Link href="/auth">Back to sign in</Link></div>
  </div>
}

export default function CheckEmailPage() {
  return <main className="auth-shell">
    <section className="auth-story"><Link href="/" className="auth-brand"><span><GraduationCap /></span>UniPath</Link><div><p className="auth-eyebrow">A clearer path to university</p><h1>Everything you need to keep moving forward.</h1><ul><li><Check />See what you’ve completed</li><li><Check />Know what you’re waiting for</li><li><Check />Understand what to do next</li></ul></div><p>Built for Nigerian university applicants.</p></section>
    <section className="auth-form-side"><Suspense><CheckEmailContent /></Suspense></section>
  </main>
}
