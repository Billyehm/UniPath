'use client'
import { useEffect, useRef, useState } from 'react'

export default function LandingMenu() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    const onClick = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClick)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onClick) }
  }, [open])
  return (
    <div ref={ref} className="relative lg:hidden">
      <button type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}
        onClick={() => setOpen(v => !v)}
        className={`menu-morph grid size-11 place-items-center text-[#d8ff63] ${open ? 'open' : ''}`}>
        <span /><span /><span />
      </button>
      <nav className={`menu-pop absolute right-0 top-14 flex w-56 flex-col gap-1 rounded-2xl bg-white p-2 shadow-xl ${open ? 'open' : ''}`} aria-hidden={!open}>
        <a className="mobile-link" href="#how" onClick={() => setOpen(false)}>How it works</a>
        <a className="mobile-link" href="#features" onClick={() => setOpen(false)}>Features</a>
        <a className="mobile-link" href="#trust" onClick={() => setOpen(false)}>What UniPath does</a>
        <a className="mobile-link" href="#faq" onClick={() => setOpen(false)}>FAQs</a>
        <a className="mt-1 rounded-xl bg-[#17351f] px-4 py-3 text-center text-sm font-semibold text-white" href="/auth?mode=signup">Get started</a>
        <a className="mt-1 rounded-xl border-2 border-[#17351f] bg-white px-4 py-3 text-center text-sm font-semibold text-[#17351f]" href="/auth">Log in</a>
      </nav>
    </div>
  )
}
