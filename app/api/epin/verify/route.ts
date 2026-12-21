import { NextResponse } from 'next/server'
import { getApiUser } from '@/lib/api-auth'
import { epinVerifySchema, zodErrorMessage } from '@/lib/validation'
import { getVtpassEnvironment, verifyJambProfile } from '@/lib/vtpass'

export async function POST(request: Request) {
  const { user } = await getApiUser()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const parsed = epinVerifySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: zodErrorMessage(parsed.error) }, { status: 400 })
  try {
    const result = await verifyJambProfile(parsed.data.profileCode, parsed.data.variationCode)
    return NextResponse.json({ ...result, environment: getVtpassEnvironment() }, { status: result.valid ? 200 : 422 })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Profile verification failed.' }, { status: 502 })
  }
}
