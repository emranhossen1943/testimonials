import { usePageTitle } from '../usePageTitle'

export function SpacesPage() {
  usePageTitle('Spaces')
  return (
    <>
      <h1 className="text-2xl font-semibold">Spaces</h1>
      <p className="mt-2 text-muted">A space is one page where customers leave testimonials.</p>
    </>
  )
}
