import type { SupabaseClient } from '@supabase/supabase-js'
import type { AccountType, Database } from '@/lib/database.types'

export type { AccountType }

export function isAccountType(value: unknown): value is AccountType {
  return value === 'student' || value === 'school'
}

/** True when public.users.account_type does not exist yet (migration not run). */
export function isAccountTypeSchemaMissing(error: unknown) {
  if (!error || typeof error !== 'object') return false
  const record = error as { code?: string; message?: string; details?: string; hint?: string }
  const text = `${record.code || ''} ${record.message || ''} ${record.details || ''} ${record.hint || ''}`.toLowerCase()
  return (
    record.code === '42703' ||
    record.code === 'PGRST204' ||
    (text.includes('account_type') && (text.includes('does not exist') || text.includes('could not find') || text.includes('schema cache')))
  )
}

export type DbAccountType = {
  /** 'student' | 'school' when set in the database, null when blank/missing. */
  accountType: AccountType | null
  /** False when there is no public.users row yet (hand-created auth account). */
  rowExists: boolean
  /** True before the account_type migration has run; callers fall back to legacy detection. */
  schemaNeeded: boolean
}

export async function getDbAccountType(
  client: SupabaseClient<Database>,
  userId: string,
): Promise<DbAccountType> {
  const { data, error } = await client
    .from('users')
    .select('account_type')
    .eq('id', userId)
    .maybeSingle()
  if (error) {
    if (isAccountTypeSchemaMissing(error)) return { accountType: null, rowExists: true, schemaNeeded: true }
    throw error
  }
  if (!data) return { accountType: null, rowExists: false, schemaNeeded: false }
  return {
    accountType: isAccountType(data.account_type) ? data.account_type : null,
    rowExists: true,
    schemaNeeded: false,
  }
}

/**
 * School APIs are only for accounts whose database account_type is 'school'.
 * Changing a school back to 'student' in public.users makes the old school
 * workspace dormant (data kept, access off). Before the migration runs,
 * legacy membership/metadata detection still applies, so nothing locks out.
 */
export async function canUseSchoolAccount(
  client: SupabaseClient<Database>,
  userId: string,
): Promise<boolean> {
  try {
    const { accountType, schemaNeeded } = await getDbAccountType(client, userId)
    return schemaNeeded || accountType === 'school'
  } catch {
    return false
  }
}
