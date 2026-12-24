import ProfileForm from '@/components/dashboard/ProfileForm'
import SchoolProfilePanel from '@/components/dashboard/SchoolProfilePanel'
import { requireUser } from '@/lib/auth'
import { getApplicantAccount } from '@/lib/data/application'
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'

export default async function ProfilePage() {
  const authenticated = await requireUser()
  if (authenticated.isSchool) {
    return (
      <div className="page-stack narrow-page">
        <section className="page-intro"><div><p className="eyebrow-dark">School profile</p><h2>{authenticated.displayName}</h2><p className="helper-note page-helper">This is how your school appears in UniPath. Your email is only for sign-in and contact, not the school name.</p></div></section>
        <SchoolProfilePanel mode="profile" />
      </div>
    )
  }
  const account = await getApplicantAccount(authenticated.id)
  if (!account.profile) notFound()
  const supabase = await createClient()
  const avatarUrl = account.profile.avatar_path ? supabase.storage.from('avatars').getPublicUrl(account.profile.avatar_path).data.publicUrl : null
  return <div className="page-stack narrow-page"><section className="page-intro"><div><p className="eyebrow-dark">Student profile</p><h2>Your details must match your documents.</h2><p className="helper-note page-helper">Use the same full name, phone number and date of birth as your NIN, result and JAMB profile. If your school added you by email, keep using that same email for your free pass.</p></div></section><ProfileForm user={account.user} profile={account.profile} application={account.application} avatarUrl={avatarUrl} /></div>
}
