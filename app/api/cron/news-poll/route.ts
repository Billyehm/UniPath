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
    // Vercel Hobby allows one cron run per day, so one run works through
    // due batches until none remain or the time budget is nearly used.
    const startedAt = Date.now()
    const totals = { checked: 0, succeeded: 0, failed: 0, notModified: 0, candidatesFound: 0, candidatesInserted: 0, batches: 0 }
    while (Date.now() - startedAt < 240_000) {
      const poll = await runNewsPoll(newsPollBatchSize())
      totals.checked += poll.checked
      totals.succeeded += poll.succeeded
      totals.failed += poll.failed
      totals.notModified += poll.notModified
      totals.candidatesFound += poll.candidatesFound
      totals.candidatesInserted += poll.candidatesInserted
      totals.batches += 1
      if (poll.checked === 0) break
    }
    const email = await processEmailOutbox(50)
    return NextResponse.json({ poll: totals, email })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Poll failed' }, { status: 500 })
  }
}
