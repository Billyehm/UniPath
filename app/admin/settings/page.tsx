import PageHeader from '@/components/shared/PageHeader'
import { Bell, KeyRound, ShieldCheck, UserRound } from 'lucide-react'
import { requireStaff } from '@/lib/auth'

export default async function AdminSettingsPage() {
  const user = await requireStaff()
  const settings = [{ title: 'Profile and identity', text: `${user.displayName} · ${user.email}`, icon: UserRound }, { title: 'Password and security', text: 'Manage your Supabase Auth credentials and sessions.', icon: KeyRound }, { title: 'Team notifications', text: 'Choose which queues and review events notify you.', icon: Bell }, { title: 'Access level', text: `Your current role is ${user.role.replace('_', ' ')}.`, icon: ShieldCheck }]
  return <div className="admin-page"><PageHeader eyebrow="Account" title="Settings" /><section className="overflow-hidden card-solid rounded-[20px]">{settings.map(({ title, text, icon: Icon }) => <article key={title} className="flex items-center gap-4 border-b border-line p-4 last:border-0 sm:p-5"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-soft text-forest"><Icon className="size-5" /></span><div className="min-w-0 break-words"><h3 className="font-semibold">{title}</h3><p className="text-sm text-muted">{text}</p></div></article>)}</section></div>
}
