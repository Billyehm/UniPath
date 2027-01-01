'use client'

import { useCallback, useState } from 'react'
import Sidebar from '@/components/dashboard/Sidebar'
import Topbar from '@/components/dashboard/Topbar'

export default function DashboardShell({ children, name, secondaryLabel, avatarUrl, unreadNotifications, isSchool, schoolBlocked }: { children: React.ReactNode; name: string; secondaryLabel?: string; avatarUrl?: string | null; unreadNotifications: number; isSchool?: boolean; schoolBlocked?: boolean }) {
  const [navOpen, setNavOpen] = useState(false)
  const closeNav = useCallback(() => setNavOpen(false), [])
  return (
    <div className="adm-root up-shell">
      <div className="adm-main">
        <Topbar onMenu={() => setNavOpen((value) => !value)} onNavigate={closeNav} menuOpen={navOpen} name={name} secondaryLabel={secondaryLabel} avatarUrl={avatarUrl} unreadNotifications={unreadNotifications} isSchool={isSchool} schoolBlocked={schoolBlocked} />
        <main className="adm-content">{children}</main>
      </div>
      <Sidebar open={navOpen} onClose={closeNav} name={name} secondaryLabel={secondaryLabel} avatarUrl={avatarUrl} unreadNotifications={unreadNotifications} isSchool={isSchool} schoolBlocked={schoolBlocked} />
    </div>
  )
}
