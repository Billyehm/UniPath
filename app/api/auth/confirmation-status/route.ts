import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({})) as { email?: unknown }
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ confirmed: false }, { status: 400, headers: { 'Cache-Control': 'no-store' } })
  }

  // Ask Supabase Auth directly. A public.users row alone does not prove the
  // email was confirmed: rows can exist from manual database creation, which
  // used to bounce the code page straight back to sign in.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (url && serviceRoleKey) {
    try {
      const response = await fetch(`${url}/auth/v1/admin/users?filter=${encodeURIComponent(email)}`, {
        headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` },
        cache: 'no-store',
      })
      if (response.ok) {
        const result = await response.json().catch(() => null) as {
          users?: Array<{ email?: string; email_confirmed_at?: string | null; confirmed_at?: string | null }>
        } | null
        const match = result?.users?.find((user) => user.email?.toLowerCase() === email)
        return NextResponse.json(
          { confirmed: Boolean(match?.email_confirmed_at || match?.confirmed_at), exists: Boolean(match) },
          { headers: { 'Cache-Control': 'no-store' } },
        )
      }
    } catch {
      // Fall through to the profile-row check below.
    }
  }

  const admin = createAdminClient()
  const { data } = await admin.from('users').select('id').eq('email', email).maybeSingle()
  return NextResponse.json({ confirmed: Boolean(data), exists: Boolean(data) }, { headers: { 'Cache-Control': 'no-store' } })
}
