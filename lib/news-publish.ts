import { createAdminClient } from '@/lib/supabase/admin'
import { getInstitutionDetail } from '@/lib/institutions-source'
import type { UpdateCategory } from '@/lib/database.types'

export function mapCandidateCategory(category: string): UpdateCategory {
  if (category === 'deadline') return 'deadline'
  if (['admission-list', 'post-utme', 'acceptance', 'cut-off'].includes(category)) return 'important'
  return 'general'
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function emailConfigured(): boolean {
  return Boolean(process.env.BREVO_API_KEY && process.env.UNIPATH_EMAIL_FROM)
}

/**
 * Approve a pending candidate: publish it to News, notify every student who
 * selected that institution (once, via dedupe_key), and queue one email per
 * such student who allows university emails. Safe to call again: an already
 * approved candidate returns its existing update without duplicating.
 */
export async function approveNewsCandidate(candidateId: string, reviewerId: string) {
  const admin = createAdminClient()
  const { data: candidate, error } = await admin.from('news_candidates').select('*').eq('id', candidateId).maybeSingle()
  if (error) throw error
  if (!candidate) throw new Error('Candidate not found')
  if (candidate.status === 'approved' && candidate.university_update_id) {
    return { updateId: candidate.university_update_id, alreadyApproved: true, notified: 0, emailsQueued: 0 }
  }
  if (candidate.status === 'rejected') throw new Error('Candidate was rejected')

  const detail = await getInstitutionDetail(candidate.institution_id)
  const institutionName = detail?.institution.name ?? candidate.institution_id
  if (detail) {
    const { error: stubError } = await admin.from('universities').upsert({
      id: detail.institution.id,
      name: detail.institution.name,
      short_name: detail.institution.name.replace(/^The /, '').split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase(),
      location: detail.institution.state,
      description: '',
      programmes: '',
      is_active: true,
    }, { onConflict: 'id' })
    if (stubError) throw stubError
  }

  // Claim the candidate first so a double-click cannot publish twice.
  const { data: claimed } = await admin
    .from('news_candidates')
    .update({ status: 'approved', reviewed_by: reviewerId, reviewed_at: new Date().toISOString() })
    .eq('id', candidateId)
    .eq('status', 'pending')
    .select('id')
    .maybeSingle()
  if (!claimed) {
    const { data: fresh } = await admin.from('news_candidates').select('university_update_id').eq('id', candidateId).maybeSingle()
    if (fresh?.university_update_id) return { updateId: fresh.university_update_id, alreadyApproved: true, notified: 0, emailsQueued: 0 }
    throw new Error('Candidate is no longer pending')
  }

  const description = candidate.summary?.trim() || `Official update from ${institutionName}.`
  const { data: update, error: updateError } = await admin
    .from('university_updates')
    .insert({
      university_id: candidate.institution_id,
      title: candidate.title,
      description: description.slice(0, 2000),
      category: mapCandidateCategory(candidate.category),
      source_url: candidate.canonical_url,
      source_candidate_id: candidate.id,
      published_at: candidate.published_at ?? new Date().toISOString(),
    })
    .select('id')
    .single()
  if (updateError) {
    // Unique source_candidate_id means another approval already published it.
    const { data: existing } = await admin.from('university_updates').select('id').eq('source_candidate_id', candidate.id).maybeSingle()
    if (!existing) throw updateError
    await admin.from('news_candidates').update({ university_update_id: existing.id }).eq('id', candidate.id)
    return { updateId: existing.id, alreadyApproved: true, notified: 0, emailsQueued: 0 }
  }

  await admin.from('news_candidates').update({ university_update_id: update.id }).eq('id', candidate.id)

  const { data: selections } = await admin
    .from('university_selections')
    .select('user_id')
    .eq('university_id', candidate.institution_id)
  const studentIds = [...new Set((selections ?? []).map((row) => row.user_id))]
  if (!studentIds.length) return { updateId: update.id, alreadyApproved: false, notified: 0, emailsQueued: 0 }

  const notificationRows = studentIds.map((userId) => ({
    user_id: userId,
    type: 'university_news',
    title: candidate.title,
    body: `${institutionName}: ${description}`.slice(0, 500),
    href: '/dashboard/updates',
    dedupe_key: `news:${update.id}:${userId}`,
  }))
  const { data: insertedNotifications } = await admin
    .from('notifications')
    .upsert(notificationRows, { onConflict: 'dedupe_key', ignoreDuplicates: true })
    .select('id')

  const [{ data: users }, { data: preferences }] = await Promise.all([
    admin.from('users').select('id,email').in('id', studentIds),
    admin.from('notification_preferences').select('user_id,preferences').in('user_id', studentIds),
  ])
  const preferenceByUser = new Map((preferences ?? []).map((row) => [row.user_id, row.preferences as Record<string, { email?: boolean }> | null]))
  const subject = `${institutionName}: ${candidate.title}`.slice(0, 200)
  const textBody = `${candidate.title}\n\n${description}\n\nOfficial source: ${candidate.canonical_url}\n\nUniPath News: https://unipath-seven-xi.vercel.app/dashboard/updates`
  const htmlBody = `<h2>${escapeHtml(candidate.title)}</h2><p>${escapeHtml(description)}</p><p><a href="${escapeHtml(candidate.canonical_url)}">Official source</a></p><p><a href="https://unipath-seven-xi.vercel.app/dashboard/updates">UniPath News</a></p>`
  const emailRows = (users ?? [])
    .filter((user) => user.email && preferenceByUser.get(user.id)?.university?.email !== false)
    .map((user) => ({
      user_id: user.id,
      university_update_id: update.id,
      to_email: user.email,
      subject,
      html_body: htmlBody,
      text_body: textBody,
      status: emailConfigured() ? 'pending' : 'config_needed',
    }))
  let emailsQueued = 0
  if (emailRows.length) {
    const { data: insertedEmails } = await admin
      .from('email_outbox')
      .upsert(emailRows, { onConflict: 'user_id,university_update_id', ignoreDuplicates: true })
      .select('id')
    emailsQueued = insertedEmails?.length ?? 0
  }

  const emailResult = await processEmailOutbox(50)
  return { updateId: update.id, alreadyApproved: false, notified: insertedNotifications?.length ?? 0, emailsQueued, emailResult }
}

export type EmailRunResult = { attempted: number; sent: number; failed: number; configNeeded: number }

/** Send due outbox emails through Brevo. Without BREVO_API_KEY /
 *  UNIPATH_EMAIL_FROM rows stay config_needed; nothing is faked as sent. */
export async function processEmailOutbox(limit = 50): Promise<EmailRunResult> {
  const admin = createAdminClient()
  const result: EmailRunResult = { attempted: 0, sent: 0, failed: 0, configNeeded: 0 }
  if (!emailConfigured()) {
    const { count } = await admin.from('email_outbox').select('id', { count: 'exact', head: true }).in('status', ['pending', 'config_needed'])
    result.configNeeded = count ?? 0
    return result
  }
  const now = new Date().toISOString()
  const { data: due } = await admin
    .from('email_outbox')
    .select('*')
    .in('status', ['pending', 'config_needed', 'failed'])
    .or(`next_attempt_at.is.null,next_attempt_at.lte.${now}`)
    .order('created_at', { ascending: true })
    .limit(Math.min(200, Math.max(1, limit)))

  for (const row of due ?? []) {
    // Claim the row so overlapping runs cannot send it twice.
    const { data: claimed } = await admin
      .from('email_outbox')
      .update({ status: 'sending', attempts: row.attempts + 1 })
      .eq('id', row.id)
      .in('status', ['pending', 'config_needed', 'failed'])
      .select('id')
      .maybeSingle()
    if (!claimed) continue
    result.attempted += 1
    try {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': process.env.BREVO_API_KEY!, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          sender: { email: process.env.UNIPATH_EMAIL_FROM, name: process.env.UNIPATH_EMAIL_FROM_NAME || 'UniPath' },
          to: [{ email: row.to_email }],
          subject: row.subject,
          htmlContent: row.html_body,
          textContent: row.text_body,
        }),
        signal: AbortSignal.timeout(15_000),
      })
      const payload = await response.json().catch(() => ({})) as { messageId?: string; message?: string }
      if (!response.ok) throw new Error(payload.message || `Brevo HTTP ${response.status}`)
      await admin.from('email_outbox').update({
        status: 'sent',
        sent_at: new Date().toISOString(),
        provider_message_id: payload.messageId ?? null,
        last_error: null,
        next_attempt_at: null,
      }).eq('id', row.id)
      result.sent += 1
    } catch (sendError) {
      const attempts = row.attempts + 1
      const backoffMinutes = Math.min(24 * 60, 5 * 2 ** Math.min(attempts - 1, 8))
      await admin.from('email_outbox').update({
        status: 'failed',
        last_error: (sendError instanceof Error ? sendError.message : 'Send failed').slice(0, 500),
        next_attempt_at: new Date(Date.now() + backoffMinutes * 60_000).toISOString(),
      }).eq('id', row.id)
      result.failed += 1
    }
  }
  return result
}
