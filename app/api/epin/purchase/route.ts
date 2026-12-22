import { createHash } from 'node:crypto'
import { NextResponse } from 'next/server'
import { getApiUser } from '@/lib/api-auth'
import type { Json } from '@/lib/database.types'
import { qualifyReferralBestEffort } from '@/lib/referrals'
import { createAdminClient } from '@/lib/supabase/admin'
import { epinPurchaseSchema, zodErrorMessage } from '@/lib/validation'
import {
  createVtpassRequestId,
  getEpinVariations,
  getVtpassEnvironment,
  purchaseJambEpin,
  verifyJambProfile,
} from '@/lib/vtpass'

export async function POST(request: Request) {
  const { supabase, user } = await getApiUser()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const environment = getVtpassEnvironment()
  if (environment === 'live') {
    return NextResponse.json({ error: 'Live e-PIN purchase is not enabled yet.' }, { status: 403 })
  }

  const parsed = epinPurchaseSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: zodErrorMessage(parsed.error) }, { status: 400 })

  const { profileCode, phone, variationCode } = parsed.data
  const profileCodeHash = createHash('sha256').update(profileCode).digest('hex')

  const { data: existing } = await supabase
    .from('epin_orders')
    .select('request_id,status,amount_kobo,environment')
    .eq('user_id', user.id)
    .eq('profile_code_hash', profileCodeHash)
    .eq('variation_code', variationCode)
    .in('status', ['initiated', 'pending', 'delivered'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (existing) {
    return NextResponse.json({
      requestId: existing.request_id,
      status: existing.status,
      amountKobo: existing.amount_kobo,
      environment: existing.environment,
      reused: true,
    })
  }

  let variation
  try {
    const verification = await verifyJambProfile(profileCode, variationCode)
    if (!verification.valid) return NextResponse.json({ error: verification.message }, { status: 422 })
    const result = await getEpinVariations()
    variation = result.variations.find((item) => item.code === variationCode)
    if (!variation) return NextResponse.json({ error: 'Selected e-PIN option is unavailable.' }, { status: 422 })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not prepare e-PIN purchase.' }, { status: 502 })
  }

  const requestId = createVtpassRequestId()
  const { error: insertError } = await supabase.from('epin_orders').insert({
    user_id: user.id,
    request_id: requestId,
    variation_code: variationCode,
    amount_kobo: variation.amountKobo,
    profile_code_hash: profileCodeHash,
    profile_code_last4: profileCode.slice(-4),
    phone_last4: phone.slice(-4),
    status: 'initiated',
    environment,
  })
  const persisted = !insertError

  try {
    const result = await purchaseJambEpin({
      requestId,
      profileCode,
      phone,
      variationCode,
      amountKobo: variation.amountKobo,
    })
    if (persisted) {
      await supabase.from('epin_orders').update({
        status: result.status,
        provider_transaction_id: result.transactionId,
        provider_response: result.raw as Json,
        updated_at: new Date().toISOString(),
      }).eq('request_id', requestId).eq('user_id', user.id)
    }
    if (result.status === 'delivered') await qualifyReferralBestEffort(createAdminClient(), user.id)
    return NextResponse.json({
      requestId,
      status: result.status,
      message: result.message,
      amountKobo: variation.amountKobo,
      environment,
      simulated: result.simulated,
      persisted,
    }, { status: result.status === 'failed' ? 422 : 200 })
  } catch (error) {
    if (persisted) {
      await supabase.from('epin_orders').update({
        status: 'pending',
        provider_response: { error: 'Provider response unclear. Requery required.' },
        updated_at: new Date().toISOString(),
      }).eq('request_id', requestId).eq('user_id', user.id)
    }
    return NextResponse.json({
      requestId,
      status: 'pending',
      error: error instanceof Error ? error.message : 'Purchase status is unclear. Check status before trying again.',
      environment,
      persisted,
    }, { status: 502 })
  }
}
