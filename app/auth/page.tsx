'use client'

import { FormEvent, Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowRight, Building2, Check, CircleAlert, CircleCheck, Eye, EyeOff, GraduationCap } from 'lucide-react'
import Logo from '@/components/Logo'
import { createClient } from '@/lib/supabase/client'

const SESSION_COOKIE = 'unipath_last_active'
const SESSION_COOKIE_MAX_AGE = 30 * 24 * 60 * 60 // 30 days

function stampSession() {
  document.cookie = `${SESSION_COOKIE}=${Date.now()}; path=/; max-age=${SESSION_COOKIE_MAX_AGE}; SameSite=Lax`
}

function AuthForm() {
  const searchParams = useSearchParams()
  const startsAsSignup = searchParams.get('mode') === 'signup' || searchParams.get('type') === 'school' || Boolean(searchParams.get('ref'))
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>(startsAsSignup ? 'signup' : 'signin')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState<'success' | 'error'>('error')
  const [referralCode, setReferralCode] = useState('')
  const [accountType, setAccountType] = useState<'student' | 'school'>(searchParams.get('type') === 'school' ? 'school' : 'student')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [emailValue, setEmailValue] = useState(() => searchParams.get('email') ?? '')
  const failedSignIns = useRef<{ email: string; count: number }>({ email: '', count: 0 })
  const nextPath = searchParams.get('next')
  const nextLabel = nextPath === '/dashboard/guided' ? 'your Guided Journey' : nextPath === '/dashboard/requirements' ? 'your checklist' : nextPath === '/dashboard/institutions' || nextPath === '/dashboard/my-institutions' ? 'your institutions' : nextPath === '/dashboard/documents' ? 'your documents' : nextPath === '/dashboard/payment' ? 'UniPath payment' : nextPath?.startsWith('/dashboard') ? 'your dashboard' : null

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const code = params.get('ref')?.trim().toUpperCase() || ''
    if (params.get('type') === 'school') { setAccountType('school'); setMode('signup') }
    if (params.get('mode') === 'signup') setMode('signup')
    if (params.get('confirmed') === '1') showMessage('Email confirmed. Sign in to continue.', 'success')
    if (params.get('expired') === '1') {
      params.delete('expired')
      const clean = params.toString()
      window.history.replaceState(null, '', clean ? `/auth?${clean}` : '/auth')
    }
    if (code) {
      setReferralCode(code)
      setMode('signup')
      window.localStorage.setItem('unipath_referral_code', code)
    }
  }, [])

  function showMessage(text: string, type: 'success' | 'error') {
    setMessage(text)
    setMessageType(type)
  }

  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => setMessage(''), 5000)
    return () => window.clearTimeout(timer)
  }, [message])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setMessage('')
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '')
    const password = String(form.get('password') ?? '')
    const supabase = createClient()

    if (mode === 'reset') {
      const normalizedEmail = email.trim().toLowerCase()
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        showMessage('Enter a valid email address before requesting a reset link.', 'error')
        setLoading(false)
        return
      }
      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, { redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset` })
      showMessage(error ? error.message : 'If an account exists for this email, a password-reset link has been sent. Can\u2019t find it? Check your spam or junk folder.', error ? 'error' : 'success')
      setLoading(false)
      return
    }

    if (mode === 'signup') {
      const fullName = String(form.get('name') ?? '')
      const phone = String(form.get('phone') ?? '')
      const code = accountType === 'student' ? String(form.get('referralCode') ?? referralCode).trim().toUpperCase() : ''
      if (code) window.localStorage.setItem('unipath_referral_code', code)
      const firstName = fullName.trim().split(/\s+/)[0] ?? ''
      const metadata = accountType === 'school'
        ? {
            full_name: fullName,
            first_name: firstName,
            phone,
            account_type: 'school',
            school_name: String(form.get('schoolName') ?? ''),
            school_contact_email: email.trim().toLowerCase(),
            school_contact_phone: phone,
          }
        : { full_name: fullName, first_name: firstName, phone, account_type: 'student', referral_code: code || undefined }
      const next = accountType === 'school' ? '/dashboard/school/setup' : '/dashboard'
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: metadata, emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` } })
      if (error) { showMessage(error.message, 'error'); setLoading(false); return }
      // Supabase returns a user with no identities when the email already has
      // a confirmed account, and sends no confirmation email in that case.
      // Stay here with a clear message instead of flashing the code page.
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setMode('signin')
        showMessage('An account with this email already exists. Sign in with your password. If you forgot it, use Forgot password below.', 'error')
        setLoading(false)
        return
      }
      if (!data.session) { window.location.href = `/auth/check-email?email=${encodeURIComponent(email)}&next=${encodeURIComponent(next)}`; return }
      stampSession()
      window.location.href = next
      return
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error || !data.user) {
      const normalizedEmail = email.trim().toLowerCase()
      const attempts = failedSignIns.current.email === normalizedEmail ? failedSignIns.current.count + 1 : 1
      failedSignIns.current = { email: normalizedEmail, count: attempts }
      if (attempts >= 3) {
        failedSignIns.current = { email: '', count: 0 }
        try {
          const response = await fetch('/api/auth/confirmation-status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: normalizedEmail }) })
          const result = await response.json().catch(() => null) as { exists?: boolean } | null
          setEmailValue(normalizedEmail)
          if (result?.exists) {
            setMode('reset')
            showMessage('Wrong password. Forgot password? Send a reset link to your email.', 'error')
          } else {
            setMode('signup')
            showMessage('No account with this email. Create your account here.', 'error')
          }
        } catch {
          showMessage(error?.message || 'Unable to sign in', 'error')
        }
      } else {
        showMessage(error?.message || 'Unable to sign in', 'error')
      }
      setLoading(false); return
    }
    const { data: staff } = await supabase.from('admin_users').select('user_id, roles(name)').eq('user_id', data.user.id).eq('is_active', true).maybeSingle()
    const roleName = (staff?.roles as unknown as { name: string } | null)?.name
    stampSession()
    if (staff) {
      window.location.href = roleName === 'support_agent' ? '/admin/support' : '/admin'
      return
    }
    // public.users.account_type is authoritative: school -> school setup,
    // student -> student dashboard, blank -> Student / School chooser.
    const { data: accountRow, error: accountError } = await supabase
      .from('users').select('account_type').eq('id', data.user.id).maybeSingle()
    if (!accountError) {
      const requested = new URLSearchParams(window.location.search).get('next')
      const safeNext = requested && requested.startsWith('/') && !requested.startsWith('//') ? requested : null
      window.location.href =
        accountRow?.account_type === 'school'
          ? safeNext && safeNext.startsWith('/dashboard/school') ? safeNext : '/dashboard/school/setup'
          : accountRow?.account_type === 'student'
            ? safeNext ?? '/dashboard'
            : '/auth/account-type'
      return
    }
    // Before the account_type migration runs, keep the old detection.
    const { data: schoolMember } = await supabase.from('school_members').select('school_id').eq('user_id', data.user.id).limit(1).maybeSingle()
    window.location.href = schoolMember || data.user.user_metadata?.account_type === 'school' ? '/dashboard/school/setup' : '/dashboard'
  }

  return <main className="auth-shell">
    <section className="auth-story"><Link href="/" className="auth-brand"><Logo variant="dark" className="h-11 w-auto" /></Link><div><p className="auth-eyebrow">A clearer path to university</p><h1>Everything you need to keep moving forward.</h1></div><p>Built for Nigerian university applicants.</p></section>
    <section className={`auth-form-side ${mode === 'signup' ? 'is-signup' : ''}`}><div className="auth-form-wrap"><Link href="/" className="auth-mobile-brand" aria-label="UniPath home"><Logo variant="light" className="h-10 w-auto" /></Link><p className="eyebrow-dark">{mode === 'signin' ? 'Welcome back' : mode === 'signup' ? 'Start your application' : 'Account recovery'}</p><h2>{mode === 'signin' ? 'Sign in to UniPath' : mode === 'signup' ? accountType === 'school' ? 'Create school account' : 'Create individual account' : 'Reset your password'}</h2>{mode === 'signin' && nextLabel && <p className="helper-note">Sign in to continue to {nextLabel}.</p>}
      {mode === 'signup' && <div className={`account-type-toggle ${accountType}`} role="tablist" aria-label="Account type"><span className="account-type-thumb" /><button type="button" role="tab" aria-selected={accountType === 'student'} className={accountType === 'student' ? 'active' : ''} onClick={() => setAccountType('student')}><GraduationCap />Individual</button><button type="button" role="tab" aria-selected={accountType === 'school'} className={accountType === 'school' ? 'active' : ''} onClick={() => setAccountType('school')}><Building2 />School</button></div>}
      <form className="auth-form" onSubmit={submit}>{mode === 'signup' && (accountType === 'school' ? <><label className="span-full">School name<input name="schoolName" autoComplete="organization" placeholder="Enter school name" required /></label><label>Contact person<input name="name" autoComplete="name" placeholder="Full name" required /></label><label>Contact phone<input name="phone" type="tel" autoComplete="tel" placeholder="08012345678" required /></label></> : <label className="span-phone">Full name<input name="name" autoComplete="name" placeholder="Enter your full name" required /></label>)}<label className="span-phone">Email address<input type="email" name="email" value={emailValue} onChange={(event) => setEmailValue(event.target.value)} autoComplete="email" placeholder="you@example.com" required /></label>{mode !== 'reset' && <label className={accountType === 'school' ? 'span-phone' : 'span-full'}>Password<div className="password-field"><input type={showPassword ? 'text' : 'password'} name="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} placeholder="At least 8 characters" minLength={8} required /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff /> : <Eye />}</button></div></label>}{mode === 'signup' && accountType === 'student' && <><label>Phone (optional)<input name="phone" type="tel" autoComplete="tel" placeholder="08012345678" /></label><label>Referral (optional)<input name="referralCode" value={referralCode} onChange={(event) => setReferralCode(event.target.value.toUpperCase())} autoComplete="off" placeholder="Code" /></label></>}{mode === 'signin' && <div className="auth-options"><label><input type="checkbox" />Remember me</label><button type="button" onClick={() => { setMode('reset'); setMessage('') }}>Forgot password?</button></div>}{mode === 'signup' && <label className="auth-terms-check"><input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} /><span>I agree to UniPath’s <a href="/terms" target="_blank" rel="noreferrer">Terms of Use</a> and <a href="/privacy" target="_blank" rel="noreferrer">Privacy Policy</a>.</span></label>}<button className="adm-button button-primary full-button" disabled={loading || (mode === 'signup' && !acceptedTerms)} type="submit">{loading ? <><span className="spinner" />Please wait…</> : <>{mode === 'signin' ? 'Sign in' : mode === 'signup' ? accountType === 'school' ? 'Create school account' : 'Create individual student account' : 'Send reset link'} <ArrowRight /></>}</button></form>
      {mode === 'signin' && <p className="auth-terms"><a href="/terms" target="_blank" rel="noreferrer">Terms of Use</a> · <a href="/privacy" target="_blank" rel="noreferrer">Privacy Policy</a></p>}
      {message && <div role="alert" className={messageType === 'success' ? 'auth-toast auth-toast-success' : 'auth-toast auth-toast-error'}>{messageType === 'success' ? <CircleCheck /> : <CircleAlert />}<span>{message}</span></div>}
      {mode === 'reset' ? <div className="auth-switch">Remembered your password? <button onClick={() => { setMode('signin'); setMessage('') }}>Sign in</button></div> : <div className="auth-switch">{mode === 'signin' ? 'New to UniPath?' : 'Already have an account?'} <button onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setMessage('') }}>{mode === 'signin' ? 'Create an account' : 'Sign in'}</button></div>}</div></section>
  </main>
}

export default function AuthPage() {
  return <Suspense fallback={null}><AuthForm /></Suspense>
}
