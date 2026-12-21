import { Link } from 'react-router'
import { usePageTitle } from '../usePageTitle'

export function NotFoundPage() {
  usePageTitle('Page not found')
  return (
    <main className="grid min-h-dvh place-content-center gap-3 px-4 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-muted">The address may be mistyped, or the page may have been removed.</p>
      <Link to="/dashboard" className="font-semibold text-brand underline">
        Go to the dashboard
      </Link>
    </main>
  )
}
