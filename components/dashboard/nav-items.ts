import { BarChart3, Bell, Building2, MapPin, FileCheck2, Files, Gift, GraduationCap, LayoutDashboard, Newspaper, Route, School, ShieldCheck, Sparkles, UserRound } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type NavItem = { href: string; label: string; icon: LucideIcon }

export const schoolNav: NavItem[] = [
  { href: '/dashboard/school', label: 'Student Dashboard', icon: School },
  { href: '/dashboard/institutions', label: 'All Institutions', icon: Building2 },
  { href: '/dashboard/analysis', label: 'Analysis', icon: BarChart3 },
  { href: '/dashboard/accredited-centres', label: 'Accredited Centres', icon: MapPin },
]

/* Until profile setup and verification are approved, these are the only
   school pages open. Main school navigation appears after approval. */
export const blockedSchoolNav: NavItem[] = [
  { href: '/dashboard/school/setup', label: 'School Setup', icon: ShieldCheck },
  { href: '/dashboard/profile', label: 'School Profile', icon: UserRound },
  { href: '/dashboard/notifications', label: 'Notifications', icon: Bell },
]

export const studentNavGroups: { label: string; items: NavItem[] }[] = [
  {
    label: 'Your journey',
    items: [
      { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
      { href: '/dashboard/start', label: 'Start', icon: Sparkles },
      { href: '/dashboard/guided', label: 'Guided Journey', icon: Route },
    ],
  },
  {
    label: 'Discover',
    items: [
      { href: '/dashboard/my-institutions', label: 'My Institutions', icon: GraduationCap },
      { href: '/dashboard/institutions', label: 'All Institutions', icon: Building2 },
      { href: '/dashboard/updates', label: 'News', icon: Newspaper },
      { href: '/dashboard/accredited-centres', label: 'Accredited Centres', icon: MapPin },
    ],
  },
  {
    label: 'My UniPath',
    items: [
      { href: '/dashboard/documents', label: 'My Documents', icon: Files },
      { href: '/dashboard/requirements', label: 'Requirements', icon: FileCheck2 },
      { href: '/dashboard/referrals', label: 'Referrals', icon: Gift },
      { href: '/dashboard/notifications', label: 'Notifications', icon: Bell },
      { href: '/dashboard/school', label: 'Student Dashboard', icon: School },
    ],
  },
]

export const studentPrimaryNav: NavItem[] = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/dashboard/guided', label: 'Guided Journey', icon: Route },
  { href: '/dashboard/institutions', label: 'Institutions', icon: Building2 },
  { href: '/dashboard/updates', label: 'News', icon: Newspaper },
  { href: '/dashboard/referrals', label: 'Referrals', icon: Gift },
]

export function isNavActive(pathname: string, href: string) {
  if (href === '/dashboard') return pathname === href
  if (href === '/dashboard/institutions') return pathname.startsWith('/dashboard/institutions')
  if (href === '/dashboard/school') return pathname === href
  return pathname.startsWith(href)
}

export function showsUnreadBadge(href: string) {
  return href === '/dashboard/notifications' || href === '/dashboard/analysis'
}
