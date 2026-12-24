import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database } from '@/lib/database.types'
import { isSupabaseConfigured, getSupabaseEnv } from '@/lib/supabase/env'
import { isSchemaMissingError, schoolRowToProfile } from '@/lib/school-profile'

const authRoutes = ['/dashboard', '/admin', '/operations']

const LAST_ACTIVE_COOKIE = 'unipath_last_active'
const SESSION_TTL_MS = 5 * 60 * 60 * 1000 // 5 hours of inactivity
const COOKIE_MAX_AGE = 30 * 24 * 60 * 60 // 30 days

export async function updateSession(request: NextRequest) {
  if (!isSupabaseConfigured()) return NextResponse.next({ request })

  request.headers.set('x-pathname', request.nextUrl.pathname)
  let response = NextResponse.next({ request })
  const { url, publishableKey } = getSupabaseEnv()
  const supabase = createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })

  const { data } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub
  const pathname = request.nextUrl.pathname
  const needsAuth = authRoutes.some((route) => pathname === route || pathname.startsWith(`${route}/`))

  if (needsAuth && !userId) {
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = '/auth'
    loginUrl.searchParams.set('next', pathname)
    const redirect = NextResponse.redirect(loginUrl)
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
    return redirect
  }

  if (userId) {
    const lastActive = Number(request.cookies.get(LAST_ACTIVE_COOKIE)?.value || 0)
    if (!lastActive) {
      // Session without an activity stamp (e.g. created before this shipped): start the window now.
      response.cookies.set(LAST_ACTIVE_COOKIE, String(Date.now()), {
        path: '/',
        maxAge: COOKIE_MAX_AGE,
        sameSite: 'lax',
      })
    } else if (Date.now() - lastActive > SESSION_TTL_MS) {
      // Away for over 5 hours: sign out and send back to the login page.
      await supabase.auth.signOut()
      const expiredUrl = request.nextUrl.clone()
      expiredUrl.pathname = '/auth'
      expiredUrl.search = ''
      expiredUrl.searchParams.set('expired', '1')
      const redirect = NextResponse.redirect(expiredUrl)
      response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
      redirect.cookies.set(LAST_ACTIVE_COOKIE, '', { path: '/', maxAge: 0 })
      return redirect
    } else if (Date.now() - lastActive > 60_000) {
      // Still active: slide the 5-hour inactivity window forward (throttled to once a minute).
      response.cookies.set(LAST_ACTIVE_COOKIE, String(Date.now()), {
        path: '/',
        maxAge: COOKIE_MAX_AGE,
        sameSite: 'lax',
      })
    }
  }


  // School gate, enforced here on every request (including client-side
  // navigation, where the dashboard layout does not re-run). A school that
  // has not finished profile setup and verification can only open setup,
  // profile, notifications, support, messages and settings. Clicking top
  // navigation or refreshing must not let it into the Student Dashboard.
  const schoolAllowedPaths = ['/dashboard/school/setup', '/dashboard/profile', '/dashboard/settings', '/dashboard/messages', '/dashboard/notifications']
  const isDashboardPath = pathname === '/dashboard' || pathname.startsWith('/dashboard/')
  const isSchoolAllowedPath = schoolAllowedPaths.includes(pathname) || pathname === '/dashboard/support' || pathname.startsWith('/dashboard/support/')
  if (userId && isDashboardPath && !isSchoolAllowedPath) {
    const redirectTo = (destinationPath: string) => {
      const destination = request.nextUrl.clone()
      destination.pathname = destinationPath
      destination.search = ''
      const redirect = NextResponse.redirect(destination)
      response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
      return redirect
    }
    const { data: account, error: accountError } = await supabase
      .from('users')
      .select('role,account_type')
      .eq('id', userId)
      .maybeSingle()
    if (!accountError) {
      const role = account?.role
      if (role !== 'admin' && role !== 'support_agent') {
        if (!account || !account.account_type) return redirectTo('/auth/account-type')
        if (account.account_type === 'school') {
          const { data: membership } = await supabase
            .from('school_members')
            .select('school_id')
            .eq('user_id', userId)
            .maybeSingle()
          if (!membership?.school_id) return redirectTo('/dashboard/school/setup')
          const extended = await supabase
            .from('schools')
            .select('name,address,city,state,contact_name,contact_phone,verification_status')
            .eq('id', membership.school_id)
            .maybeSingle()
          if (!extended.error && extended.data) {
            const profile = schoolRowToProfile(extended.data as Record<string, unknown>)
            const verificationStatus = typeof extended.data.verification_status === 'string' ? extended.data.verification_status : 'not_submitted'
            if (!profile.complete || verificationStatus !== 'approved') return redirectTo('/dashboard/school/setup')
          } else if (extended.error && isSchemaMissingError(extended.error)) {
            // Profile/verification columns not migrated yet: do not lock out.
          }
          // Unexpected read errors fail open here; the layout check and the
          // school APIs still enforce the gate on full loads and writes.
        }
      }
    }
    // account_type column missing (pre-migration) also fails open, as before.
  }

  if (userId && (pathname.startsWith('/admin') || pathname.startsWith('/operations'))) {
    const { data: staff } = await supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', userId)
      .eq('is_active', true)
      .maybeSingle()

    if (!staff) {
      const destination = request.nextUrl.clone()
      destination.pathname = '/dashboard'
      destination.search = ''
      const redirect = NextResponse.redirect(destination)
      response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
      return redirect
    }
  }

  return response
}
