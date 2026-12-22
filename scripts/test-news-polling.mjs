// Unit-style tests for the news parser/filter/dedupe + registry coverage.
// Run: node --experimental-strip-types scripts/test-news-polling.mjs
import assert from 'node:assert'
import { readFileSync } from 'node:fs'
import {
  canonicalizeUrl,
  classifyAdmission,
  contentHashInput,
  discoverFeedAndSectionUrls,
  parseDateText,
  parseFeedCandidates,
  parseHtmlCandidates,
  parseSitemapCandidates,
} from '../lib/news-parser.ts'

// Classification
assert.equal(classifyAdmission('2026/2027 Post-UTME Screening Exercise').category, 'post-utme')
assert.equal(classifyAdmission('Admission List for 2026/2027 Session').category, 'admission-list')
assert.equal(classifyAdmission('Departmental Cut-Off Marks Released').category, 'cut-off')
assert.equal(classifyAdmission('Registration Deadline Extended').category, 'deadline')
assert.equal(classifyAdmission('Direct Entry Screening Notice').category, 'direct-entry')
assert.equal(classifyAdmission('Vice Chancellor visits library').match, false)

// Canonical URL dedupe: tracking params, hash, trailing slash, param order
assert.equal(
  canonicalizeUrl('https://www.example.edu.ng/news/admission/?utm_source=x&b=2&a=1#top'),
  canonicalizeUrl('https://www.example.edu.ng/news/admission?a=1&b=2'),
)
assert.equal(canonicalizeUrl('javascript:alert(1)'), null)
assert.notEqual(
  contentHashInput('uni-a', 'https://a.edu.ng/x', 'Admission List'),
  contentHashInput('uni-b', 'https://a.edu.ng/x', 'Admission List'),
)

// Dates
assert.equal(parseDateText('Posted on 5 June 2026 by Admin')?.slice(0, 10), '2026-06-05')
assert.equal(parseDateText('June 15, 2026')?.slice(0, 10), '2026-06-15')
assert.equal(parseDateText('no date here'), null)

// HTML candidates: admission link kept, other-host and generic links dropped
const html = `<html><body>
  <a href="/news/post-utme-screening-2026">2026/2027 Post-UTME Screening Exercise Notice</a>
  <p>15 June 2026. Candidates who chose the university as first choice should register.</p>
  <a href="https://other-site.example.com/admission-list">Admission List On Another Site</a>
  <a href="/about">About the University and its History</a>
  <a href="/admissions">Admissions</a>
  <link rel="alternate" type="application/rss+xml" href="/feed.xml" />
  <a href="/news">News</a>
</body></html>`
const htmlDrafts = parseHtmlCandidates(html, 'https://www.example.edu.ng/', 'Example University')
assert.equal(htmlDrafts.length, 1)
assert.equal(htmlDrafts[0].category, 'post-utme')
assert.equal(htmlDrafts[0].canonicalUrl, 'https://www.example.edu.ng/news/post-utme-screening-2026')
const discovered = discoverFeedAndSectionUrls(html, 'https://www.example.edu.ng/')
assert.deepEqual(discovered.map((d) => d.kind), ['rss', 'news', 'admissions'])

// RSS candidates
const feed = `<?xml version="1.0"?><rss><channel>
  <item><title>2026/2027 Admission List Released</title><link>https://www.example.edu.ng/admission-list-2026</link>
  <description>Check your admission status on CAPS.</description><pubDate>Mon, 15 Jun 2026 09:00:00 GMT</pubDate></item>
  <item><title>Football Team Wins Friendly Match</title><link>https://www.example.edu.ng/football</link>
  <description>A great game.</description></item>
</channel></rss>`
const feedDrafts = parseFeedCandidates(feed, 'https://www.example.edu.ng/feed.xml', 'Example University')
assert.equal(feedDrafts.length, 1)
assert.equal(feedDrafts[0].category, 'admission-list')
assert.equal(feedDrafts[0].publishedAt?.slice(0, 10), '2026-06-15')

// Sitemap candidates
const sitemap = `<urlset>
  <url><loc>https://www.example.edu.ng/news/acceptance-fee-payment-2026</loc><lastmod>2026-07-01</lastmod></url>
  <url><loc>https://www.example.edu.ng/about/history</loc><lastmod>2026-07-01</lastmod></url>
</urlset>`
const sitemapDrafts = parseSitemapCandidates(sitemap, 'https://www.example.edu.ng/sitemap.xml', 'Example University')
assert.equal(sitemapDrafts.length, 1)
assert.equal(sitemapDrafts[0].category, 'acceptance')

// Registry coverage: all 752 institutions, broken down by type
const registry = JSON.parse(readFileSync('data/institution-news-sources.json', 'utf8'))
assert.equal(registry.sources.length, 752)
const byType = {}
for (const source of registry.sources) {
  byType[source.institutionType] ??= { total: 0, verified_official: 0, candidate_unverified: 0, missing: 0 }
  byType[source.institutionType].total += 1
  byType[source.institutionType][source.verificationStatus] += 1
  if (source.verificationStatus === 'missing') assert.equal(source.sourceUrl, null)
  if (source.sourceUrl) assert.match(source.sourceUrl, /^https?:\/\//)
}
assert.equal(byType.university.total, 312)
assert.equal(byType.polytechnic.total, 200)
assert.equal(byType.college_of_education.total, 240)
assert.equal(new Set(registry.sources.map((s) => s.institutionId)).size, 752)
console.log('news polling tests passed')
console.log(JSON.stringify(byType, null, 2))
