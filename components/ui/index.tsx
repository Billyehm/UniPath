import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'

const btnBase = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-semibold transition duration-200 active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-50'
const btnVariants = {
  primary: 'bg-forest text-white hover:bg-forest-2',
  lime: 'bg-lime text-forest hover:bg-white',
  outline: 'border-2 border-heading bg-panel text-heading hover:bg-soft',
  ghost: 'border border-forest-2 bg-forest-2 text-white hover:bg-forest',
  danger: 'bg-danger text-white hover:brightness-110',
} as const

export function Button({ variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof btnVariants }) {
  return <button className={`${btnBase} ${btnVariants[variant]} ${className}`} {...props} />
}

export function ButtonLink({ variant = 'primary', className = '', href, children }: { variant?: keyof typeof btnVariants; className?: string; href: string; children: ReactNode }) {
  return <a href={href} className={`${btnBase} ${btnVariants[variant]} ${className}`}>{children}</a>
}

export function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return <section className={`card-solid rounded-[20px] p-5 ${className}`}>{children}</section>
}

export function Field({ label, className = '', ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="block">
      <span className="field-label text-muted">{label}</span>
      <input className={`mt-2 h-12 w-full rounded-full border border-line bg-panel px-4 text-base text-ink outline-none transition focus:border-heading focus:ring-2 focus:ring-lime/60 ${className}`} {...props} />
    </label>
  )
}

export function Badge({ tone = 'soft', className = '', children }: { tone?: 'soft' | 'lime' | 'forest' | 'danger' | 'warning' | 'muted'; className?: string; children: ReactNode }) {
  const tones = { soft: 'bg-soft text-heading', lime: 'bg-lime text-forest', forest: 'bg-forest text-white', danger: 'bg-danger-soft text-danger', warning: 'bg-warning-soft text-warning', muted: 'bg-soft text-muted' }
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-semibold ${tones[tone]} ${className}`}>{children}</span>
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-[20px] border border-dashed border-line bg-panel px-5 py-8 text-center">
      <h3 className="text-lg font-semibold tracking-tight text-heading">{title}</h3>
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
