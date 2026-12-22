import { createHash } from 'node:crypto'
import { createAdminClient } from '@/lib/supabase/admin'
import { NEWS_SOURCE_REGISTRY } from '@/lib/news-registry'
import {
  contentHashInput,
  discoverFeedAndSectionUrls,
  parseFeedCandidates,
  parseHtmlCandidates,
  parseSitemapCandidates,
  type NewsCandidateDraft,
} from '@/lib/news-parser'

export const NEWS_USER_AGENT = 'UniPathNewsBot/1.0 (+https://unipath-seven-xi.vercel.app; admission news polling)'
const FETCH_TIMEOUT_MS = 12_000
const MAX_BODY_BYTES = 2_000_000
const MAX_CANDIDATES_PER_SOURCE = 25
const SUCCESS_INTERVAL_MS = 20 * 60 * 60 * 1000

export function newsPollBatchSize(requested?: number): number {
  const fromEnv = Number(process.env.NEWS_POLL_BATCH_SIZE || 40)
  const value = requested ?? (Number.isFinite(fromEnv) ? fromEnv : 40)
  return Math.min(100, Math.max(1, Math.floor(value) || 40))
}

function isPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase()
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return true
  const ipv4 = host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/)
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])]
    if (a === 10 || a === 127 || a === 0 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254)) return true
  }
  return host === '::1' || host.startsWith('[::1]')
}

export type FetchedPage = { url: string; status: number; contentType: string; body: string; etag: string | null; lastModified: string | null }

export async function fetchPublicPage(url: string, conditional?: { etag?: string | null; lastModified?: string | null }): Promise<FetchedPage> {
  const parsed = new URL(url)
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Only http/https sources are polled')
  if (isPrivateHost(parsed.hostname)) throw new Error('Private hosts are not polled')
  const headers: Record<string, string> = {
    'user-agent': NEWS_USER_AGENT,
    accept: 'text/html,application/xhtml+xml,application/rss+xml,application/atom+xml,application/xml,text/xml;q=0.9,*/*;q=0.5',
  }
  if (conditional?.etag) headers['if-none-match'] = conditional.etag
  if (conditional?.lastModified) headers['if-modified-since'] = conditional.lastModified
  const response = await fetch(url, { headers, redirect: 'follow', signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) })
  const finalUrl = response.url || url
  if (isPrivateHost(new URL(finalUrl).hostname)) throw new Error('Redirected to a private host')
  if (response.status === 304) {
    return { url: finalUrl, status: 304, contentType: response.headers.get('content-type') ?? '', body: '', etag: response.headers.get('etag'), lastModified: response.headers.get('last-modified') }
  }
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const buffer = await response.arrayBuffer()
  const body = new TextDecoder('utf-8', { fatal: false }).decode(buffer.slice(0, MAX_BODY_BYTES))
  return {
    url: finalUrl,
    status: response.status,
    contentType: response.headers.get('content-type') ?? '',
    body,
    etag: response.headers.get('etag'),
    lastModified: response.headers.get('last-modified'),
  }
}

function parsePage(page: FetchedPage, institutionName: string): NewsCandidateDraft[] {
  const body = page.body
  if (/<(rss|feed)[\s>]/i.test(body.slice(0, 2000)) || /xml/i.test(page.contentType) && /<(item|entry)[\s>]/i.test(body)) {
    return parseFeedCandidates(body, page.url, institutionName)
  }
  if (/<urlset[\s>]/i.test(body.slice(0, 2000))) return parseSitemapCandidates(body, page.url, institutionName)
  return parseHtmlCandidates(body, page.url, institutionName)
}

/** Fetch one institution's public pages and extract admission candidates. */
export async function pollSourcePages(sourceUrl: string, institutionName: string, conditional?: { etag?: string | null; lastModified?: string | null }) {
  const main = await fetchPublicPage(sourceUrl, conditional)
  if (main.status === 304) return { notModified: true, drafts: [] as NewsCandidateDraft[], etag: main.etag, lastModified: main.lastModified, pagesFetched: 1 }
  const byCanonical = new Map<string, NewsCandidateDraft>()
  for (const draft of parsePage(main, institutionName)) byCanonical.set(draft.canonicalUrl, draft)

  // Follow at most 3 same-host RSS/news/admissions sections discovered on
  // the homepage. Public pages only; no login, no CAPTCHA bypass.
  const extras = /<html|<!doctype/i.test(main.body.slice(0, 500)) ? discoverFeedAndSectionUrls(main.body, main.url) : []
  let pagesFetched = 1
  for (const extra of extras) {
    try {
      await new Promise((resolve) => setTimeout(resolve, 350))
      const page = await fetchPublicPage(extra.url)
      pagesFetched += 1
      for (const draft of parsePage(page, institutionName)) {
        if (!byCanonical.has(draft.canonicalUrl)) byCanonical.set(draft.canonicalUrl, draft)
      }
    } catch {
      // A broken section link must not fail the whole source.
    }
  }
  const drafts = [...byCanonical.values()]
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
    .slice(0, MAX_CANDIDATES_PER_SOURCE)
  return { notModified: false, drafts, etag: main.etag, lastModified: main.lastModified, pagesFetched }
}

/** Upsert all 752 registry entries into news_sources without clobbering
 *  admin edits or polling state. New registry discoveries fill blanks. */
export async function syncNewsSources() {
  const admin = createAdminClient()
  const { data: existing, error } = await admin.from('news_sources').select('institution_id,source_url,verification_status')
  if (error) throw error
  const existingById = new Map((existing ?? []).map((row) => [row.institution_id, row]))
  const inserts = []
  const fills = []
  for (const entry of NEWS_SOURCE_REGISTRY) {
    const row = existingById.get(entry.institutionId)
    if (!row) {
      inserts.push({
        institution_id: entry.institutionId,
        institution_name: entry.institutionName,
        institution_type: entry.institutionType,
        state: entry.state,
        ownership: entry.ownership,
        source_url: entry.sourceUrl,
        source_kind: entry.sourceKind,
        verification_status: entry.verificationStatus,
        evidence: entry.evidence,
        health_status: entry.verificationStatus === 'verified_official' ? 'never_checked' : 'skipped',
      })
    } else if (!row.source_url && entry.sourceUrl) {
      fills.push({ institution_id: entry.institutionId, source_url: entry.sourceUrl, verification_status: entry.verificationStatus, evidence: entry.evidence })
    }
  }
  for (let i = 0; i < inserts.length; i += 200) {
    const { error: insertError } = await admin.from('news_sources').insert(inserts.slice(i, i + 200))
    if (insertError) throw insertError
  }
  for (const fill of fills) {
    await admin.from('news_sources').update({ source_url: fill.source_url, verification_status: fill.verification_status, evidence: fill.evidence, health_status: 'never_checked', next_poll_at: null }).eq('institution_id', fill.institution_id)
  }
  return { inserted: inserts.length, filled: fills.length, total: NEWS_SOURCE_REGISTRY.length }
}

export type PollRunResult = {
  checked: number
  succeeded: number
  failed: number
  notModified: number
  candidatesFound: number
  candidatesInserted: number
  failures: Array<{ institutionId: string; error: string }>
}

/** Poll the next due batch of verified sources. All 752 institutions are in
 *  the registry; verified sources cycle through batches so no site is
 *  hammered. Candidate/missing sources are skipped until verified. */
export async function runNewsPoll(batchSize = newsPollBatchSize()): Promise<PollRunResult> {
  const admin = createAdminClient()
  await syncNewsSources()
  const now = new Date().toISOString()
  const { data: due, error } = await admin
    .from('news_sources')
    .select('*')
    .eq('polling_enabled', true)
    .eq('verification_status', 'verified_official')
    .not('source_url', 'is', null)
    .or(`next_poll_at.is.null,next_poll_at.lte.${now}`)
    .order('next_poll_at', { ascending: true, nullsFirst: true })
    .limit(batchSize)
  if (error) throw error

  const result: PollRunResult = { checked: 0, succeeded: 0, failed: 0, notModified: 0, candidatesFound: 0, candidatesInserted: 0, failures: [] }
  const queue = [...(due ?? [])]
  const concurrency = 8

  async function worker() {
    while (queue.length) {
      const source = queue.shift()!
      result.checked += 1
      const checkedAt = new Date()
      try {
        const polled = await pollSourcePages(source.source_url!, source.institution_name, { etag: source.etag, lastModified: source.last_modified })
        if (polled.notModified) result.notModified += 1
        result.candidatesFound += polled.drafts.length
        if (polled.drafts.length) {
          const rows = polled.drafts.map((draft) => ({
            institution_id: source.institution_id,
            source_url: draft.url,
            canonical_url: draft.canonicalUrl,
            content_hash: createHash('sha256').update(contentHashInput(source.institution_id, draft.canonicalUrl, draft.title)).digest('hex'),
            title: draft.title,
            summary: draft.summary,
            category: draft.category,
            matched_keywords: draft.matchedKeywords,
            published_at: draft.publishedAt,
            status: 'pending',
          }))
          const { data: inserted, error: insertError } = await admin
            .from('news_candidates')
            .upsert(rows, { onConflict: 'institution_id,canonical_url', ignoreDuplicates: true })
            .select('id')
          if (insertError) throw insertError
          result.candidatesInserted += inserted?.length ?? 0
        }
        await admin.from('news_sources').update({
          health_status: 'healthy',
          last_checked_at: checkedAt.toISOString(),
          last_success_at: checkedAt.toISOString(),
          last_error: null,
          consecutive_failures: 0,
          next_poll_at: new Date(checkedAt.getTime() + SUCCESS_INTERVAL_MS).toISOString(),
          etag: polled.etag ?? source.etag,
          last_modified: polled.lastModified ?? source.last_modified,
        }).eq('institution_id', source.institution_id)
        result.succeeded += 1
      } catch (pollError) {
        const message = pollError instanceof Error ? pollError.message : 'Poll failed'
        const failures = (source.consecutive_failures ?? 0) + 1
        const backoffMs = Math.min(48 * 60 * 60 * 1000, 60 * 60 * 1000 * 2 ** Math.min(failures - 1, 5))
        await admin.from('news_sources').update({
          health_status: 'failing',
          last_checked_at: checkedAt.toISOString(),
          last_error: message.slice(0, 500),
          consecutive_failures: failures,
          next_poll_at: new Date(checkedAt.getTime() + backoffMs).toISOString(),
        }).eq('institution_id', source.institution_id)
        result.failed += 1
        result.failures.push({ institutionId: source.institution_id, error: message })
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, Math.max(queue.length, 1)) }, worker))
  return result
}
