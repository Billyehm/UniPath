// Pure parsing / classification helpers for institution admission-news polling.
// No Next.js or database imports here so scripts can unit-test this file
// directly with `node --experimental-strip-types`.

export type NewsCandidateDraft = {
  title: string
  summary: string
  url: string
  canonicalUrl: string
  category: string
  matchedKeywords: string[]
  publishedAt: string | null
}

const KEYWORD_CATEGORIES: Array<{ category: string; patterns: RegExp[] }> = [
  { category: 'admission-list', patterns: [/admission list/i, /merit list/i, /supplementary (admission )?list/i, /list of admitted/i, /admitted candidates/i] },
  { category: 'post-utme', patterns: [/post[-\s]?utme/i, /putme/i, /screening exercise/i, /aptitude test/i] },
  { category: 'cut-off', patterns: [/cut[-\s]?off/i, /aggregate (score|mark)/i, /departmental (cut|mark)/i] },
  { category: 'deadline', patterns: [/deadline/i, /closing date/i, /registration closes/i, /last day/i, /extension of (registration|application)/i] },
  { category: 'acceptance', patterns: [/acceptance fee/i, /accept (your )?admission/i, /caps/i] },
  { category: 'clearance', patterns: [/clearance/i, /screening of (new|fresh)/i, /registration of (new|fresh) students/i, /matriculation/i] },
  { category: 'direct-entry', patterns: [/direct entry/i, /\bDE (screening|admission|registration)\b/i] },
  { category: 'admission', patterns: [/admission/i, /apply now/i, /application (form|portal|opens|is open)/i, /invites? applications/i, /o'?level upload/i, /change of (course|institution)/i] },
]

export function classifyAdmission(text: string): { match: boolean; category: string; keywords: string[] } {
  const keywords: string[] = []
  let category = 'admission'
  for (const group of KEYWORD_CATEGORIES) {
    for (const pattern of group.patterns) {
      const hit = text.match(pattern)
      if (hit) {
        keywords.push(hit[0].toLowerCase())
        if (keywords.length === 1) category = group.category
      }
    }
  }
  return { match: keywords.length > 0, category, keywords: [...new Set(keywords)].slice(0, 8) }
}

const TRACKING_PARAMS = /^(utm_|fbclid|gclid|mc_|ref$|source$)/i

export function canonicalizeUrl(raw: string, base?: string): string | null {
  try {
    const url = new URL(raw, base)
    if (!['http:', 'https:'].includes(url.protocol)) return null
    url.hash = ''
    url.hostname = url.hostname.toLowerCase()
    for (const key of [...url.searchParams.keys()]) {
      if (TRACKING_PARAMS.test(key)) url.searchParams.delete(key)
    }
    url.searchParams.sort()
    if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, '')
    return url.toString()
  } catch {
    return null
  }
}

export function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
}

export function stripTags(html: string): string {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim()
}

const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
}

export function parseDateText(text: string): string | null {
  const iso = text.match(/\b(20\d{2})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/)
  if (iso) {
    const date = new Date(Date.UTC(+iso[1], +iso[2] - 1, +iso[3], +(iso[4] ?? 0), +(iso[5] ?? 0)))
    if (!Number.isNaN(date.getTime())) return date.toISOString()
  }
  const named = text.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?,?\s+(20\d{2})\b/i)
    ?? text.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d{2})\b/i)
  if (named) {
    const dayFirst = /^\d/.test(named[1])
    const day = dayFirst ? +named[1] : +named[2]
    const month = MONTHS[(dayFirst ? named[2] : named[1]).slice(0, 3).toLowerCase()]
    const date = new Date(Date.UTC(+named[3], month, day))
    if (!Number.isNaN(date.getTime())) return date.toISOString()
  }
  const rfc = Date.parse(text)
  return Number.isNaN(rfc) ? null : new Date(rfc).toISOString()
}

function cleanTitle(title: string): string {
  return title.replace(/\s+/g, ' ').trim().slice(0, 300)
}

function isUsefulTitle(title: string): boolean {
  if (title.length < 12 || title.length > 300) return false
  if (/^(home|about|contact|login|sign in|read more|click here|apply|admissions?|news|portal|menu)$/i.test(title)) return false
  return /[a-z]{3}/i.test(title)
}

export function parseHtmlCandidates(html: string, baseUrl: string, institutionName: string): NewsCandidateDraft[] {
  const drafts = new Map<string, NewsCandidateDraft>()
  const anchorPattern = /<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi
  let match: RegExpExecArray | null
  while ((match = anchorPattern.exec(html)) !== null) {
    const href = decodeEntities(match[1].trim())
    if (!href || href.startsWith('#') || /^(mailto:|tel:|javascript:)/i.test(href)) continue
    const title = cleanTitle(stripTags(match[2]))
    if (!isUsefulTitle(title)) continue
    const canonicalUrl = canonicalizeUrl(href, baseUrl)
    if (!canonicalUrl) continue
    // Same-host only: admission notices must come from the institution itself.
    try {
      if (new URL(canonicalUrl).hostname.replace(/^www\./, '') !== new URL(baseUrl).hostname.replace(/^www\./, '')) continue
    } catch { continue }
    const context = stripTags(html.slice(Math.max(0, match.index - 400), match.index + match[0].length + 600))
    let classified = classifyAdmission(title)
    if (!classified.match) {
      // Fall back to the URL slug only for descriptive article URLs, so
      // navigation links like /admissions do not become candidates.
      const slugWords = href.replace(/[-_/]/g, ' ').split(/\s+/).filter(Boolean)
      if (slugWords.length < 4) continue
      classified = classifyAdmission(href.replace(/[-_/]/g, ' '))
    }
    if (!classified.match) continue
    // Short generic labels ("Undergraduate Admissions") are navigation, not news.
    if (classified.category === 'admission' && title.split(/\s+/).length <= 3 && !/\d/.test(title)) continue
    const summarySource = context.replace(title, '').trim()
    const summary = (summarySource.length >= 40 ? summarySource : `Official update from ${institutionName}.`).slice(0, 500)
    const existing = drafts.get(canonicalUrl)
    if (!existing || title.length > existing.title.length) {
      drafts.set(canonicalUrl, {
        title,
        summary,
        url: canonicalUrl,
        canonicalUrl,
        category: classified.category,
        matchedKeywords: classified.keywords,
        publishedAt: parseDateText(context),
      })
    }
  }
  return [...drafts.values()]
}

function tagValue(xml: string, tag: string): string {
  const match = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'i'))
  if (!match) return ''
  return stripTags(match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1'))
}

export function parseFeedCandidates(xml: string, baseUrl: string, institutionName: string): NewsCandidateDraft[] {
  const drafts: NewsCandidateDraft[] = []
  const items = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) ?? []
  for (const item of items) {
    const title = cleanTitle(tagValue(item, 'title'))
    let link = tagValue(item, 'link')
    if (!link) {
      const href = item.match(/<link[^>]*href\s*=\s*["']([^"']+)["']/i)
      link = href ? decodeEntities(href[1]) : ''
    }
    if (!isUsefulTitle(title) || !link) continue
    const canonicalUrl = canonicalizeUrl(link, baseUrl)
    if (!canonicalUrl) continue
    const summary = (tagValue(item, 'description') || tagValue(item, 'summary') || tagValue(item, 'content') || `Official update from ${institutionName}.`).slice(0, 500)
    const classified = classifyAdmission(`${title} ${summary}`)
    if (!classified.match) continue
    drafts.push({
      title,
      summary,
      url: canonicalUrl,
      canonicalUrl,
      category: classified.category,
      matchedKeywords: classified.keywords,
      publishedAt: parseDateText(tagValue(item, 'pubDate') || tagValue(item, 'published') || tagValue(item, 'updated') || tagValue(item, 'dc:date')),
    })
  }
  return drafts
}

export function parseSitemapCandidates(xml: string, baseUrl: string, institutionName: string): NewsCandidateDraft[] {
  const drafts: NewsCandidateDraft[] = []
  const entries = xml.match(/<url>[\s\S]*?<\/url>/gi) ?? []
  for (const entry of entries) {
    const loc = tagValue(entry, 'loc')
    if (!loc) continue
    const canonicalUrl = canonicalizeUrl(loc, baseUrl)
    if (!canonicalUrl) continue
    const slugText = new URL(canonicalUrl).pathname.replace(/[-_/]/g, ' ')
    const classified = classifyAdmission(slugText)
    if (!classified.match) continue
    const title = cleanTitle(slugText.replace(/\b\w/g, (c) => c.toUpperCase()))
    if (!isUsefulTitle(title)) continue
    drafts.push({
      title,
      summary: `Official update from ${institutionName}.`,
      url: canonicalUrl,
      canonicalUrl,
      category: classified.category,
      matchedKeywords: classified.keywords,
      publishedAt: parseDateText(tagValue(entry, 'lastmod')),
    })
  }
  return drafts
}

export function discoverFeedAndSectionUrls(html: string, baseUrl: string): Array<{ url: string; kind: 'rss' | 'news' | 'admissions' }> {
  const found = new Map<string, 'rss' | 'news' | 'admissions'>()
  const baseHost = (() => { try { return new URL(baseUrl).hostname.replace(/^www\./, '') } catch { return '' } })()
  const add = (raw: string, kind: 'rss' | 'news' | 'admissions') => {
    const canonical = canonicalizeUrl(decodeEntities(raw.trim()), baseUrl)
    if (!canonical) return
    try {
      if (new URL(canonical).hostname.replace(/^www\./, '') !== baseHost) return
    } catch { return }
    if (canonical !== canonicalizeUrl(baseUrl) && !found.has(canonical)) found.set(canonical, kind)
  }
  for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = match[0]
    if (/application\/(rss|atom)\+xml/i.test(tag)) {
      const href = tag.match(/href\s*=\s*["']([^"']+)["']/i)
      if (href) add(href[1], 'rss')
    }
  }
  for (const match of html.matchAll(/<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = match[1]
    const text = stripTags(match[2]).toLowerCase()
    let pathname = ''
    try { pathname = new URL(href, baseUrl).pathname } catch { continue }
    if (/^\/(news|latest-news|announcements?|notices?|bulletin)\/?$/i.test(pathname) || /^(news|announcements?|notices?)$/.test(text)) add(href, 'news')
    else if (/^\/(admissions?|apply|application)\/?$/i.test(pathname) || /^admissions?$/.test(text)) add(href, 'admissions')
  }
  // RSS first, then news, then admissions; keep the extra fetching bounded.
  const order = { rss: 0, news: 1, admissions: 2 }
  return [...found.entries()]
    .map(([url, kind]) => ({ url, kind }))
    .sort((a, b) => order[a.kind] - order[b.kind])
    .slice(0, 3)
}

export function contentHashInput(institutionId: string, canonicalUrl: string, title: string): string {
  return `${institutionId}\n${canonicalUrl}\n${title.toLowerCase().replace(/\s+/g, ' ').trim()}`
}
