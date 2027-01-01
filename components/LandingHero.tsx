'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronDown, MousePointerClick } from 'lucide-react'
import LandingMenu from '@/components/LandingMenu'
import Logo from '@/components/Logo'
import NigeriaMap from '@/components/NigeriaMap'
import ThemeToggle from '@/components/shared/ThemeToggle'
import { ButtonLink } from '@/components/ui'

const tap = 'transition duration-200 active:scale-[.97]'

/* Scroll-linked hero. The Nigeria map starts flat (rotateX 0, aerial 90)
   as the hero background with the hero copy over it in a glass panel.
   Scrolling drives the tilt progressively to rotateX 50 (aerial 40, the
   map's resting tilt) while the text panel moves up and fades, both from
   the very first scroll movement (progress 0, no delayed start); reverse
   scroll tilts it back flat. The last stretch of the sticky section is a
   dwell: the map stays pinned at 40 degrees and is interactive, as the
   prompt chip says, before the page scrolls on. Until the tilt completes
   only the text panel (and nav) take pointer events; after that the map
   does and the panel lets go. */
const TILT_SHARE = 0.72

export default function LandingHero() {
  const sectionRef = useRef<HTMLElement>(null)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    let raf = 0
    const update = () => {
      raf = 0
      const section = sectionRef.current
      if (!section) return
      const travel = section.offsetHeight - window.innerHeight
      if (travel <= 0) return
      const scrolled = Math.min(Math.max(-section.getBoundingClientRect().top, 0), travel)
      setProgress(Math.min(scrolled / (travel * TILT_SHARE), 1))
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  const interactive = progress >= 1
  /* No dead scroll path: the panel starts moving and fading at progress 0,
     in step with the tilt, instead of waiting partway through the scroll. */
  const panelFade = progress

  return (
    <section id="top" ref={sectionRef} className="relative h-[220svh] bg-forest">
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden">
        <NigeriaMap
          tilt={progress * 50}
          interactive={interactive}
          className="absolute inset-0"
        />
        {/* Legibility shading over the map, lighter than the old slideshow
            gradients now that the copy sits in its own glass panel. */}
        <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-r from-forest/25 via-transparent to-transparent" />
        <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t from-forest/25 via-transparent to-transparent" />

        <header className="relative z-20 mx-auto w-full max-w-[85rem] px-4 pt-4 sm:px-8 sm:pt-6 lg:px-10">
          <div className="nav-glass flex items-center justify-between gap-4 rounded-full py-2.5 pl-5 pr-2.5 sm:pl-6">
            <a href="#top" className={`flex shrink-0 items-center ${tap}`}>
              <Logo variant="dark" className="h-10 w-auto sm:h-11" />
            </a>
            <nav className="hidden items-center gap-8 lg:flex" aria-label="Main navigation">
              <a className={`nav-link ${tap}`} href="#how">How it works</a>
              <a className={`nav-link ${tap}`} href="#features">Features</a>
              <a className={`nav-link ${tap}`} href="#trust">What UniPath does</a>
              <a className={`nav-link ${tap}`} href="#faq">FAQs</a>
            </nav>
            <div className="hidden items-center gap-2 lg:flex">
              <ButtonLink href="/auth" variant="ghost" className="min-h-11 px-5">Log in</ButtonLink>
              <ButtonLink href="/auth?mode=signup" variant="lime" className="min-h-11 px-5">
                Get started <ArrowRight className="size-4" />
              </ButtonLink>
            </div>
            <span className="hidden lg:block"><ThemeToggle /></span>
            <LandingMenu />
          </div>
        </header>

        <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-[85rem] flex-1 items-center px-5 pb-10 pt-6 sm:pb-16 sm:pt-10 sm:px-8 lg:px-10">
          <div
            className="max-w-3xl rounded-[28px] border border-white/15 bg-[#0a2422]/35 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.14),0_24px_60px_rgba(10,31,19,.45)] backdrop-blur-md sm:p-10"
            style={{
              opacity: 1 - panelFade,
              transform: `translateY(${-progress * 42}svh) scale(${1 - progress * 0.02})`,
              pointerEvents: interactive ? 'none' : 'auto',
              visibility: interactive ? 'hidden' : 'visible',
            }}
          >
            <p className="hero-reveal glass inline-flex rounded-full px-4 py-2 text-xs font-medium text-white sm:text-sm">
              University applications, made simpler
            </p>
            <h1 className="hero-reveal hero-delay-1 mt-5 text-balance text-[clamp(2.25rem,8vw,4.75rem)] sm:mt-7 leading-[1.02] text-white">
              A clearer path to university.
            </h1>
            <p className="hero-reveal hero-delay-2 mt-5 max-w-xl sm:mt-7 text-pretty text-base leading-7 text-white/80 sm:text-lg sm:leading-8">
              UniPath guides you step by step from beginning to admission, and tells you if documents you send look correct and okay to use. You do every official step yourself.
            </p>
            <div className="hero-reveal hero-delay-3 mt-6 flex flex-col sm:mt-9 gap-3 sm:flex-row">
              <ButtonLink href="/auth?mode=signup" variant="lime">
                Start your guided journey <ArrowRight className="size-4" />
              </ButtonLink>
              <ButtonLink href="#how" variant="ghost">See how it works</ButtonLink>
            </div>
            <div className="hero-reveal hero-delay-3 mt-6 flex flex-wrap sm:mt-10 gap-2.5 text-sm text-white/85">
              {['Free during testing', 'Built for Nigeria'].map((text) => (
                <span key={text} className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-2">
                  <Check className="size-4 text-lime" />
                  {text}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div
          aria-hidden={progress > 0.05}
          className="pointer-events-none absolute bottom-5 left-1/2 z-10 -translate-x-1/2 text-white/70 transition-opacity duration-300"
          style={{ opacity: Math.max(1 - progress * 4, 0) }}
        >
          <ChevronDown className="size-6 animate-bounce" />
        </div>

        <p
          aria-hidden={!interactive}
          className="glass pointer-events-none absolute bottom-5 left-5 z-10 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-white transition-all duration-500 sm:left-8 lg:left-10"
          style={{
            opacity: interactive ? 1 : 0,
            transform: interactive ? 'translateY(0)' : 'translateY(10px)',
          }}
        >
          <MousePointerClick className="size-4 text-lime" />
          Tap a state to explore
        </p>
      </div>
    </section>
  )
}
