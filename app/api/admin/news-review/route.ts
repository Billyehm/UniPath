import { NextResponse } from 'next/server'
import { getApiUser } from '@/lib/api-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { newsPollBatchSize, runNewsPoll, syncNewsSources } from '@/lib/news-polling'
import { approveNewsCandidate, emailConfigured, processEmailOutbox } from '@/lib/news-publish'
import { registryCoverage } from '@/lib/news-registry'

async function requireAdminApi() {
  const { user, staff } = await getApiUser()
  if (!user) return { error: NextResponse.json({ error: 'Authentication required' }, { status: 401 }) }
  if (!staff || user.role !== 'admin') return { error: NextResponse.json({ error: 'Admin access required' }, { status: 403 }) }
  return { user }
}

export async function GET(request: Request) {
  const auth = await requireAdminApi()
  if (auth.error) return auth.error
  const admin = createAdminClient()
  await syncNewsSources()
  const status = new URL(request.url).searchParams.get('status') || 'pending'
  const [{ data: candidates }, { data: sources }, { count: pendingCount }, { data: outboxCounts }] = await Promise.all([
    admin.from('news_candidates').select('*').eq('status', status).order('discovered_at', { ascending: false }).limit(100),
    admin.from('news_sources').select('*').order('institution_name').limit(1000),
    admin.from('news_candidates').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    admin.from('email_outbox').select('status').limit(1000),
  ])
  const sourceById = new Map((sources ?? []).map((source) => [source.institution_id, source]))
  const coverage = registryCoverage()
  const health = { healthy: 0, failing: 0, neverChecked: 0, skipped: 0 }
  const liveByType: Record<string, { total: number; verified: number; candidate: number; missing: number }> = {}
  for (const source of sources ?? []) {
    if (source.health_status === 'healthy') health.healthy += 1
    else if (source.health_status === 'failing') health.failing += 1
    else if (source.health_status === 'never_checked') health.neverChecked += 1
    else health.skipped += 1
    liveByType[source.institution_type] ??= { total: 0, verified: 0, candidate: 0, missing: 0 }
    const bucket = liveByType[source.institution_type]
    bucket.total += 1
    if (source.verification_status === 'verified_official') bucket.verified += 1
    else if (source.verification_status === 'candidate_unverified') bucket.candidate += 1
    else bucket.missing += 1
  }
  const emails: Record<string, number> = {}
  for (const row of outboxCounts ?? []) emails[row.status] = (emails[row.status] ?? 0) + 1
  return NextResponse.json({
    coverage,
    liveByType,
    health,
    pendingCount: pendingCount ?? 0,
    emailConfigured: emailConfigured(),
    emails,
    candidates: (candidates ?? []).map((candidate) => ({
      ...candidate,
      institutionName: sourceById.get(candidate.institution_id)?.institution_name ?? candidate.institution_id,
      institutionType: sourceById.get(candidate.institution_id)?.institution_type ?? '',
    })),
    sources: sources ?? [],
  })
}

export async function POST(request: Request) {
  const auth = await requireAdminApi()
  if (auth.error) return auth.error
  const body = await request.json().catch(() => ({})) as { action?: string; batchSize?: number }
  try {
    if (body.action === 'poll') {
      const result = await runNewsPoll(newsPollBatchSize(body.batchSize))
      return NextResponse.json({ result })
    }
    if (body.action === 'process-email') {
      const result = await processEmailOutbox(50)
      return NextResponse.json({ result })
    }
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Request failed' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi()
  if (auth.error) return auth.error
  const body = await request.json().catch(() => ({})) as {
    candidateId?: string
    action?: string
    title?: string
    summary?: string
    category?: string
    institutionId?: string
    sourceUrl?: string | null
    verificationStatus?: string
    sourceKind?: string
    pollingEnabled?: boolean
  }
  const admin = createAdminClient()
  try {
    if (body.candidateId && body.action === 'approve') {
      const result = await approveNewsCandidate(body.candidateId, auth.user!.id)
      return NextResponse.json({ result })
    }
    if (body.candidateId && body.action === 'reject') {
      const { error } = await admin.from('news_candidates')
        .update({ status: 'rejected', reviewed_by: auth.user!.id, reviewed_at: new Date().toISOString() })
        .eq('id', body.candidateId).eq('status', 'pending')
      if (error) throw error
      return NextResponse.json({ ok: true })
    }
    if (body.candidateId && body.action === 'edit') {
      const title = (body.title ?? '').trim()
      if (title.length < 4 || title.length > 300) return NextResponse.json({ error: 'Title must be 4 to 300 characters' }, { status: 400 })
      const { error } = await admin.from('news_candidates')
        .update({ title, summary: (body.summary ?? '').trim().slice(0, 2000), category: (body.category ?? 'admission').trim() })
        .eq('id', body.candidateId).eq('status', 'pending')
      if (error) throw error
      return NextResponse.json({ ok: true })
    }
    if (body.institutionId && body.action === 'source') {
      const verificationStatus = ['verified_official', 'candidate_unverified', 'missing'].includes(body.verificationStatus ?? '')
        ? body.verificationStatus!
        : 'candidate_unverified'
      const sourceUrl = body.sourceUrl?.trim() || null
      if (sourceUrl) {
        const parsed = new URL(sourceUrl)
        if (!['http:', 'https:'].includes(parsed.protocol)) return NextResponse.json({ error: 'Source URL must be http or https' }, { status: 400 })
      }
      const { error } = await admin.from('news_sources').update({
        source_url: sourceUrl,
        verification_status: sourceUrl ? verificationStatus : 'missing',
        source_kind: ['website', 'news', 'admissions', 'rss', 'sitemap'].includes(body.sourceKind ?? '') ? body.sourceKind! : 'website',
        polling_enabled: body.pollingEnabled !== false,
        health_status: sourceUrl && verificationStatus === 'verified_official' ? 'never_checked' : 'skipped',
        next_poll_at: null,
        consecutive_failures: 0,
        last_error: null,
      }).eq('institution_id', body.institutionId)
      if (error) throw error
      return NextResponse.json({ ok: true })
    }
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Request failed' }, { status: 500 })
  }
}
