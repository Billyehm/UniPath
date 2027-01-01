'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Activity, BarChart3, Bell, BookOpen, ChevronLeft, ChevronRight, CircleHelp, CreditCard, FileCheck2, GraduationCap, Inbox, LayoutDashboard, LifeBuoy, ListChecks, LogOut, MapPin, MessageSquareText, Rss, School, Settings, ShieldCheck, Users, UserRoundCog, X } from 'lucide-react'
import Logo from '@/components/Logo'
import type { AppRole } from '@/lib/database.types'
import { createClient } from '@/lib/supabase/client'

type NavigationItem = { href: string; label: string; icon: typeof LayoutDashboard }
type NavigationGroup = { label?: string; items: NavigationItem[] }

const adminGroups: NavigationGroup[] = [
  { items: [
    { href: '/admin', label: 'Overview', icon: LayoutDashboard },
    { href: '/admin/students', label: 'Students', icon: Users },
    { href: '/admin/institutions', label: 'All Institutions', icon: School },
    { href: '/admin/requirements', label: 'Requirements', icon: ListChecks },
    { href: '/admin/documents', label: 'Documents', icon: FileCheck2 },
    { href: '/admin/payments', label: 'Payments', icon: CreditCard },
    { href: '/admin/updates', label: 'News', icon: BookOpen },
    { href: '/admin/news-review', label: 'News Review', icon: Rss },
    { href: '/admin/accredited-centres', label: 'Accredited Centres', icon: MapPin },
    { href: '/admin/school-verifications', label: 'School Verification', icon: ShieldCheck },
    { href: '/admin/notifications', label: 'Notifications', icon: Bell },
  ] },
  { label: 'Insights', items: [
    { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    { href: '/admin/system-status', label: 'System Status', icon: Activity },
  ] },
  { label: 'Administration', items: [
    { href: '/admin/staff', label: 'Staff', icon: UserRoundCog },
    { href: '/admin/settings', label: 'Settings', icon: Settings },
    { href: '/admin/help', label: 'Help & Support', icon: CircleHelp },
  ] },
]

const supportGroups: NavigationGroup[] = [
  { items: [
    { href: '/admin/support', label: 'Overview', icon: LayoutDashboard },
    { href: '/admin/support/inbox', label: 'Support Inbox', icon: Inbox },
    { href: '/admin/support/assigned', label: 'Assigned Tickets', icon: MessageSquareText },
    { href: '/admin/students', label: 'Applicants', icon: Users },
    { href: '/admin/documents', label: 'Check Documents', icon: FileCheck2 },
    { href: '/admin/notifications', label: 'Notifications', icon: Bell },
  ] },
  { label: 'Support tools', items: [
    { href: '/admin/support/knowledge', label: 'Knowledge Base', icon: BookOpen },
    { href: '/admin/support/performance', label: 'My Performance', icon: BarChart3 },
  ] },
  { label: 'Account', items: [
    { href: '/admin/settings', label: 'Settings', icon: Settings },
    { href: '/admin/help', label: 'Help & Support', icon: LifeBuoy },
  ] },
]

function isActive(pathname: string, href: string) {
  return href === '/admin' || href === '/admin/support' ? pathname === href : pathname.startsWith(href)
}

export default function AdminSidebar({ name, role, collapsed, mobileOpen, onToggle, onMobileClose }: { name: string; role: AppRole; collapsed: boolean; mobileOpen: boolean; onToggle: () => void; onMobileClose: () => void }) {
  const pathname = usePathname()
  const groups = role === 'admin' ? adminGroups : supportGroups
  const [pendingVerifications, setPendingVerifications] = useState(0)

  useEffect(() => {
    if (role !== 'admin') return
    let cancelled = false
    fetch('/api/admin/school-verifications?count=1')
      .then((response) => response.json().catch(() => ({})))
      .then((result) => {
        if (!cancelled && typeof result.pendingCount === 'number') setPendingVerifications(result.pendingCount)
      })
      .catch(() => null)
    return () => { cancelled = true }
  }, [role, pathname])

  useEffect(() => {
    if (!mobileOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [mobileOpen])

  async function signOut() {
    await createClient().auth.signOut()
    document.cookie = 'unipath_last_active=; path=/; max-age=0'
    window.location.href = '/auth'
  }

  return <><button aria-label="Close navigation" onClick={onMobileClose} className={`fixed inset-0 z-40 bg-black/35 backdrop-blur-sm lg:hidden ${mobileOpen ? 'block' : 'hidden'}`} />
    <aside className={`admin-sidebar mobile-drawer-lock fixed inset-y-0 left-0 z-50 flex shrink-0 flex-col bg-forest text-white shadow-2xl transition-[width,transform] duration-200 lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:translate-x-0 lg:shadow-none ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} ${collapsed ? 'w-20' : 'w-72 max-w-[88vw]'}`}>
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5"><Link href={role === 'admin' ? '/admin' : '/admin/support'} onClick={onMobileClose} className="flex min-w-0 items-center gap-3"><Logo variant="dark" className="h-10 w-auto" />{!collapsed && <small className="block text-xs font-medium normal-case tracking-normal text-white/75">{role === 'admin' ? 'Administration' : 'Support workspace'}</small>}</Link><button onClick={onMobileClose} aria-label="Close navigation" className="grid size-11 place-items-center rounded-full text-white/75 hover:bg-white/10 lg:hidden"><X className="size-5" /></button></div>
      <nav className="no-scrollbar flex-1 overflow-y-auto px-3 py-4" aria-label={role === 'admin' ? 'Admin navigation' : 'Support navigation'}>{groups.map((group, index) => <div key={group.label ?? index} className={index ? 'mt-4 border-t border-white/10 pt-4' : ''}>{group.label && !collapsed && <p className="font-mono mb-2 px-3 text-xs font-bold uppercase tracking-[.08em] text-white/70">{group.label}</p>}<div className="space-y-1">{group.items.map(({ href, label, icon: Icon }) => { const active = isActive(pathname, href); return <Link title={collapsed ? label : undefined} key={href} href={href} onClick={onMobileClose} className={`group flex min-h-11 items-center rounded-full px-3 text-sm font-semibold transition active:scale-95 ${collapsed ? 'justify-center' : 'gap-3'} ${active ? 'bg-lime text-forest' : 'text-white/80 hover:bg-white/[.08] hover:text-white'}`}><Icon className="size-[18px] shrink-0" />{!collapsed && <span className="flex-1">{label}</span>}{href === '/admin/school-verifications' && pendingVerifications > 0 && <span className={`grid min-w-6 place-items-center rounded-full px-1.5 py-0.5 text-xs font-bold font-mono ${active ? 'bg-forest text-lime' : 'bg-lime text-forest'}`} aria-label={`${pendingVerifications} schools waiting for verification`}>{pendingVerifications}</span>}</Link> })}</div></div>)}</nav>
      <div className="border-t border-white/10 p-3"><div className={`flex items-center rounded-2xl border border-white/10 bg-white/[.06] p-2 backdrop-blur ${collapsed ? 'justify-center' : 'gap-3'}`}><span className="grid size-9 shrink-0 place-items-center rounded-full bg-lime text-xs font-bold text-forest">{name.split(' ').map((part) => part[0]).join('').slice(0, 2)}</span>{!collapsed && <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{name}</p><p className="truncate text-xs capitalize text-white/75">{role.replace('_', ' ')}</p></div>}{!collapsed && <button onClick={signOut} title="Sign out" aria-label="Sign out" className="grid size-10 shrink-0 place-items-center rounded-full text-white/75 hover:bg-white/10 hover:text-white"><LogOut className="size-4" /></button>}</div><button onClick={onToggle} className="mt-2 hidden min-h-9 w-full items-center justify-center gap-2 rounded-full text-xs font-semibold text-white/75 hover:bg-white/[.06] hover:text-white lg:flex">{collapsed ? <ChevronRight className="size-4" /> : <><ChevronLeft className="size-4" />Collapse</>}</button>{collapsed && <button onClick={signOut} title="Sign out" aria-label="Sign out" className="mt-2 hidden min-h-9 w-full place-items-center rounded-full text-white/75 hover:bg-white/[.06] hover:text-white lg:grid"><LogOut className="size-4" /></button>}</div>
    </aside></>
}
