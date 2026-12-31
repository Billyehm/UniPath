'use client'

import { ClipboardEvent, KeyboardEvent, Suspense, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Logo from '@/components/Logo'
import { useSearchParams } from 'next/navigation'
import { Check, MailCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

function CheckEmailContent() {
  const searchParams = useSearchParams()
  const email = searchParams.get('email') ?? ''
  const nextParam = searchParams.get('next') ?? ''
  const next = nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/dashboard'
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''))
  const code = digits.join('')
  const inputRefs = useRef<Array<HTMLInputElement | null>>([])
  const [verifying, setVerifying] = useState(false)
  const [resending, setResending] = useState(false)
  const [notice, setNotice] = useState('')
  const [noticeType, setNoticeType] = useState<'success' | 'error'>('success')

  useEffect(() => {
    const supabase = createClient()
    let stopped = false
    let baselineChecked = false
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
      if (stopped) return
      if (!baselineChecked) {
        baselineChecked = true
        // Already confirmed before this page loaded usually means the email
        // already had an account. Stay on the code page with a clear note
        // instead of flashing and bouncing back to sign in.
        if (result?.confirmed) {
          setNotice('This email looks already confirmed. If you already have an account, go back and sign in. If you just signed up, enter the code from your email or resend it below.')
          setNoticeType('error')
        }
        return
      }
      if (result?.confirmed) {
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

  function focusDigit(index: number) {
    const input = inputRefs.current[Math.max(0, Math.min(5, index))]
    input?.focus()
    input?.select()
  }

  function fillFrom(index: number, value: string) {
    const incoming = value.replace(/\D/g, '').slice(0, 6 - index)
    if (!incoming) return
    setDigits((current) => {
      const next = [...current]
      incoming.split('').forEach((digit, offset) => { next[index + offset] = digit })
      return next
    })
    focusDigit(Math.min(5, index + incoming.length))
  }

  function handleDigitChange(index: number, value: string) {
    const clean = value.replace(/\D/g, '')
    if (!clean) {
      setDigits((current) => current.map((digit, i) => i === index ? '' : digit))
      return
    }
    // Handles typing, browser/SMS autofill into the first box, and any
    // multi-digit value a mobile keyboard delivers at once.
    fillFrom(index, clean)
  }

  function handleDigitKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      event.preventDefault()
      setDigits((current) => current.map((digit, i) => i === index - 1 ? '' : digit))
      focusDigit(index - 1)
    } else if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault()
      focusDigit(index - 1)
    } else if (event.key === 'ArrowRight' && index < 5) {
      event.preventDefault()
      focusDigit(index + 1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      focusDigit(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      focusDigit(5)
    }
  }

  function handlePaste(index: number, event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault()
    fillFrom(index, event.clipboardData.getData('text'))
  }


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
    <div className="auth-mobile-brand"><Logo variant="light" className="h-10 w-auto" /></div>
    <div className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-50 text-emerald-700"><MailCheck className="size-8" /></div>
    <p className="eyebrow-dark mt-6 text-center">Almost there</p>
    <h2 className="text-center">Check your email</h2>
    <p className="mt-3 text-center text-[#667069]">We sent a confirmation code and link to <strong className="text-[#17351f]">{email || 'your email address'}</strong>. Enter the code here, or click the link in the email.</p>
    <p className="mt-3 text-center text-sm text-[#667069]">Can’t find it? Check your spam or junk folder.</p>
    {notice && <p role="alert" className={noticeType === 'success' ? 'mt-4 text-center text-sm font-medium text-emerald-700' : 'mt-4 text-center text-sm font-medium text-red-600'}>{notice}</p>}
    <form className="auth-form mt-6" onSubmit={(event) => { event.preventDefault(); verifyCode() }}>
      <div className="otp-field">
        <span id="confirmation-code-label">Confirmation code</span>
        <div className="otp-boxes" role="group" aria-labelledby="confirmation-code-label">
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={(element) => { inputRefs.current[index] = element }}
              className="otp-box"
              value={digit}
              onChange={(event) => handleDigitChange(index, event.target.value)}
              onKeyDown={(event) => handleDigitKeyDown(index, event)}
              onPaste={(event) => handlePaste(index, event)}
              onFocus={(event) => event.currentTarget.select()}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete={index === 0 ? 'one-time-code' : 'off'}
              aria-label={`Confirmation code digit ${index + 1} of 6`}
              maxLength={index === 0 ? 6 : 1}
              disabled={verifying}
            />
          ))}
        </div>
        <small className="text-sm font-normal text-[#667069]">You can paste the full code into the first box.</small>
      </div>
      <button type="submit" disabled={verifying || !email || code.length !== 6} className="adm-button button-primary full-button">{verifying ? <><span className="spinner" />Verifying…</> : 'Verify code'}</button>
    </form>
    <div className="mt-4">
      <button type="button" onClick={resend} disabled={resending || !email} className="adm-button button-secondary full-button">{resending ? <><span className="spinner" />Resending…</> : 'Resend confirmation email'}</button>
    </div>
    <div className="auth-switch"><Link href="/auth">Back to sign in</Link></div>
  </div>
}

export default function CheckEmailPage() {
  return <main className="auth-shell">
    <section className="auth-story"><Link href="/" className="auth-brand"><Logo variant="dark" className="h-11 w-auto" /></Link><div><p className="auth-eyebrow">A clearer path to university</p><h1>Everything you need to keep moving forward.</h1><ul><li><Check />See what you’ve completed</li><li><Check />Know what you’re waiting for</li><li><Check />Understand what to do next</li></ul></div><p>Built for Nigerian university applicants.</p></section>
    <section className="auth-form-side"><Suspense><CheckEmailContent /></Suspense></section>
  </main>
}
