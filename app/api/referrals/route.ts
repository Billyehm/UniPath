import { NextResponse } from 'next/server'
import { getApiUser } from '@/lib/api-auth'
import { syncStudentAccessBestEffort } from '@/lib/access'
import { attachReferral, ensureReferralCode, qualifyReferralBestEffort } from '@/lib/referrals'
import { createAdminClient } from '@/lib/supabase/admin'
import { referralAttachSchema, zodErrorMessage } from '@/lib/validation'
import { getVtpassEnvironment, isVtpassSimulation } from '@/lib/vtpass'

export async function GET(request: Request) {
  const { supabase, user } = await getApiUser()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const admin = createAdminClient()
  try {
    const { data: authData } = await supabase.auth.getUser()
    const metadata = authData.user?.user_metadata as Record<string, unknown> | undefined
    const metadataCode = typeof metadata?.referral_code === 'string' ? metadata.referral_code : ''
    const metadataPhone = typeof metadata?.phone === 'string' ? metadata.phone : ''
    if (metadataCode) {
      await attachReferral(admin, { referredUserId: user.id, code: metadataCode, phone: metadataPhone }).catch(() => null)
    }
    await syncStudentAccessBestEffort(admin, user)
    await qualifyReferralBestEffort(admin, user.id)

    const code = await ensureReferralCode(admin, user.id)
    const origin = new URL(request.url).origin
    const [{ data: referrals, error: referralsError }, { data: rewards, error: rewardsError }] = await Promise.all([
      admin.from('referrals').select('id,status,created_at,qualified_at').eq('referrer_id', user.id).order('created_at', { ascending: false }),
      admin.from('referral_rewards').select('id,amount_kobo,status,network,claim_phone_last4,created_at,delivered_at').eq('referrer_id', user.id).order('created_at', { ascending: false }),
    ])
    if (referralsError) throw referralsError
    if (rewardsError) throw rewardsError

    return NextResponse.json({
      code,
      link: `${origin}/auth?ref=${encodeURIComponent(code)}`,
      rewardAmountKobo: 10000,
      environment: getVtpassEnvironment(),
      simulated: isVtpassSimulation(),
      referrals: referrals ?? [],
      rewards: rewards ?? [],
      totals: {
        invited: referrals?.length ?? 0,
        qualified: referrals?.filter((item) => item.status === 'qualified' || item.status === 'rewarded').length ?? 0,
        available: rewards?.filter((item) => item.status === 'available' || item.status === 'failed').length ?? 0,
        delivered: rewards?.filter((item) => item.status === 'delivered').length ?? 0,
      },
    })
  } catch {
    return NextResponse.json({ error: 'Referral rewards are not ready yet. Run the referral migration in Supabase.' }, { status: 503 })
  }
}

export async function POST(request: Request) {
  const { user } = await getApiUser()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const parsed = referralAttachSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: zodErrorMessage(parsed.error) }, { status: 400 })

  const admin = createAdminClient()
  try {
    const result = await attachReferral(admin, {
      referredUserId: user.id,
      code: parsed.data.code,
      phone: parsed.data.phone,
    })
    await qualifyReferralBestEffort(admin, user.id)
    return NextResponse.json(result, { status: result.attached ? 201 : 200 })
  } catch {
    return NextResponse.json({ error: 'Referral rewards are not ready yet. Run the referral migration in Supabase.' }, { status: 503 })
  }
}
