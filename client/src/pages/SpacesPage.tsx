import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { planQuery, publicLink, spacesQuery } from '../api/spaces'
import { buttonClass } from '../components/styles'
import { Card, FormError, Loading, PageHeader } from '../components/ui'
import { usePageTitle } from '../usePageTitle'

export function SpacesPage() {
  usePageTitle('Spaces')
  const { data: spaces, error } = useQuery(spacesQuery)
  const { data: plan } = useQuery(planQuery)

  return (
    <>
      <PageHeader
        title="Spaces"
        intro={plan && `${plan.spacesUsed} of ${plan.spaceLimit} used`}
        actions={<Link to="/spaces/new" className={buttonClass()}>New space</Link>}
      />
      {error && <FormError error={error} />}
      {!spaces && !error && <Loading />}
      {spaces?.length === 0 && (
        <Card className="py-12 text-center">
          <h2 className="text-lg font-semibold">Create your first space</h2>
          <p className="mx-auto mt-2 max-w-md text-muted">A space is one page with your question. Share its link, and what customers write arrives in your inbox.</p>
        </Card>
      )}
      <ul className="grid gap-4 md:grid-cols-2">
        {spaces?.map((space) => (
          <li key={space.id} className="flex min-w-0 flex-col rounded-lg border border-line bg-surface p-5">
            <h2 className="text-lg font-semibold wrap-break-word">{space.title}</h2>
            <a className="mt-1 text-sm break-all text-brand underline" href={publicLink(space.slug)} target="_blank" rel="noreferrer">/s/{space.slug}</a>
            <div className="mt-4 flex flex-wrap gap-x-5">
              <Link className="inline-flex min-h-11 items-center font-semibold text-brand hover:underline" to={`/spaces/${space.id}/inbox`} aria-label={`Inbox of ${space.title}`}>Inbox</Link>
              <Link className="inline-flex min-h-11 items-center font-semibold text-brand hover:underline" to={`/spaces/${space.id}/edit`} aria-label={`Edit ${space.title}`}>Edit</Link>
              <Link className="inline-flex min-h-11 items-center font-semibold text-brand hover:underline" to={`/spaces/${space.id}/embed`} aria-label={`Embed ${space.title}`}>Embed</Link>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
