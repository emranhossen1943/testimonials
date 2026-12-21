import { usePageTitle } from '../usePageTitle'

export function DashboardPage() {
  usePageTitle('Dashboard')
  return (
    <>
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="mt-2 text-muted">Your numbers will show up here once you start collecting.</p>
    </>
  )
}
