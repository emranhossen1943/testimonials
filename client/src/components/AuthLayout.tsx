import type { ReactNode } from 'react'
import { usePageTitle } from '../usePageTitle'
import { Logo } from './Logo'

/** The frame around sign-in, registration and similar pages. */
export function AuthLayout({ title, intro, children, footer }: { title: string; intro?: string; children?: ReactNode; footer?: ReactNode }) {
  usePageTitle(title)
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-4 py-10">
      <Logo />
      <div className="rounded-lg border border-line bg-surface p-6 sm:p-8">
        <h1 className="text-2xl font-semibold">{title}</h1>
        {intro && <p className="mt-2 text-muted">{intro}</p>}
        {children && <div className="mt-6 space-y-5">{children}</div>}
      </div>
      {footer && <p className="text-center text-muted">{footer}</p>}
    </main>
  )
}
