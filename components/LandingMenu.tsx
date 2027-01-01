'use client'
import { useEffect, useRef, useState } from 'react'

const links = [
  ['#how', 'How it works'],
  ['#features', 'Features'],
  ['#trust', 'What UniPath does'],
  ['#faq', 'FAQs'],
] as const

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
        className={`menu-morph grid border border-forest-2 bg-forest-2 size-11 place-items-center rounded-full text-lime transition duration-200 active:scale-95 ${open ? 'open' : ''}`}>
        <span /><span /><span />
      </button>
      <nav className={`menu-pop card-solid absolute right-0 top-14 flex w-60 flex-col gap-1 rounded-[20px] p-2 ${open ? 'open' : ''}`} aria-hidden={!open}>
        {links.map(([href, label]) => (
          <a key={href} className="mobile-link text-forest transition duration-200 active:scale-[.97]" href={href}
            tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}>{label}</a>
        ))}
        <a className="mt-1 rounded-2xl bg-forest px-4 py-3 text-center text-sm font-semibold text-white transition duration-200 hover:bg-forest-2 active:scale-[.97]"
          href="/auth?mode=signup" tabIndex={open ? 0 : -1}>Get started</a>
        <a className="mt-1 rounded-2xl border-2 border-forest bg-white px-4 py-3 text-center text-sm font-semibold text-forest transition duration-200 hover:bg-soft active:scale-[.97]"
          href="/auth" tabIndex={open ? 0 : -1}>Log in</a>
      </nav>
    </div>
  )
}
