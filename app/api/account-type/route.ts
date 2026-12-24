import { NextResponse } from 'next/server'
import { getDbAccountType, isAccountType, isAccountTypeSchemaMissing } from '@/lib/account-type'
import { getApiUser } from '@/lib/api-auth'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

function redirectFor(accountType: string) {
  return accountType === 'school' ? '/dashboard/school/setup' : '/dashboard'
}

/**
 * Sets the caller's own account_type, but only while it is still blank.
 * Later changes are database/admin only (public.users.account_type), so a
 * student cannot flip themselves into a school account from the app.
 */
export async function POST(request: Request) {
  const { supabase, user, staff } = await getApiUser()
  // getApiUser needs a public.users row; a hand-created auth account may not
  // have one yet, so fall back to the auth claims for identity.
  let userId = user?.id
  let email = user?.email
  if (!userId) {
    const { data } = await supabase.auth.getClaims()
    userId = data?.claims?.sub
    email = typeof data?.claims?.email === 'string' ? data.claims.email : undefined
  }
  if (!userId || !email) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  }
  if (staff) {
    return NextResponse.json({ error: 'Staff accounts do not choose Student or School.' }, { status: 403 })
  }

  const body = await request.json().catch(() => null)
  const accountType = body?.accountType
  if (!isAccountType(accountType)) {
    return NextResponse.json({ error: 'Choose Student or School.' }, { status: 400 })
  }

  const admin = createAdminClient()
  const { data: staffRow } = await admin
    .from('admin_users').select('user_id').eq('user_id', userId).eq('is_active', true).maybeSingle()
  if (staffRow) {
    return NextResponse.json({ error: 'Staff accounts do not choose Student or School.' }, { status: 403 })
  }
  try {
    const current = await getDbAccountType(admin, userId)
    if (current.schemaNeeded) {
      return NextResponse.json(
        { error: 'Account type setup is waiting for the database update. Please try again later.' },
        { status: 503 },
      )
    }
    if (current.accountType) {
      return NextResponse.json(
        {
          error: 'Your account type is already set. Contact support if it is wrong.',
          accountType: current.accountType,
          redirectTo: redirectFor(current.accountType),
        },
        { status: 409 },
      )
    }

    if (!current.rowExists) {
      const { data: authData } = await supabase.auth.getUser()
      const fullName =
        typeof authData.user?.user_metadata?.full_name === 'string'
          ? authData.user.user_metadata.full_name
          : ''
      const inserted = await admin
        .from('users')
        .insert({ id: userId, email: email.toLowerCase(), account_type: accountType })
        .select('account_type')
        .single()
      if (inserted.error) throw inserted.error
      await admin.from('user_profiles').insert({ user_id: userId, full_name: fullName })
    } else {
      // Only update while still blank, so a value set by an admin in the
      // database at the same moment is never overwritten.
      const updated = await admin
        .from('users')
        .update({ account_type: accountType, updated_at: new Date().toISOString() })
        .eq('id', userId)
        .is('account_type', null)
        .select('account_type')
        .maybeSingle()
      if (updated.error) throw updated.error
      if (!updated.data) {
        const latest = await getDbAccountType(admin, userId)
        if (latest.accountType) {
          return NextResponse.json(
            {
              error: 'Your account type is already set. Contact support if it is wrong.',
              accountType: latest.accountType,
              redirectTo: redirectFor(latest.accountType),
            },
            { status: 409 },
          )
        }
        throw new Error('Account type was not saved.')
      }
    }

    return NextResponse.json({ accountType, redirectTo: redirectFor(accountType) })
  } catch (error) {
    if (isAccountTypeSchemaMissing(error)) {
      return NextResponse.json(
        { error: 'Account type setup is waiting for the database update. Please try again later.' },
        { status: 503 },
      )
    }
    return NextResponse.json({ error: 'Unable to save your choice. Please try again.' }, { status: 503 })
  }
}
