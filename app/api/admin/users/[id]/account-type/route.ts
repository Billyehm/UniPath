import { NextResponse } from 'next/server'
import { isAccountType, isAccountTypeSchemaMissing } from '@/lib/account-type'
import { getApiUser } from '@/lib/api-auth'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

/** Staff-only: change a user between student and school (or blank = chooser). */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, staff } = await getApiUser()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  if (!staff) return NextResponse.json({ error: 'Staff access required.' }, { status: 403 })

  const { id } = await params
  const body = await request.json().catch(() => null)
  const accountType = body?.accountType ?? null
  if (accountType !== null && !isAccountType(accountType)) {
    return NextResponse.json({ error: 'Account type must be student, school, or blank.' }, { status: 400 })
  }

  const admin = createAdminClient()
  try {
    const { data: target, error: targetError } = await admin
      .from('users').select('id,email,role,account_type').eq('id', id).maybeSingle()
    if (targetError) throw targetError
    if (!target) return NextResponse.json({ error: 'User not found.' }, { status: 404 })
    if (target.role === 'admin' || target.role === 'support_agent') {
      return NextResponse.json({ error: 'Staff accounts do not have a student/school account type.' }, { status: 403 })
    }
    const { data: staffRow } = await admin
      .from('admin_users').select('user_id').eq('user_id', id).eq('is_active', true).maybeSingle()
    if (staffRow) {
      return NextResponse.json({ error: 'Staff accounts do not have a student/school account type.' }, { status: 403 })
    }

    const updated = await admin
      .from('users')
      .update({ account_type: accountType, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('id,email,account_type')
      .single()
    if (updated.error) throw updated.error
    return NextResponse.json({ user: updated.data })
  } catch (error) {
    if (isAccountTypeSchemaMissing(error)) {
      return NextResponse.json(
        { error: 'Account type is waiting for the database update (public.users.account_type).' },
        { status: 503 },
      )
    }
    return NextResponse.json({ error: 'Unable to change the account type.' }, { status: 503 })
  }
}
