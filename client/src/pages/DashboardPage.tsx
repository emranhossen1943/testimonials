import { useQuery } from '@tanstack/react-query'
import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router'
import { chartQuery, dashboardQuery, type Density, type SpaceUsage } from '../api/dashboard'
import { planQuery, publicLink } from '../api/spaces'
import { buttonClass } from '../components/styles'
import { Card, FormError, Loading, PageHeader } from '../components/ui'
import { usePageTitle } from '../usePageTitle'

// Kept out of the main download, which customers on public pages also get.
const CollectionChart = lazy(() => import('../components/CollectionChart'))

const ranges = [
  { value: '7', label: '7 days', density: 'Daily' },
  { value: '30', label: '30 days', density: 'Daily' },
  { value: '90', label: '90 days', density: 'Weekly' },
  { value: '', label: 'All time', density: 'Monthly' },
] as const

const densities: { value: Density; label: string }[] = [
  { value: 'Daily', label: 'Day' },
  { value: 'Weekly', label: 'Week' },
  { value: 'Monthly', label: 'Month' },
]

export function DashboardPage() {
  usePageTitle('Dashboard')
  const [spaceId, setSpaceId] = useState('')
  const { data, error } = useQuery(dashboardQuery(spaceId))
  const { data: plan } = useQuery(planQuery)

  if (!data) return error ? <FormError error={error} /> : <Loading />
  return (
    <>
      {plan?.name === 'Free' && (
        <aside aria-label="Upgrade" className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-brand-strong p-5 text-white">
          <p>
            <strong className="block text-lg">Room for 25 spaces and 1,000 testimonials in each</strong>
            You're on the Free plan. Pro is $9.99 a month.
          </p>
          <Link to="/billing" className="inline-flex min-h-11 items-center rounded-md bg-white px-4 font-semibold text-brand-strong hover:bg-brand-soft focus-visible:outline-white">Upgrade to Pro</Link>
        </aside>
      )}
      <PageHeader
        title="Dashboard"
        actions={data.spaces.length > 1 && (
          <label className="flex items-center gap-2 text-muted">
            Show
            <select aria-label="Space" className="min-h-11 max-w-56 rounded-md border border-line bg-surface px-3 text-ink" value={spaceId} onChange={(event) => setSpaceId(event.target.value)}>
              <option value="">All spaces</option>
              {data.spaces.map((space) => <option key={space.id} value={space.id}>{space.title}</option>)}
            </select>
          </label>
        )}
      />
      {data.spaces.length === 0 ? (
        <Card className="py-12 text-center">
          <h2 className="text-lg font-semibold">Collect your first testimonial</h2>
          <p className="mx-auto mt-2 mb-6 max-w-md text-muted">Create a space, send its link to a happy customer, and watch your numbers here.</p>
          <Link to="/spaces/new" className={buttonClass()}>Create a space</Link>
        </Card>
      ) : (
        <div className="space-y-6">
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-5">
            <Counter label="Testimonials" value={data.testimonials.toLocaleString()} wide />
            <Counter label="Customers" value={data.uniqueCustomers.toLocaleString()} />
            <Counter label="Average rating" value={data.averageRating === null ? '–' : data.averageRating.toFixed(1)} />
            <Counter label="On the wall of love" value={data.wallOfLove.toLocaleString()} />
            <Counter label="Spaces" value={plan ? `${data.spaces.length} of ${plan.spaceLimit}` : String(data.spaces.length)} />
          </dl>
          <ChartCard spaceId={spaceId} />
          <Card title="Spaces">
            <ul className="divide-y divide-line">
              {data.spaces.map((space) => <SpaceRow key={space.id} space={space} limit={plan?.testimonialLimit} />)}
            </ul>
          </Card>
        </div>
      )}
    </>
  )
}

function Counter({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={`flex flex-col-reverse justify-end bg-surface p-5 ${wide ? 'max-lg:col-span-2' : ''}`}>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-3xl font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

function ChartCard({ spaceId }: { spaceId: string }) {
  const [days, setDays] = useState('30')
  const [density, setDensity] = useState<Density>('Daily')
  const { data: points, error } = useQuery(chartQuery(spaceId, days, density))

  return (
    <Card title="Testimonials collected">
      <div className="mb-5 flex flex-wrap gap-x-6 gap-y-3">
        <Choice
          label="Range"
          options={ranges}
          value={days}
          onChange={(value) => {
            setDays(value)
            setDensity(ranges.find((range) => range.value === value)!.density)
          }}
        />
        <Choice label="Group by" options={densities} value={density} onChange={setDensity} />
      </div>
      {error && <FormError error={error} />}
      {points && (
        <Suspense fallback={<Loading />}>
          <CollectionChart points={points} density={density} />
        </Suspense>
      )}
    </Card>
  )
}

function Choice<T extends string>(props: { label: string; options: readonly { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  return (
    <div role="group" aria-label={props.label} className="flex overflow-hidden rounded-md border border-line">
      {props.options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={props.value === option.value}
          className="min-h-11 px-3 text-sm font-medium -outline-offset-2! not-first:border-l not-first:border-line hover:bg-canvas aria-pressed:bg-brand-soft aria-pressed:text-brand-strong"
          onClick={() => props.onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

function SpaceRow({ space, limit }: { space: SpaceUsage; limit?: number }) {
  const link = 'inline-flex min-h-11 items-center font-medium text-brand hover:underline'
  return (
    <li className="flex flex-wrap items-center gap-x-6 gap-y-2 py-3">
      <div className="min-w-48 flex-1">
        <h3 className="font-semibold wrap-break-word">{space.title}</h3>
        {limit !== undefined && (
          <div className="mt-1 flex items-center gap-3 text-sm text-muted">
            <span className="h-2 w-28 overflow-hidden rounded-full bg-line" aria-hidden="true">
              <span className="block h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (space.testimonials / limit) * 100)}%` }} />
            </span>
            {space.testimonials} of {limit.toLocaleString()}
          </div>
        )}
      </div>
      <div className="flex gap-5">
        <Link className={link} to={`/spaces/${space.id}/inbox`} aria-label={`Inbox of ${space.title}`}>Inbox</Link>
        <Link className={link} to={`/spaces/${space.id}/embed`} aria-label={`Embed ${space.title}`}>Embed</Link>
        <a className={link} href={publicLink(space.slug)} target="_blank" rel="noreferrer" aria-label={`Public page of ${space.title}`}>Public page</a>
      </div>
    </li>
  )
}
