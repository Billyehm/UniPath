import Image from "next/image"
import LandingMenu from "@/components/LandingMenu"
import {
  ArrowRight, Building2, CalendarDays, Check, ChevronDown, FileCheck2,
  GraduationCap, LockKeyhole, Mail, MessageCircle,
} from "lucide-react"
import HeroSlideshow from "@/components/HeroSlideshow"
import Logo from "@/components/Logo"
import { ButtonLink, Eyebrow } from "@/components/ui"

const steps = [
  ["01", "See the step", "UniPath shows the next admission step, what to prepare, and where it happens."],
  ["02", "Do it officially", "You do each official step yourself on JAMB or the school site, or at an accredited centre."],
  ["03", "Confirm it here", "Come back, mark the step done, and send a document for checking if you want UniPath to tell you if it looks correct and okay to use."],
]

const features = [
  [CalendarDays, "One clear timeline", "See applications, deadlines, and next actions without jumping between spreadsheets and chats."],
  [FileCheck2, "Document checking", "Send a document if you want it checked."],
  [MessageCircle, "Human guidance", "Message UniPath support inside the app when you are stuck. A person on the UniPath team replies."],
  [LockKeyhole, "Private by default", "Your personal information and academic records stay protected and in your control."],
] as const

const faqs = [
  ["Who is UniPath for?", "UniPath is designed for secondary-school leavers, current applicants, and families who want a simpler way to manage university admissions."],
  ["Can I track more than one university?", "Yes. You can keep multiple universities and courses in one place, with a separate checklist and timeline for each application."],
  ["Is my information secure?", "Yes. UniPath is built around secure access and clear privacy controls, so your documents remain yours."],
  ["How much does it cost?", "Official JAMB and school fees are separate from any UniPath charge, and UniPath shows them separately. You will always see a UniPath price before you choose to pay it."],
]

const highlights = [
  ["Universities, polytechnics and colleges of education", "in the directory"],
  ["A guided journey", "stage by stage, readiness to clearance"],
  ["Documents checked by a person", "if you send them"],
  ["Official steps stay yours", "on JAMB, school and accredited-centre routes"],
]

const does = [
  "Guide you step by step from readiness to admission and clearance.",
  "Check documents you send and tell you if they look correct and okay to use.",
  "Send you to the official JAMB or school page, or an accredited centre, for each official action.",
  "Show official amounts separately from any UniPath charge.",
]

const doesNot = [
  "Take your JAMB password or OTP.",
  "Apply for you, do official steps for you, or sit any exam for you, including biometrics.",
  "Guarantee admission or sell admission slots.",
  "Mix official fees into a UniPath charge.",
]

const tap = "transition duration-200 active:scale-[.97]"

export default function Page() {
  return (
    <main className="overflow-x-clip bg-cream font-sans text-ink">
      {/* Hero */}
      <section id="top" className="relative flex min-h-[760px] flex-col overflow-hidden bg-forest sm:min-h-[820px]">
        <HeroSlideshow />
        <div className="absolute inset-0 z-10 bg-gradient-to-r from-forest/95 via-forest/70 to-forest/25" />
        <div className="absolute inset-0 z-10 bg-gradient-to-t from-forest/80 via-transparent to-forest/20" />

        <header className="relative z-20 mx-auto w-full max-w-[85rem] px-4 pt-4 sm:px-8 sm:pt-6 lg:px-10">
          <div className="glass flex items-center justify-between gap-4 rounded-full py-2.5 pl-5 pr-2.5 sm:pl-6">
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
            <LandingMenu />
          </div>
        </header>

        <div className="relative z-10 mx-auto flex w-full max-w-[85rem] flex-1 items-center px-5 pb-24 pt-14 sm:px-8 lg:px-10">
          <div className="max-w-3xl">
            <p className="hero-reveal glass inline-flex rounded-full px-4 py-2 text-xs font-medium text-white sm:text-sm">
              University applications, made simpler
            </p>
            <h1 className="hero-reveal hero-delay-1 mt-7 text-balance text-[clamp(2.75rem,6vw,4.75rem)] leading-[1.02] text-white">
              A clearer path to university.
            </h1>
            <p className="hero-reveal hero-delay-2 mt-7 max-w-xl text-pretty text-base leading-7 text-white/80 sm:text-lg sm:leading-8">
              UniPath guides you step by step from beginning to admission, and tells you if documents you send look correct and okay to use. You do every official step yourself.
            </p>
            <div className="hero-reveal hero-delay-3 mt-9 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/auth?mode=signup" variant="lime">
                Start your guided journey <ArrowRight className="size-4" />
              </ButtonLink>
              <ButtonLink href="#how" variant="ghost">See how it works</ButtonLink>
            </div>
            <div className="hero-reveal hero-delay-3 mt-10 flex flex-wrap gap-2.5 text-sm text-white/85">
              {["Free during testing", "Built for Nigeria"].map((text) => (
                <span key={text} className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-2">
                  <Check className="size-4 text-lime" />
                  {text}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Highlights + 2027 dates */}
      <section className="relative px-5 py-10 sm:px-8 lg:px-10">
        <div aria-hidden className="pointer-events-none absolute -left-32 top-0 size-80 rounded-full bg-lime/25 blur-3xl" />
        <div className="relative mx-auto max-w-7xl">
          <div className="glass-light grid grid-cols-2 rounded-3xl md:grid-cols-4">
            {highlights.map(([value, label]) => (
              <div key={label} className="border-line/70 px-5 py-8 text-center odd:border-r md:border-r md:last:border-r-0 [&:nth-child(-n+2)]:border-b md:[&:nth-child(-n+2)]:border-b-0">
                <p className="text-base font-semibold tracking-[-.02em] text-forest sm:text-lg">{value}</p>
                <p className="mt-1.5 text-sm text-muted">{label}</p>
              </div>
            ))}
          </div>
          <div className="glass-light mt-4 rounded-3xl bg-soft/60 px-6 py-6 sm:px-8">
            <div className="flex flex-col gap-2 text-sm leading-6 text-moss sm:flex-row sm:items-center sm:justify-between sm:gap-10">
              <p>
                <strong className="text-forest">2027 UTME:</strong> e-PIN sales close{" "}
                <strong className="whitespace-nowrap text-forest">15 January 2027</strong>. Registration closes{" "}
                <strong className="whitespace-nowrap text-forest">17 January 2027</strong>.
              </p>
              <p className="sm:max-w-md">
                Mock UTME is optional. Choose it during registration if you want it, and confirm availability on the official route before paying the higher e-PIN fee.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="relative scroll-mt-16 px-5 py-16 sm:px-8 sm:py-24 lg:px-10">
        <div aria-hidden className="pointer-events-none absolute -right-32 top-24 size-96 rounded-full bg-soft blur-3xl" />
        <div className="relative mx-auto max-w-7xl">
          <Eyebrow>A calmer way to apply</Eyebrow>
          <h2 className="section-title mt-4 max-w-2xl text-forest">Three steps. One place. No guesswork.</h2>
          <div className="mt-12 grid gap-4 lg:grid-cols-3">
            {steps.map(([number, title, text]) => (
              <article key={number} className="glass-light group rounded-3xl p-7 transition duration-300 hover:-translate-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold uppercase tracking-[.14em] text-moss">STEP {number}</span>
                  <span className="grid size-10 place-items-center rounded-full bg-soft text-forest transition duration-300 group-hover:bg-lime">
                    <ArrowRight className="size-4 -rotate-45" />
                  </span>
                </div>
                <h3 className="mt-8 text-xl font-semibold tracking-tight text-forest">{title}</h3>
                <p className="mt-2.5 text-sm leading-6 text-muted">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-16 px-3 py-3 sm:px-5 lg:px-8">
        <div className="relative mx-auto max-w-[85rem] overflow-hidden rounded-[2rem] bg-forest px-5 py-16 text-white sm:px-10 sm:py-24 lg:px-14">
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-lime/15 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-24 size-96 rounded-full bg-forest-2/70 blur-3xl" />
          <div className="relative grid gap-14 lg:grid-cols-[.9fr_1.1fr] lg:items-center lg:gap-20">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[.14em] text-lime">Everything in view</p>
              <h2 className="section-title mt-4 text-white">Stay ready for every next step.</h2>
              <p className="mt-6 max-w-lg text-base leading-7 text-white/70 sm:text-lg">
                UniPath turns the admission journey into clear steps you can follow, with document checking if you send a document.
              </p>
              <div className="relative mt-10 aspect-[4/3] overflow-hidden rounded-3xl">
                <Image src="/hero-study.jpg" alt="Students studying together on a university campus" fill sizes="(max-width:1024px) 100vw, 45vw" className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-forest/70 to-transparent" />
                <div className="glass absolute bottom-5 left-5 right-5 flex items-center gap-3.5 rounded-2xl p-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-lime text-forest">
                    <Check className="size-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold">Application on track</p>
                    <p className="text-xs text-white/65">8 of 10 checks complete</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {features.map(([Icon, title, text]) => (
                <article key={title} className="glass rounded-3xl p-6 transition duration-300 hover:-translate-y-1">
                  <span className="grid size-11 place-items-center rounded-2xl bg-lime text-forest">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="mt-6 text-lg font-semibold tracking-[-.02em]">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-white/65">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* What UniPath does / does not do */}
      <section id="trust" className="relative scroll-mt-16 px-5 py-16 sm:px-8 sm:py-24 lg:px-10">
        <div aria-hidden className="pointer-events-none absolute -left-32 bottom-0 size-96 rounded-full bg-lime/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl">
          <Eyebrow>Clear boundaries</Eyebrow>
          <h2 className="section-title mt-4 max-w-2xl text-forest">What UniPath does, and what it does not do.</h2>
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            <article className="glass-light rounded-3xl p-7 sm:p-8">
              <h3 className="text-xl font-semibold tracking-tight text-forest">UniPath does</h3>
              <ul className="mt-6 space-y-4 text-sm leading-6 text-moss">
                {does.map((text) => (
                  <li key={text} className="flex gap-3">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-lime text-forest">
                      <Check className="size-3" />
                    </span>
                    {text}
                  </li>
                ))}
              </ul>
            </article>
            <article className="glass-light rounded-3xl p-7 sm:p-8">
              <h3 className="text-xl font-semibold tracking-tight text-forest">UniPath does not</h3>
              <ul className="mt-6 space-y-4 text-sm leading-6 text-moss">
                {doesNot.map((text) => (
                  <li key={text} className="flex gap-3">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-danger-soft text-xs font-bold text-danger">×</span>
                    {text}
                  </li>
                ))}
              </ul>
            </article>
          </div>
          <p className="mt-6 text-sm leading-6 text-muted">
            Enter your profile code or PIN only on the official or authorised payment route.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="relative scroll-mt-16 px-5 py-16 sm:px-8 sm:py-24 lg:px-10">
        <div aria-hidden className="pointer-events-none absolute -right-32 top-16 size-96 rounded-full bg-soft blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-12 lg:grid-cols-[.75fr_1.25fr] lg:gap-20">
          <div>
            <Eyebrow>Questions, answered</Eyebrow>
            <h2 className="section-title mt-4 text-forest">A few things you may want to know.</h2>
          </div>
          <div className="flex flex-col gap-3">
            {faqs.map(([question, answer]) => (
              <details key={question} className="glass-light group rounded-3xl">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 text-base font-semibold text-forest transition duration-200 active:scale-[.99] sm:text-lg [&::-webkit-details-marker]:hidden">
                  {question}
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-soft text-forest transition duration-300 group-open:rotate-180">
                    <ChevronDown className="size-4" />
                  </span>
                </summary>
                <p className="max-w-2xl px-6 pb-6 leading-7 text-muted">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final call to action */}
      <section id="contact" className="px-3 pb-3 sm:px-5 lg:px-8">
        <div className="relative mx-auto max-w-[85rem] overflow-hidden rounded-[2rem] bg-lime px-6 py-14 sm:px-12 sm:py-20 lg:px-20">
          <Building2 aria-hidden className="absolute -right-4 top-1/2 size-52 -translate-y-1/2 text-forest/10 sm:size-72" />
          <div aria-hidden className="pointer-events-none absolute -left-20 -top-20 size-72 rounded-full bg-white/40 blur-3xl" />
          <div className="relative max-w-3xl">
            <Eyebrow>Your next step</Eyebrow>
            <h2 className="mt-4 text-balance text-3xl font-semibold leading-[1.12] tracking-[-.025em] text-forest sm:text-4xl lg:text-5xl">
              Make your application easier to manage.
            </h2>
            <p className="mt-6 max-w-xl text-base leading-7 text-moss sm:text-lg">
              Start with the next step, do it officially, and confirm it here.
            </p>
            <ButtonLink href="/auth?mode=signup" variant="primary" className="mt-9">
              Get started <ArrowRight className="size-4" />
            </ButtonLink>
          </div>
        </div>
      </section>

      <footer className="px-5 pb-10 pt-14 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
            <a href="#top" className={`flex items-center gap-2.5 ${tap}`}>
              <span className="grid size-9 place-items-center rounded-xl bg-forest text-lime">
                <GraduationCap className="size-5" />
              </span>
              <span className="text-xl font-semibold text-forest">UniPath</span>
            </a>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted">
              <a href="#features" className={`inline-block hover:text-forest ${tap}`}>Features</a>
              <a href="#faq" className={`inline-block hover:text-forest ${tap}`}>FAQs</a>
              <a href="/terms" className={`inline-block hover:text-forest ${tap}`}>Terms</a>
              <a href="/privacy" className={`inline-block hover:text-forest ${tap}`}>Privacy</a>
              <a href="mailto:hello@unipath.ng" className={`inline-flex items-center gap-1.5 hover:text-forest ${tap}`}>
                <Mail className="size-4" />
                hello@unipath.ng
              </a>
            </div>
          </div>
          <div className="mt-10 flex flex-col gap-2 border-t border-line pt-5 text-xs text-muted sm:flex-row sm:justify-between">
            <p>© 2026 UniPath. All rights reserved.</p>
            <p>Built to help students move forward.</p>
          </div>
        </div>
      </footer>
    </main>
  )
}
