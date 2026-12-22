import { NextResponse } from 'next/server'
import { getApiUser } from '@/lib/api-auth'
import type { Json } from '@/lib/database.types'
import { createAdminClient } from '@/lib/supabase/admin'
import { referralStatusSchema, zodErrorMessage } from '@/lib/validation'
import { getVtpassEnvironment, requeryAirtime } from '@/lib/vtpass'

export async function POST(request: Request) {
  const { user } = await getApiUser()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const parsed = referralStatusSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: zodErrorMessage(parsed.error) }, { status: 400 })

  const admin = createAdminClient()
  const { data: reward, error } = await admin
    .from('referral_rewards')
    .select('id,referral_id,amount_kobo,status,provider_request_id,environment')
    .eq('id', parsed.data.rewardId)
    .eq('referrer_id', user.id)
    .maybeSingle()
  if (error) return NextResponse.json({ error: 'Referral rewards are not ready yet. Run the referral migration in Supabase.' }, { status: 503 })
  if (!reward) return NextResponse.json({ error: 'Reward not found.' }, { status: 404 })
  if (['available', 'delivered', 'failed'].includes(reward.status) || !reward.provider_request_id) {
    return NextResponse.json({ rewardId: reward.id, status: reward.status, amountKobo: reward.amount_kobo, environment: reward.environment })
  }

  try {
    const result = await requeryAirtime(reward.provider_request_id)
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
      environment: reward.environment || getVtpassEnvironment(),
      simulated: result.simulated,
    })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not check airtime status.' }, { status: 502 })
  }
}
