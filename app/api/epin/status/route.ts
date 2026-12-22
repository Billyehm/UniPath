import { NextResponse } from 'next/server'
import { getApiUser } from '@/lib/api-auth'
import type { Json } from '@/lib/database.types'
import { qualifyReferralBestEffort } from '@/lib/referrals'
import { createAdminClient } from '@/lib/supabase/admin'
import { epinStatusSchema, zodErrorMessage } from '@/lib/validation'
import { getVtpassEnvironment, requeryJambEpin } from '@/lib/vtpass'

export async function POST(request: Request) {
  const { supabase, user } = await getApiUser()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const parsed = epinStatusSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: zodErrorMessage(parsed.error) }, { status: 400 })

  const { data: order } = await supabase
    .from('epin_orders')
    .select('request_id,status,amount_kobo,environment')
    .eq('request_id', parsed.data.requestId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (order && ['delivered', 'failed', 'reversed'].includes(order.status)) {
    return NextResponse.json({ requestId: order.request_id, status: order.status, amountKobo: order.amount_kobo, environment: order.environment, persisted: true })
  }

  try {
    const result = await requeryJambEpin(parsed.data.requestId)
    if (order) {
      await supabase.from('epin_orders').update({
        status: result.status,
        provider_transaction_id: result.transactionId,
        provider_response: result.raw as Json,
        updated_at: new Date().toISOString(),
      }).eq('request_id', parsed.data.requestId).eq('user_id', user.id)
    }
    if (result.status === 'delivered') await qualifyReferralBestEffort(createAdminClient(), user.id)
    return NextResponse.json({
      requestId: parsed.data.requestId,
      status: result.status,
      message: result.message,
      amountKobo: order?.amount_kobo ?? null,
      environment: order?.environment ?? getVtpassEnvironment(),
      simulated: result.simulated,
      persisted: Boolean(order),
    })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not check e-PIN status.' }, { status: 502 })
  }
}
