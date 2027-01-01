'use client'

import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'

export const THEME_STORAGE_KEY = 'unipath-theme'
const THEME_EVENT = 'unipath-theme-change'

function applyTheme(dark: boolean) {
  document.documentElement.classList.toggle('dark', dark)
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
}

/* The one theme toggle, shared by the landing menu bar and the
   student/school/admin headers. All three bars are deep forest
   glass in both themes, so the button keeps one glass style.
   The initial class is set before paint by the script in
   app/layout.tsx; this only reads and flips it. */
export default function ThemeToggle() {
  const [dark, setDark] = useState<boolean | null>(null)

  useEffect(() => {
    const sync = () => setDark(document.documentElement.classList.contains('dark'))
    sync()
    window.addEventListener(THEME_EVENT, sync)
    return () => window.removeEventListener(THEME_EVENT, sync)
  }, [])

  function toggle() {
    const next = !document.documentElement.classList.contains('dark')
    applyTheme(next)
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light')
    } catch {
      /* Private mode: theme still applies for this visit. */
    }
    window.dispatchEvent(new Event(THEME_EVENT))
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={dark ?? undefined}
      className="grid size-11 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-lime transition duration-200 hover:bg-white/15 active:scale-90"
    >
      {dark ? <Sun className="size-5" aria-hidden="true" /> : <Moon className="size-5" aria-hidden="true" />}
    </button>
  )
}
