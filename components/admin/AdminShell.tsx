'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Menu, Search } from 'lucide-react'
import type { AppRole } from '@/lib/database.types'
import AdminSidebar from '@/components/admin/AdminSidebar'

export default function AdminShell({ children, name, role }: { children: React.ReactNode; name: string; role: AppRole }) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  return <div className="min-h-screen bg-[#f5f6f2] text-[#17231b] lg:flex"><AdminSidebar name={name} role={role} collapsed={collapsed} mobileOpen={mobileOpen} onToggle={() => setCollapsed((value) => !value)} onMobileClose={() => setMobileOpen(false)} /><main className="min-w-0 flex-1"><header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 border-b border-[#dfe3da] bg-white/90 px-4 backdrop-blur-xl sm:px-7"><div className="flex items-center gap-3"><button onClick={() => setMobileOpen(true)} aria-label="Open navigation" className="-ml-2 grid size-11 place-items-center text-[#17351f] lg:hidden"><Menu className="size-6" strokeWidth={2.4} /></button><h1 className="text-base font-bold">{role === 'admin' ? 'Admin workspace' : 'Agent workspace'}</h1></div><Link href="/admin/students" className="flex h-11 items-center gap-2 rounded-xl border border-[#dfe3da] bg-white px-3 text-sm font-semibold text-[#526157] hover:border-[#8ea992]"><Search className="size-4" /><span className="hidden sm:inline">Find a student</span><span className="sr-only sm:hidden">Find a student</span></Link></header><div className="px-4 pb-10 pt-5 sm:px-7 sm:pt-7">{children}</div></main></div>
}
