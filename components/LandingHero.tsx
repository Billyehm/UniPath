'use client'

import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'
import { ArrowRight, ChevronDown, MousePointerClick } from 'lucide-react'
import LandingMenu from '@/components/LandingMenu'
import Logo from '@/components/Logo'
import NigeriaMap from '@/components/NigeriaMap'
import ThemeToggle from '@/components/shared/ThemeToggle'
import { ButtonLink } from '@/components/ui'

const tap = 'transition duration-200 active:scale-[.97]'

/* Scroll-linked hero with a locked map stage. The Nigeria map starts flat
   (rotateX 0, aerial 90) as the hero background with the hero copy over it
   in a glass panel. Scrolling drives the tilt progressively to rotateX 50
   (aerial 40, the map's resting tilt) while the text panel moves up and
   fades, both from the very first scroll movement (progress 0, no delayed
   start); reverse scroll tilts it back flat. The moment progress completes
   the page locks on the map stage: no scrolling up or down (wheel, touch,
   keys, scrollbar all held, with a snap back if anything slips through),
   the map is fully interactive, and two separate glass arrows show, one up
   top and one down bottom. The up arrow animates back to the hero text and
   unlocks; the down arrow animates to the page continuing after the hero,
   then normal scrolling resumes. Scrolling back up into the map stage from
   below locks again the same way. In-page anchor links (nav, "See how it
   works", logo) are the one deliberate way through: they unlock and bypass
   the lock instead of tripping it mid-jump. Until the tilt completes only
   the text panel (and nav) take pointer events; after that the map does
   and the panel lets go. */

type HeroMeasure = {
  sectionTop: number
  mapY: number
  afterY: number
  progressValue: number
}

const scrollInstant = (y: number) =>
  window.scrollTo({ top: y, left: 0, behavior: 'instant' as ScrollBehavior })

export default function LandingHero() {
  const sectionRef = useRef<HTMLElement>(null)
  const [progress, setProgress] = useState(0)
  const [locked, setLocked] = useState(false)
  const [animating, setAnimating] = useState(false)
  const [helperVisible, setHelperVisible] = useState(false)

  const lockedRef = useRef(false)
  const animatingRef = useRef(false)
  const bypassRef = useRef(false)
  const prevScrollYRef = useRef<number | null>(null)
  const animRafRef = useRef(0)
  const bypassTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const helperTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const measure = useCallback((): HeroMeasure | null => {
    const section = sectionRef.current
    if (!section) return null
    const sticky = section.firstElementChild as HTMLElement | null
    /* Fractional rect heights, not offsetHeight: the lock point must land
       exactly where the green stage ends, with no rounded-off pixel of
       the next section showing under it. */
    const sectionRect = section.getBoundingClientRect()
    const sectionTop = window.scrollY + sectionRect.top
    const travel = Math.max(
      sectionRect.height - (sticky?.getBoundingClientRect().height ?? window.innerHeight),
      0,
    )
    if (travel <= 0) return null
    return {
      sectionTop,
      mapY: sectionTop + travel,
      afterY: sectionTop + sectionRect.height,
      progressValue: Math.min(Math.max((window.scrollY - sectionTop) / travel, 0), 1),
    }
  }, [])

  /* Locking holds the root scroller only. Overflow on <body> as well would
     make body a scroll container and can break the sticky hero stage;
     the root value propagates to the viewport, and the wheel/touch/key
     guards plus snap-back in the scroll handler cover the rest (notably
     iOS touch scrolling). Scrollbar-gutter is reserved for the whole
     landing page so locking never shifts the layout sideways. */
  const setLockedBoth = useCallback((value: boolean) => {
    lockedRef.current = value
    setLocked(value)
    const root = document.documentElement
    if (value) {
      root.style.overflow = 'hidden'
      root.style.overscrollBehavior = 'none'
      setHelperVisible(true)
      if (helperTimerRef.current) clearTimeout(helperTimerRef.current)
      helperTimerRef.current = setTimeout(() => setHelperVisible(false), 3600)
    } else {
      root.style.overflow = ''
      root.style.overscrollBehavior = ''
      if (helperTimerRef.current) clearTimeout(helperTimerRef.current)
      helperTimerRef.current = null
      setHelperVisible(false)
    }
  }, [])

  const engageLock = useCallback(
    (m: HeroMeasure) => {
      if (Math.abs(window.scrollY - m.mapY) > 0.5) scrollInstant(m.mapY)
      setProgress(1)
      prevScrollYRef.current = m.mapY
      /* The hero panel is about to hide; do not leave focus inside it. */
      const active = document.activeElement
      if (
        active instanceof HTMLElement &&
        sectionRef.current?.contains(active) &&
        !active.closest('header')
      ) {
        active.blur()
      }
      setLockedBoth(true)
    },
    [setLockedBoth],
  )

  const cancelAnimation = useCallback(() => {
    cancelAnimationFrame(animRafRef.current)
    animRafRef.current = 0
    animatingRef.current = false
    setAnimating(false)
  }, [])

  const animateTo = useCallback(
    (targetY: number, duration: number) => {
      if (animatingRef.current) return
      if (bypassTimerRef.current) clearTimeout(bypassTimerRef.current)
      bypassTimerRef.current = null
      setLockedBoth(false)
      bypassRef.current = true
      animatingRef.current = true
      setAnimating(true)
      const startY = window.scrollY
      const finish = () => {
        animRafRef.current = 0
        animatingRef.current = false
        setAnimating(false)
        bypassRef.current = false
        prevScrollYRef.current = window.scrollY
        const m = measure()
        if (m) setProgress(m.progressValue)
      }
      if (
        Math.abs(targetY - startY) < 1 ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        scrollInstant(targetY)
        finish()
        return
      }
      const t0 = performance.now()
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / duration)
        const eased = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2
        scrollInstant(startY + (targetY - startY) * eased)
        if (k < 1) animRafRef.current = requestAnimationFrame(step)
        else finish()
      }
      animRafRef.current = requestAnimationFrame(step)
    },
    [measure, setLockedBoth],
  )

  useEffect(() => {
    const root = document.documentElement
    root.style.scrollbarGutter = 'stable'

    let raf = 0
    const scheduleBypassClear = () => {
      if (bypassTimerRef.current) clearTimeout(bypassTimerRef.current)
      bypassTimerRef.current = setTimeout(() => {
        if (animatingRef.current) return
        bypassRef.current = false
        prevScrollYRef.current = window.scrollY
      }, 200)
    }

    const update = () => {
      raf = 0
      const m = measure()
      if (!m) return
      const y = window.scrollY
      if (animatingRef.current) {
        setProgress(m.progressValue)
        prevScrollYRef.current = y
        return
      }
      if (bypassRef.current) {
        setProgress(m.progressValue)
        prevScrollYRef.current = y
        scheduleBypassClear()
        return
      }
      if (lockedRef.current) {
        if (Math.abs(y - m.mapY) > 0.5) scrollInstant(m.mapY)
        setProgress(1)
        prevScrollYRef.current = m.mapY
        return
      }
      const prev = prevScrollYRef.current
      /* prev may sit a little past mapY without having crossed it: when
         the phone browser bar comes back, 100dvh shrinks and mapY moves
         up under a stationary scroll position. Scrolling down from
         anywhere inside the hero section still locks on the stage
         instead of slipping past it into the next section. Positions
         at or below afterY (the content after the hero) stay free. */
      const crossedDown =
        prev !== null && prev < m.afterY && y >= m.mapY - 2 && y >= prev
      const crossedUp =
        prev !== null && prev > m.mapY && y <= m.mapY + 2 && y <= prev
      if (crossedDown || crossedUp) {
        engageLock(m)
        return
      }
      setProgress(m.progressValue)
      prevScrollYRef.current = y
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    const onResize = () => {
      cancelAnimationFrame(raf)
      update()
    }

    /* Anchor links are a deliberate jump, never a lock trip: unlock and
       bypass until the native smooth scroll settles. The logo (#top) from
       the locked stage or from below the hero takes the same animated
       route back as the up arrow. */
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const anchor = (e.target as Element | null)?.closest?.(
        'a[href^="#"]',
      ) as HTMLAnchorElement | null
      const hash = anchor?.getAttribute('href')
      if (!anchor || !hash || hash === '#') return
      const m = measure()
      if (!m) return
      if (hash === '#top' && (lockedRef.current || animatingRef.current || window.scrollY > m.mapY + 2)) {
        e.preventDefault()
        cancelAnimation()
        window.history.pushState(null, '', '#top')
        animateTo(m.sectionTop, 650)
        return
      }
      cancelAnimation()
      setLockedBoth(false)
      bypassRef.current = true
      if (bypassTimerRef.current) clearTimeout(bypassTimerRef.current)
      bypassTimerRef.current = setTimeout(() => {
        if (animatingRef.current) return
        bypassRef.current = false
        prevScrollYRef.current = window.scrollY
      }, 3000)
    }

    /* While locked (or mid arrow-animation) page scrolling is held. Wheel
       is heard in the bubble phase, after the map's own wheel-zoom, so
       zooming still works; touchmove prevention does not stop the map's
       pointer pan/pinch, and a state tap has no move to prevent. */
    const holdScroll = (e: Event) => {
      if (lockedRef.current || animatingRef.current) e.preventDefault()
    }
    const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '])
    const onKeyDown = (e: KeyboardEvent) => {
      if (!lockedRef.current && !animatingRef.current) return
      if (!scrollKeys.has(e.key)) return
      const target = e.target as Element | null
      if (target?.closest?.('input, textarea, select, [contenteditable="true"], button, a')) return
      e.preventDefault()
    }

    /* First paint: lock only if restored exactly on the map stage; a
       restored position in the content below stays free. */
    const initial = measure()
    if (initial && Math.abs(window.scrollY - initial.mapY) <= 2) {
      engageLock(initial)
    } else if (initial) {
      setProgress(initial.progressValue)
      prevScrollYRef.current = window.scrollY
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    /* The phone browser bar showing or hiding changes 100dvh; some
       browsers report that on visualViewport only. Re-measure either
       way so a locked stage re-snaps to exactly fill the viewport. */
    window.visualViewport?.addEventListener('resize', onResize)
    document.addEventListener('click', onClick, true)
    window.addEventListener('wheel', holdScroll, { passive: false })
    window.addEventListener('touchmove', holdScroll, { passive: false })
    window.addEventListener('keydown', onKeyDown)
    return () => {
      cancelAnimationFrame(raf)
      cancelAnimation()
      if (bypassTimerRef.current) clearTimeout(bypassTimerRef.current)
      if (helperTimerRef.current) clearTimeout(helperTimerRef.current)
      lockedRef.current = false
      bypassRef.current = false
      root.style.overflow = ''
      root.style.overscrollBehavior = ''
      root.style.scrollbarGutter = ''
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      window.visualViewport?.removeEventListener('resize', onResize)
      document.removeEventListener('click', onClick, true)
      window.removeEventListener('wheel', holdScroll)
      window.removeEventListener('touchmove', holdScroll)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [animateTo, cancelAnimation, engageLock, measure, setLockedBoth])

  const interactive = progress >= 1 && !animating
  /* No dead scroll path: the panel starts moving and fading at progress 0,
     in step with the tilt, instead of waiting partway through the scroll. */
  const panelFade = progress

  const goUp = (e: ReactMouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur()
    const m = measure()
    if (m) animateTo(m.sectionTop, 650)
  }
  const goDown = (e: ReactMouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur()
    const m = measure()
    if (m) animateTo(m.afterY, 850)
  }

  /* Separate glass arrows: up stays up top under the nav, down stays at
     the bottom. Short wide rectangles, mirrored: the down button's top
     edges are curved and its bottom edges flat square, the up button's
     top edges flat square and its bottom edges curved. The visible face
     is 52x22; invisible padding around it keeps the tap target 68x44.
     Dark forest glass with a dull green border, bulging on hover and
     tap; the arrow inside bounces toward where the button goes. */
  const arrowBase =
    'absolute z-10 grid place-items-center px-2 py-[11px] transition duration-300 ease-[cubic-bezier(.22,1.2,.36,1)] hover:scale-105 active:scale-110'
  const arrowFace =
    'grid h-[22px] w-[52px] place-items-center border border-[#5c7a5e] bg-[#0a2422]/70 text-[#7fa184] shadow-[inset_0_1px_0_rgba(255,255,255,.22),0_14px_32px_rgba(10,31,19,.5)] backdrop-blur-md'
  const arrowShown = 'pointer-events-auto translate-y-0 scale-100 opacity-100'

  return (
    /* dvh, not svh: svh is the viewport with the phone browser bar
       showing, so once the bar collapses on scroll the visible viewport
       is taller than a 100svh stage and the next section peeks out
       under the green. dvh tracks the visible viewport, so the locked
       stage always fills it exactly and stops where the green stops. */
    <section id="top" ref={sectionRef} className="relative h-[150dvh] bg-forest">
      <div className="sticky top-0 flex h-[100dvh] flex-col overflow-hidden bg-forest">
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
              pointerEvents: progress >= 1 ? 'none' : 'auto',
              visibility: progress >= 1 ? 'hidden' : 'visible',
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
          </div>
        </div>

        <div
          aria-hidden={progress > 0.05}
          className="pointer-events-none absolute bottom-5 left-1/2 z-10 -translate-x-1/2 text-white/70 transition-opacity duration-300"
          style={{ opacity: Math.max(1 - progress * 4, 0) }}
        >
          <ChevronDown className="size-6 animate-bounce" />
        </div>

        <button
          type="button"
          aria-label="Back to hero text"
          aria-hidden={!locked}
          tabIndex={locked ? 0 : -1}
          onClick={goUp}
          className={`${arrowBase} left-[calc(50%-2.125rem)] top-[6.5rem] sm:top-28 ${locked ? arrowShown : 'pointer-events-none -translate-y-3 scale-90 opacity-0'}`}
        >
          <span className={`${arrowFace} rounded-b-[11px] rounded-t-none`}>
            {/* Dull green arrow with a wide head, drawn wider than tall
                so the head reads big inside the short face. */}
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`h-[18px] w-[24px] ${locked ? 'hero-arrow-bounce-up' : ''}`}
            >
              <path d="M12 21V9" />
              <path d="m2.5 13.5 9.5-8.5 9.5 8.5" />
            </svg>
          </span>
        </button>
        <button
          type="button"
          aria-label="Continue down the page"
          aria-hidden={!locked}
          tabIndex={locked ? 0 : -1}
          onClick={goDown}
          className={`${arrowBase} bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-[calc(50%-2.125rem)] ${locked ? arrowShown : 'pointer-events-none translate-y-3 scale-90 opacity-0'}`}
        >
          <span className={`${arrowFace} rounded-b-none rounded-t-[11px]`}>
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`h-[18px] w-[24px] ${locked ? 'hero-arrow-bounce-down' : ''}`}
            >
              <path d="M12 3v12" />
              <path d="m2.5 10.5 9.5 8.5 9.5-8.5" />
            </svg>
          </span>
        </button>

        {/* Small helper tucked just above the zone key (right: 28px,
            bottom: 72px in globals.css), fading out a few seconds after
            each lock so it never sits over the map. */}
        <p
          aria-hidden={!(locked && helperVisible)}
          className="glass pointer-events-none absolute bottom-[10.5rem] right-7 z-10 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11px] font-medium leading-none text-white transition-all duration-700"
          style={{
            opacity: locked && helperVisible ? 1 : 0,
            transform: locked && helperVisible ? 'translateY(0)' : 'translateY(6px)',
          }}
        >
          <MousePointerClick className="size-3.5 text-lime" />
          Tap a state to explore
        </p>
      </div>
    </section>
  )
}
