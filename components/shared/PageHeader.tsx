import type { ReactNode } from 'react'

/* The one page heading used by student, school and staff pages. */
export default function PageHeader({ eyebrow, title, description, children }: { eyebrow?: string; title: ReactNode; description?: ReactNode; children?: ReactNode }) {
  return (
    <section className="page-intro">
      <div>
        {eyebrow && <p className="eyebrow-dark">{eyebrow}</p>}
        <h2>{title}</h2>
        {description && <p className="page-description">{description}</p>}
      </div>
      {children}
    </section>
  )
}
