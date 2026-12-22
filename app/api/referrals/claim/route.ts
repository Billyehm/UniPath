import { NextResponse } from 'next/server'
import { getApiUser } from '@/lib/api-auth'
import type { Json } from '@/lib/database.types'
import { hashPhone, normalizeNigerianPhone } from '@/lib/referrals'
import { createAdminClient } from '@/lib/supabase/admin'
import { referralClaimSchema, zodErrorMessage } from '@/lib/validation'
import { createVtpassRequestId, getVtpassEnvironment, purchaseAirtime } from '@/lib/vtpass'

export async function POST(request: Request) {
  const { user } = await getApiUser()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const parsed = referralClaimSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: zodErrorMessage(parsed.error) }, { status: 400 })

  const environment = getVtpassEnvironment()
  if (environment === 'live' && process.env.REFERRAL_AIRTIME_LIVE !== '1') {
    return NextResponse.json({ error: 'Live referral airtime is not enabled yet.' }, { status: 403 })
  }

  const normalizedPhone = normalizeNigerianPhone(parsed.data.phone)
  if (!normalizedPhone) return NextResponse.json({ error: 'Enter a valid Nigerian phone number.' }, { status: 400 })
  const localPhone = `0${normalizedPhone.slice(3)}`
  const requestId = createVtpassRequestId()
  const admin = createAdminClient()

  const { data: reward, error: claimError } = await admin
    .from('referral_rewards')
    .update({
      status: 'processing',
      network: parsed.data.network,
      claim_phone_hash: hashPhone(normalizedPhone),
      claim_phone_last4: normalizedPhone.slice(-4),
      provider_request_id: requestId,
      environment,
      claimed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', parsed.data.rewardId)
    .eq('referrer_id', user.id)
    .in('status', ['available', 'failed'])
    .select('id,referral_id,amount_kobo,status')
    .maybeSingle()

  if (claimError) return NextResponse.json({ error: 'Referral rewards are not ready yet. Run the referral migration in Supabase.' }, { status: 503 })
  if (!reward) return NextResponse.json({ error: 'This reward is not available to claim.' }, { status: 409 })

  try {
    const result = await purchaseAirtime({
      requestId,
      network: parsed.data.network,
      phone: localPhone,
      amountKobo: reward.amount_kobo,
    })
    const status = result.status === 'delivered' ? 'delivered' : result.status === 'pending' || result.status === 'initiated' ? 'pending' : 'failed'
    const now = new Date().toISOString()
    await admin.from('referral_rewards').update({
      status,
      provider_transaction_id: result.transactionId,
      provider_response: result.raw as Json,
      delivered_at: status === 'delivered' ? now : null,
      updated_at: now,
    }).eq('id', reward.id).eq('referrer_id', user.id)
    if (status === 'delivered') {
      await admin.from('referrals').update({ status: 'rewarded', updated_at: now }).eq('id', reward.referral_id)
    }
    return NextResponse.json({
      rewardId: reward.id,
      status,
      message: result.message,
      amountKobo: reward.amount_kobo,
      environment,
      simulated: result.simulated,
    }, { status: status === 'failed' ? 422 : 200 })
  } catch (error) {
    await admin.from('referral_rewards').update({
      status: 'pending',
      provider_response: { error: 'Provider response unclear. Requery required.' },
      updated_at: new Date().toISOString(),
    }).eq('id', reward.id).eq('referrer_id', user.id)
    return NextResponse.json({
      rewardId: reward.id,
      status: 'pending',
      error: error instanceof Error ? error.message : 'Airtime status is unclear. Check status before claiming again.',
      environment,
    }, { status: 502 })
  }
}
