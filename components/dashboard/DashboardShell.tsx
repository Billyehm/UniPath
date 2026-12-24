'use client'

import { useCallback, useState } from 'react'
import Sidebar from '@/components/dashboard/Sidebar'
import Topbar from '@/components/dashboard/Topbar'

export default function DashboardShell({ children, name, avatarUrl, unreadNotifications, isSchool }: { children: React.ReactNode; name: string; avatarUrl?: string | null; unreadNotifications: number; isSchool?: boolean }) {
  const [navOpen, setNavOpen] = useState(false)
  const closeNav = useCallback(() => setNavOpen(false), [])
  return (
    <div className="adm-root up-shell">
      <div className="adm-main">
        <Topbar onMenu={() => setNavOpen((value) => !value)} menuOpen={navOpen} name={name} avatarUrl={avatarUrl} unreadNotifications={unreadNotifications} isSchool={isSchool} />
        <main className="adm-content">{children}</main>
      </div>
      <Sidebar open={navOpen} onClose={closeNav} name={name} avatarUrl={avatarUrl} unreadNotifications={unreadNotifications} isSchool={isSchool} />
    </div>
  )
}
