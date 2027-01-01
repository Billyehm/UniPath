"use client"

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronRight, CircleHelp, Settings } from 'lucide-react'
import ThemeToggle from '@/components/shared/ThemeToggle'
import LogoutButton from '@/components/dashboard/LogoutButton'
import { blockedSchoolNav, isNavActive, schoolNav, showsUnreadBadge, studentNavGroups } from '@/components/dashboard/nav-items'
import type { NavItem } from '@/components/dashboard/nav-items'

function DrawerLink({ item, pathname, unreadNotifications, onClose }: { item: NavItem; pathname: string; unreadNotifications: number; onClose: () => void }) {
  const Icon = item.icon
  const active = isNavActive(pathname, item.href)
  return (
    <Link href={item.href} onClick={onClose} className={`up-drawer-link ${active ? 'active' : ''}`} aria-current={active ? 'page' : undefined}>
      <span className="up-drawer-icon"><Icon aria-hidden="true" /></span>
      <span className="up-drawer-label">{item.label}</span>
      {showsUnreadBadge(item.href) && unreadNotifications > 0 ? <span className="nav-count">{unreadNotifications > 99 ? '99+' : unreadNotifications}</span> : <ChevronRight className="up-drawer-chevron" aria-hidden="true" />}
    </Link>
  )
}

/* Right-side popup menu. Replaces the old fixed left sidebar: the interior
   shell is now a top header, and this panel carries the full navigation. */
export default function Sidebar({ open, onClose, name, secondaryLabel, avatarUrl, unreadNotifications, isSchool, schoolBlocked }: { open: boolean; onClose: () => void; name: string; secondaryLabel?: string; avatarUrl?: string | null; unreadNotifications: number; isSchool?: boolean; schoolBlocked?: boolean }) {
  const pathname = usePathname()
  const closeRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.querySelector('button')?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
        document.getElementById('up-menu-button')?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  const initials = name.split(/\s+/).filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'UP'

  if (!open) return null

  return (
    <>
      <button type="button" className="up-menu-scrim" aria-label="Close menu" onClick={onClose} />
      <aside id="up-menu-panel" className="up-menu-panel" role="dialog" aria-modal="true" aria-label="UniPath menu">
        <div className="up-menu-head">
          <Link href="/dashboard/profile" onClick={onClose} className="up-menu-profile">
            <span className="avatar up-menu-avatar">{avatarUrl ? <img src={avatarUrl} alt="" className="h-full w-full object-cover" /> : <span aria-hidden="true">{initials}</span>}</span>
            <span className="profile-info"><strong>{name}</strong><small>{isSchool ? (secondaryLabel || 'School profile') : 'Student profile'}</small></span>
            <ChevronRight aria-hidden="true" />
          </Link>
          <span ref={closeRef} className="up-menu-close"><ThemeToggle /></span>
        </div>
        <nav className="up-menu-nav no-scrollbar" aria-label={isSchool ? 'School navigation' : 'Student navigation'}>
          {isSchool ? (
            <div className="up-menu-group">
              {(schoolBlocked ? blockedSchoolNav : schoolNav).map((item) => <DrawerLink key={item.href} item={item} pathname={pathname} unreadNotifications={unreadNotifications} onClose={onClose} />)}
            </div>
          ) : studentNavGroups.map((group) => (
            <div className="up-menu-group" key={group.label}>
              <p className="up-menu-group-label">{group.label}</p>
              {group.items.map((item) => <DrawerLink key={item.href} item={item} pathname={pathname} unreadNotifications={unreadNotifications} onClose={onClose} />)}
            </div>
          ))}
          <div className="up-menu-group">
            <DrawerLink item={{ href: '/dashboard/support', label: 'Help & Support', icon: CircleHelp }} pathname={pathname} unreadNotifications={0} onClose={onClose} />
            <DrawerLink item={{ href: '/dashboard/settings', label: 'Settings', icon: Settings }} pathname={pathname} unreadNotifications={0} onClose={onClose} />
          </div>
        </nav>
        <div className="settings-list up-menu-logout"><LogoutButton /></div>
      </aside>
    </>
  )
}
