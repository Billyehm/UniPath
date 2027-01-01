"use client"

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronRight, CircleHelp, Settings, UserRound } from 'lucide-react'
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
   shell is now a top header, and this panel carries the full navigation.
   The header stays usable above it: its menu button closes the panel. */
export default function Sidebar({ open, onClose, unreadNotifications, isSchool, schoolBlocked }: { open: boolean; onClose: () => void; unreadNotifications: number; isSchool?: boolean; schoolBlocked?: boolean }) {
  const pathname = usePathname()
  const panelRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.querySelector('a')?.focus()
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

  if (!open) return null

  return (
    <>
      <button type="button" className="up-menu-scrim" aria-label="Close menu" onClick={onClose} />
      <aside ref={panelRef} id="up-menu-panel" className="up-menu-panel" role="dialog" aria-label="UniPath menu">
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
            {/* Schools awaiting approval already have School Profile in their own list. */}
            {!(isSchool && schoolBlocked) && <DrawerLink item={{ href: '/dashboard/profile', label: isSchool ? 'School Profile' : 'Profile', icon: UserRound }} pathname={pathname} unreadNotifications={0} onClose={onClose} />}
            <DrawerLink item={{ href: '/dashboard/support', label: 'Help & Support', icon: CircleHelp }} pathname={pathname} unreadNotifications={0} onClose={onClose} />
            <DrawerLink item={{ href: '/dashboard/settings', label: 'Settings', icon: Settings }} pathname={pathname} unreadNotifications={0} onClose={onClose} />
          </div>
        </nav>
        <div className="settings-list up-menu-logout"><LogoutButton /></div>
      </aside>
    </>
  )
}
