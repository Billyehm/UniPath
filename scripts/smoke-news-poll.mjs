// Bounded live smoke test: polls a small sample of official institution
// sites (never all 752 in one burst) and reports candidates found.
// Run: node --experimental-strip-types scripts/smoke-news-poll.mjs
import { readFileSync } from 'node:fs'
import { discoverFeedAndSectionUrls, parseFeedCandidates, parseHtmlCandidates, parseSitemapCandidates } from '../lib/news-parser.ts'

const registry = JSON.parse(readFileSync('data/institution-news-sources.json', 'utf8'))
const verified = registry.sources.filter((s) => s.verificationStatus === 'verified_official' && s.sourceUrl)
const preferred = ['university-of-lagos', 'university-of-uyo']
const sample = [
  ...preferred.map((id) => verified.find((s) => s.institutionId === id)).filter(Boolean),
  ...verified.filter((s) => s.institutionType === 'university' && !preferred.includes(s.institutionId)).slice(0, 2),
  ...verified.filter((s) => s.institutionType === 'polytechnic').slice(0, 3),
  ...verified.filter((s) => s.institutionType === 'college_of_education').slice(0, 3),
].slice(0, 10)

async function fetchPage(url) {
  const response = await fetch(url, {
    headers: { 'user-agent': 'UniPathNewsBot/1.0 (+https://unipath-seven-xi.vercel.app; admission news polling)' },
    redirect: 'follow',
    signal: AbortSignal.timeout(15000),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return { url: response.url || url, body: (await response.text()).slice(0, 2_000_000) }
}

function parse(page, name) {
  if (/<(rss|feed)[\s>]/i.test(page.body.slice(0, 2000))) return parseFeedCandidates(page.body, page.url, name)
  if (/<urlset[\s>]/i.test(page.body.slice(0, 2000))) return parseSitemapCandidates(page.body, page.url, name)
  return parseHtmlCandidates(page.body, page.url, name)
}

let successes = 0
let failures = 0
for (const source of sample) {
  try {
    const main = await fetchPage(source.sourceUrl)
    const drafts = new Map(parse(main, source.institutionName).map((d) => [d.canonicalUrl, d]))
    for (const extra of discoverFeedAndSectionUrls(main.body, main.url)) {
      try {
        const page = await fetchPage(extra.url)
        for (const draft of parse(page, source.institutionName)) drafts.set(draft.canonicalUrl, draft)
      } catch { /* section link failure is not a source failure */ }
      await new Promise((resolve) => setTimeout(resolve, 350))
    }
    successes += 1
    console.log(`OK   ${source.institutionName} (${source.sourceUrl}) candidates=${drafts.size}`)
    for (const draft of [...drafts.values()].slice(0, 3)) console.log(`     - [${draft.category}] ${draft.title}`)
  } catch (error) {
    failures += 1
    console.log(`FAIL ${source.institutionName} (${source.sourceUrl}) ${error.message}`)
  }
}
console.log(`smoke: ${successes} succeeded, ${failures} failed, sample=${sample.length}, verified sources=${verified.length}, registry total=${registry.sources.length}`)
