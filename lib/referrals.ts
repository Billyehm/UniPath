import { createHash, randomInt } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/database.types'
import { getVtpassEnvironment } from '@/lib/vtpass'

type AdminClient = SupabaseClient<Database>

export const REFERRAL_REWARD_KOBO = 10000

export function normalizeNigerianPhone(value: string | null | undefined) {
  const digits = String(value ?? '').replace(/\D/g, '')
  if (/^0[789]\d{9}$/.test(digits)) return `234${digits.slice(1)}`
  if (/^234[789]\d{9}$/.test(digits)) return digits
  return null
}

export function hashPhone(normalizedPhone: string) {
  return createHash('sha256').update(normalizedPhone).digest('hex')
}

function createReferralCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let suffix = ''
  for (let index = 0; index < 8; index += 1) suffix += alphabet[randomInt(alphabet.length)]
  return `UP-${suffix}`
}

export async function ensureReferralCode(admin: AdminClient, userId: string) {
  const { data: existing, error: existingError } = await admin
    .from('referral_codes')
    .select('code')
    .eq('user_id', userId)
    .maybeSingle()
  if (existingError) throw existingError
  if (existing) return existing.code

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = createReferralCode()
    const { data, error } = await admin
      .from('referral_codes')
      .insert({ user_id: userId, code })
      .select('code')
      .single()
    if (!error && data) return data.code

    const { data: raced } = await admin
      .from('referral_codes')
      .select('code')
      .eq('user_id', userId)
      .maybeSingle()
    if (raced) return raced.code
  }
  throw new Error('Could not create a referral code.')
}

async function hasCompletedPayment(admin: AdminClient, userId: string) {
  const [applicationResult, paymentResult, epinResult] = await Promise.all([
    admin.from('applications').select('payment_status').eq('user_id', userId).maybeSingle(),
    admin.from('payments').select('id,verified_at,created_at').eq('user_id', userId).eq('status', 'successful').order('created_at', { ascending: true }).limit(1).maybeSingle(),
    admin.from('epin_orders').select('id,created_at').eq('user_id', userId).eq('status', 'delivered').order('created_at', { ascending: true }).limit(1).maybeSingle(),
  ])
  const paidAt = paymentResult.data?.verified_at || paymentResult.data?.created_at || epinResult.data?.created_at || null
  return {
    paid: applicationResult.data?.payment_status === 'paid' || Boolean(paymentResult.data) || Boolean(epinResult.data),
    paidAt,
  }
}

export async function attachReferral(
  admin: AdminClient,
  input: { referredUserId: string; code: string; phone?: string | null },
) {
  const code = input.code.trim().toUpperCase()
  if (!/^[A-Z0-9-]{6,24}$/.test(code)) return { attached: false, reason: 'invalid_code' as const }

  const { data: existing } = await admin
    .from('referrals')
    .select('id,status')
    .eq('referred_user_id', input.referredUserId)
    .maybeSingle()
  if (existing) return { attached: false, reason: 'already_referred' as const, referralId: existing.id }

  const { data: owner } = await admin
    .from('referral_codes')
    .select('user_id')
    .eq('code', code)
    .maybeSingle()
  if (!owner) return { attached: false, reason: 'invalid_code' as const }
  if (owner.user_id === input.referredUserId) return { attached: false, reason: 'self_referral' as const }

  const payment = await hasCompletedPayment(admin, input.referredUserId)
  if (payment.paid) return { attached: false, reason: 'already_paid' as const }

  const normalizedPhone = normalizeNigerianPhone(input.phone)
  const phoneHash = normalizedPhone ? hashPhone(normalizedPhone) : null
  if (phoneHash) {
    const { data: phoneUsed } = await admin
      .from('referrals')
      .select('id')
      .eq('referred_phone_hash', phoneHash)
      .maybeSingle()
    if (phoneUsed) return { attached: false, reason: 'phone_already_used' as const }
  }

  const { data, error } = await admin
    .from('referrals')
    .insert({
      referrer_id: owner.user_id,
      referred_user_id: input.referredUserId,
      referral_code: code,
      referred_phone_hash: phoneHash,
      referred_phone_last4: normalizedPhone?.slice(-4) ?? null,
    })
    .select('id')
    .single()
  if (error) {
    if (error.code === '23505') return { attached: false, reason: 'already_referred' as const }
    throw error
  }
  return { attached: true, referralId: data.id }
}

export async function qualifyReferralForUser(admin: AdminClient, referredUserId: string) {
  const { data: referral, error } = await admin
    .from('referrals')
    .select('id,referrer_id,referred_phone_hash,status')
    .eq('referred_user_id', referredUserId)
    .maybeSingle()
  if (error) throw error
  if (!referral || referral.status === 'rejected' || referral.status === 'rewarded') {
    return { qualified: referral?.status === 'rewarded', reason: referral?.status ?? 'no_referral' }
  }

  const { data: schoolAccess } = await admin
    .from('student_access')
    .select('source,status')
    .eq('user_id', referredUserId)
    .maybeSingle()
  if (schoolAccess?.source === 'school' && schoolAccess.status === 'active') {
    return { qualified: false, reason: 'school_free_pass' }
  }

  const [{ data: profile }, payment] = await Promise.all([
    admin.from('user_profiles').select('full_name,phone').eq('user_id', referredUserId).maybeSingle(),
    hasCompletedPayment(admin, referredUserId),
  ])
  const normalizedPhone = normalizeNigerianPhone(profile?.phone)
  const verified = Boolean(profile?.full_name?.trim() && normalizedPhone)
  if (!verified || !payment.paid || !normalizedPhone) {
    return { qualified: false, reason: !verified ? 'verification_incomplete' : 'payment_incomplete' }
  }

  const phoneHash = hashPhone(normalizedPhone)
  const { data: duplicatePhone } = await admin
    .from('referrals')
    .select('id')
    .eq('referred_phone_hash', phoneHash)
    .neq('id', referral.id)
    .maybeSingle()
  if (duplicatePhone) {
    await admin.from('referrals').update({
      status: 'rejected',
      rejection_reason: 'phone_already_used',
      updated_at: new Date().toISOString(),
    }).eq('id', referral.id)
    return { qualified: false, reason: 'phone_already_used' }
  }

  const now = new Date().toISOString()
  const { error: updateError } = await admin.from('referrals').update({
    status: 'qualified',
    referred_phone_hash: phoneHash,
    referred_phone_last4: normalizedPhone.slice(-4),
    verified_at: now,
    paid_at: payment.paidAt || now,
    qualified_at: now,
    updated_at: now,
  }).eq('id', referral.id)
  if (updateError) {
    if (updateError.code === '23505') {
      await admin.from('referrals').update({
        status: 'rejected',
        rejection_reason: 'phone_already_used',
        updated_at: now,
      }).eq('id', referral.id)
      return { qualified: false, reason: 'phone_already_used' }
    }
    throw updateError
  }

  const { error: rewardError } = await admin.from('referral_rewards').insert({
    referral_id: referral.id,
    referrer_id: referral.referrer_id,
    amount_kobo: REFERRAL_REWARD_KOBO,
    status: 'available',
    environment: getVtpassEnvironment(),
  })
  if (rewardError && rewardError.code !== '23505') throw rewardError
  return { qualified: true, reason: 'qualified' }
}

export async function qualifyReferralBestEffort(admin: AdminClient, referredUserId: string) {
  try {
    return await qualifyReferralForUser(admin, referredUserId)
  } catch {
    return { qualified: false, reason: 'qualification_check_failed' }
  }
}
