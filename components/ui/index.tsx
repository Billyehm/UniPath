import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'

const btnBase = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-semibold transition duration-200 active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-50'
const btnVariants = {
  primary: 'bg-forest text-white hover:bg-forest-2',
  lime: 'bg-lime text-forest hover:bg-white',
  outline: 'border-2 border-forest bg-white text-forest hover:bg-soft',
  ghost: 'border border-white/25 bg-white/10 text-white backdrop-blur-sm hover:bg-white/15',
  danger: 'bg-danger text-white hover:brightness-110',
  glass: 'border border-white/80 bg-white/65 text-forest shadow-card backdrop-blur hover:bg-white/90',
} as const

export function Button({ variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof btnVariants }) {
  return <button className={`${btnBase} ${btnVariants[variant]} ${className}`} {...props} />
}

export function ButtonLink({ variant = 'primary', className = '', href, children }: { variant?: keyof typeof btnVariants; className?: string; href: string; children: ReactNode }) {
  return <a href={href} className={`${btnBase} ${btnVariants[variant]} ${className}`}>{children}</a>
}

export function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return <section className={`glass-light rounded-3xl p-6 ${className}`}>{children}</section>
}

export function Field({ label, className = '', ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="block">
      <span className="field-label text-muted">{label}</span>
      <input className={`mt-2 h-12 w-full rounded-full border border-white/80 bg-white/75 px-4 backdrop-blur text-base text-ink outline-none transition focus:border-forest focus:ring-2 focus:ring-lime/60 ${className}`} {...props} />
    </label>
  )
}

export function Badge({ tone = 'soft', className = '', children }: { tone?: 'soft' | 'lime' | 'forest' | 'danger' | 'warning' | 'muted'; className?: string; children: ReactNode }) {
  const tones = { soft: 'bg-soft text-forest-2', lime: 'bg-lime text-forest', forest: 'bg-forest text-white', danger: 'bg-danger-soft text-danger', warning: 'bg-warning-soft text-warning', muted: 'bg-soft text-muted' }
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-semibold ${tones[tone]} ${className}`}>{children}</span>
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-line bg-white/50 px-6 py-12 text-center backdrop-blur">
      <h3 className="text-lg font-semibold tracking-tight text-forest">{title}</h3>
      {children ? <div className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">{children}</div> : null}
    </div>
  )
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="font-mono text-[11px] font-semibold uppercase tracking-[.14em] text-moss">{children}</p>
}

export function Money({ amount }: { amount: number }) {
  return <span className="font-mono tabular-nums">₦{amount.toLocaleString('en-NG')}</span>
}
