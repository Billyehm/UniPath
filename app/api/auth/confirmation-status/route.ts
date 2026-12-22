import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({})) as { email?: unknown }
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ confirmed: false }, { status: 400, headers: { 'Cache-Control': 'no-store' } })
  }
  const admin = createAdminClient()
  const { data } = await admin.from('users').select('id').eq('email', email).maybeSingle()
  return NextResponse.json({ confirmed: Boolean(data) }, { headers: { 'Cache-Control': 'no-store' } })
}
