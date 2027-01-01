'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Menu, Search } from 'lucide-react'
import type { AppRole } from '@/lib/database.types'
import AdminSidebar from '@/components/admin/AdminSidebar'
import ThemeToggle from '@/components/shared/ThemeToggle'

export default function AdminShell({ children, name, role }: { children: React.ReactNode; name: string; role: AppRole }) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  return <div className="admin-shell min-h-screen bg-cream font-sans text-ink lg:flex"><AdminSidebar name={name} role={role} collapsed={collapsed} mobileOpen={mobileOpen} onToggle={() => setCollapsed((value) => !value)} onMobileClose={() => setMobileOpen(false)} /><main className="admin-main min-w-0 flex-1"><header className="admin-header sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 px-4 sm:px-7"><div className="flex items-center gap-3"><button onClick={() => setMobileOpen(true)} aria-label="Open navigation" className="-ml-2 grid size-11 place-items-center rounded-full text-white transition hover:bg-white/10 active:scale-90 lg:hidden"><Menu className="size-6" strokeWidth={2.4} /></button><h1 className="text-base font-bold tracking-tight text-white">{role === 'admin' ? 'Admin workspace' : 'Agent workspace'}</h1></div><div className="flex items-center gap-2"><ThemeToggle /><Link href="/admin/students" className="flex h-11 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 text-sm font-semibold text-white hover:border-white/25 hover:bg-white/15 active:scale-[.97]"><Search className="size-4 text-lime" /><span className="hidden sm:inline">Find a student</span><span className="sr-only sm:hidden">Find a student</span></Link></div></header><div className="px-4 pb-10 pt-5 sm:px-7 sm:pt-7">{children}</div></main></div>
}
