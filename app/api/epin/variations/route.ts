import { NextResponse } from 'next/server'
import { getApiUser } from '@/lib/api-auth'
import { getEpinVariations, getVtpassEnvironment } from '@/lib/vtpass'

export async function GET() {
  const { user } = await getApiUser()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  try {
    const result = await getEpinVariations()
    return NextResponse.json({ ...result, environment: getVtpassEnvironment() })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not load e-PIN options.' }, { status: 502 })
  }
}
