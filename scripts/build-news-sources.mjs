// Builds data/institution-news-sources.json covering ALL 752 institutions
// (312 universities, 200 polytechnics, 240 colleges of education).
//
// Inputs:
//   data/institutions.json          bundled directory dataset (website field)
//   data/news-source-overrides.json researched official websites for
//                                   institutions whose dataset website is blank:
//                                   [{ id, url, status, evidence }]
//                                   status: verified_official | candidate_unverified | missing
//
// A domain is never guessed here: an institution only gets a source URL from
// the dataset website field or from a researched override with evidence.
// Run: node scripts/build-news-sources.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs'

const dataset = JSON.parse(readFileSync('data/institutions.json', 'utf8'))
const overrides = existsSync('data/news-source-overrides.json')
  ? JSON.parse(readFileSync('data/news-source-overrides.json', 'utf8'))
  : []
const overrideById = new Map(overrides.map((entry) => [entry.id, entry]))

const sources = dataset.institutions.map((institution) => {
  const datasetWebsite = (institution.website || '').trim()
  const override = overrideById.get(institution.id)
  let sourceUrl = null
  let verificationStatus = 'missing'
  let evidence = 'No official website found yet.'
  if (datasetWebsite) {
    sourceUrl = datasetWebsite
    verificationStatus = 'verified_official'
    evidence = 'Official website from UniPath institutions dataset.'
  } else if (override?.url && override.status === 'verified_official') {
    sourceUrl = override.url
    verificationStatus = 'verified_official'
    evidence = override.evidence || 'Researched official website.'
  } else if (override?.url && override.status === 'candidate_unverified') {
    sourceUrl = override.url
    verificationStatus = 'candidate_unverified'
    evidence = override.evidence || 'Candidate website, not yet verified as official.'
  } else if (override?.evidence) {
    evidence = override.evidence
  }
  return {
    institutionId: institution.id,
    institutionName: institution.name,
    institutionType: institution.type,
    state: institution.state,
    ownership: institution.ownership,
    sourceUrl,
    sourceKind: 'website',
    verificationStatus,
    evidence,
  }
})

const counts = {}
for (const source of sources) {
  counts[source.institutionType] ??= { total: 0, verified_official: 0, candidate_unverified: 0, missing: 0 }
  counts[source.institutionType].total += 1
  counts[source.institutionType][source.verificationStatus] += 1
}

writeFileSync(
  'data/institution-news-sources.json',
  JSON.stringify({ generated: new Date().toISOString(), counts, sources }, null, 2) + '\n',
)
console.log(JSON.stringify(counts, null, 2))
console.log(`total ${sources.length}`)
