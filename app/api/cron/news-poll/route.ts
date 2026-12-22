import { NextResponse } from 'next/server'
import { newsPollBatchSize, runNewsPoll } from '@/lib/news-polling'
import { processEmailOutbox } from '@/lib/news-publish'

export const maxDuration = 300

// Vercel Cron entry point. Protected by CRON_SECRET: Vercel sends it as
// `Authorization: Bearer <CRON_SECRET>` when the env var is set.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return NextResponse.json({ error: 'CRON_SECRET is not set' }, { status: 503 })
  const authorization = request.headers.get('authorization') ?? ''
  const headerSecret = request.headers.get('x-cron-secret') ?? ''
  if (authorization !== `Bearer ${secret}` && headerSecret !== secret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    const poll = await runNewsPoll(newsPollBatchSize())
    const email = await processEmailOutbox(50)
    return NextResponse.json({ poll, email })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Poll failed' }, { status: 500 })
  }
}
