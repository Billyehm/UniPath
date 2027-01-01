"use client"

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bell, CircleHelp, GraduationCap, Home, Newspaper, Route, School, Search, Settings, ShieldCheck, UserRound } from 'lucide-react'
import Logo from '@/components/Logo'
import ThemeToggle from '@/components/shared/ThemeToggle'
import { blockedSchoolNav, isNavActive, schoolNav, studentPrimaryNav } from '@/components/dashboard/nav-items'

const titles: Record<string, string> = {
  '/dashboard': 'Overview', '/dashboard/guided': 'Guided Journey', '/dashboard/requirements': 'Requirements', '/dashboard/documents': 'My Documents',
  '/dashboard/my-institutions': 'My Institutions', '/dashboard/institutions': 'All Institutions', '/dashboard/updates': 'News', '/dashboard/messages': 'Support Messages',
  '/dashboard/notifications': 'Notifications', '/dashboard/referrals': 'Referrals', '/dashboard/school': 'Student Dashboard', '/dashboard/analysis': 'Analysis', '/dashboard/start': 'Start', '/dashboard/profile': 'Profile', '/dashboard/school/setup': 'School Setup', '/dashboard/settings': 'Settings', '/dashboard/support': 'Help & Support', '/dashboard/payment': 'Application Payment', '/dashboard/accredited-centres': 'Accredited Centres',
}

export default function Topbar({ onMenu, onNavigate, menuOpen, name, secondaryLabel, avatarUrl, unreadNotifications, isSchool, schoolBlocked }: { onMenu: () => void; onNavigate?: () => void; menuOpen: boolean; name: string; secondaryLabel?: string; avatarUrl?: string | null; unreadNotifications: number; isSchool?: boolean; schoolBlocked?: boolean }) {
  const pathname = usePathname()
  const title = titles[pathname] ?? (pathname.startsWith('/dashboard/documents/') ? 'Document Check' : pathname.startsWith('/dashboard/requirements/') ? 'Document Check' : pathname.startsWith('/dashboard/institutions/') ? 'Institution Details' : 'UniPath')
  const primary = isSchool ? (schoolBlocked ? blockedSchoolNav : schoolNav) : studentPrimaryNav
  const initials = name.split(/\s+/).filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'UP'
  const quick = isSchool && schoolBlocked
    ? [
        { href: '/dashboard/school/setup', label: 'Setup', icon: ShieldCheck },
        { href: '/dashboard/profile', label: 'Profile', icon: UserRound },
        { href: '/dashboard/support', label: 'Support', icon: CircleHelp },
        { href: '/dashboard/settings', label: 'Settings', icon: Settings },
      ]
    : isSchool
    ? [
        { href: '/dashboard/school', label: 'Students', icon: School },
        { href: '/dashboard/institutions', label: 'Institutions', icon: GraduationCap },
        { href: '/dashboard/analysis', label: 'Analysis', icon: Route },
        { href: '/dashboard/profile', label: 'Profile', icon: UserRound },
      ]
    : [
        { href: '/dashboard', label: 'Home', icon: Home },
        { href: '/dashboard/guided', label: 'Journey', icon: Route },
        { href: '/dashboard/institutions', label: 'Institutions', icon: GraduationCap },
        { href: '/dashboard/updates', label: 'News', icon: Newspaper },
      ]
  return (
    <>
      <header className="adm-topbar up-header">
        <div className="up-header-inner">
          <Link href={isSchool ? (schoolBlocked ? '/dashboard/school/setup' : '/dashboard/school') : '/dashboard'} className="up-brand" aria-label="UniPath home" onClick={onNavigate}>
            <Logo variant="dark" className="h-10 w-auto" />
          </Link>
          <nav className="up-primary-nav" aria-label={isSchool ? 'School navigation' : 'Student navigation'}>
            {primary.map(({ href, label }) => (
              <Link key={href} href={href} onClick={onNavigate} className={isNavActive(pathname, href) ? 'active' : ''} aria-current={isNavActive(pathname, href) ? 'page' : undefined}>{label}</Link>
            ))}
          </nav>
          <div className="up-header-actions">
            {!schoolBlocked && <Link href="/dashboard/institutions" className="up-search-pill" onClick={onNavigate}><Search aria-hidden="true" /><span>Search institutions</span></Link>}
            <ThemeToggle />
            <Link className="icon-btn notification-button" aria-label={unreadNotifications ? `Notifications, ${unreadNotifications} unread` : 'Notifications'} href="/dashboard/notifications" onClick={onNavigate}><Bell />{unreadNotifications > 0 && <span>{unreadNotifications > 99 ? '99+' : unreadNotifications}</span>}</Link>
            <Link href="/dashboard/profile" className="up-avatar-link" onClick={onNavigate} aria-label={`${name}, ${isSchool ? 'school' : 'student'} profile`}>
              <span className="avatar avatar-small">{avatarUrl ? <img src={avatarUrl} alt="" className="h-full w-full object-cover" /> : initials}</span>
              <span className="up-avatar-name"><strong>{isSchool ? name : name.split(' ')[0]}</strong><small>{isSchool ? (secondaryLabel || 'School profile') : title}</small></span>
            </Link>
            <button id="up-menu-button" type="button" className={`up-hamburger menu-morph ${menuOpen ? 'open' : ''}`} aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls="up-menu-panel" onClick={onMenu}><span /><span /><span /></button>
          </div>
        </div>
      </header>
      <nav className="up-quickbar" aria-label="Quick navigation">
        {quick.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} onClick={onNavigate} className={isNavActive(pathname, href) ? 'active' : ''} aria-current={isNavActive(pathname, href) ? 'page' : undefined}>
            <Icon aria-hidden="true" /><span>{label}</span>
            {href === '/dashboard/analysis' && unreadNotifications > 0 ? <i>{unreadNotifications > 99 ? '99+' : unreadNotifications}</i> : null}
          </Link>
        ))}
      </nav>
    </>
  )
}
