import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { api } from '../../api/client'
import { inboxFilters, type Flags, type InboxFilter, type InboxPage as Page, type Testimonial } from '../../api/inbox'
import { publicLink, spaceQuery } from '../../api/spaces'
import { Avatar } from '../../components/Avatar'
import { CopyButton } from '../../components/CopyButton'
import { HeartIcon, StarIcon } from '../../components/icons'
import { Menu } from '../../components/Menu'
import { Stars } from '../../components/Stars'
import { Button, Card, ConfirmDialog, FormError, Loading, PageHeader } from '../../components/ui'
import { usePageTitle } from '../../usePageTitle'
import { EditTestimonialDialog } from './EditTestimonialDialog'

const filterLabels: Record<InboxFilter, string> = { All: 'All', Favorites: 'Favorites', WallOfLove: 'Wall of love', Hidden: 'Hidden' }

const emptyMessages: Record<InboxFilter, string> = {
  All: 'Share the link of this space. What customers write shows up here.',
  Favorites: 'Star a testimonial to keep it at the top.',
  WallOfLove: 'Select the heart on a testimonial to show it on your website.',
  Hidden: 'Testimonials you hide from the public are listed here.',
}

export function InboxPage() {
  const { id = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const filter = inboxFilters.find((name) => name === params.get('filter')) ?? 'All'
  const { data: space, error: spaceError } = useQuery(spaceQuery(id))
  usePageTitle(space ? `${space.title} inbox` : 'Inbox')

  const inbox = useInfiniteQuery({
    queryKey: ['inbox', id, filter],
    queryFn: ({ pageParam }) => api<Page>(`/api/spaces/${id}/testimonials?filter=${filter}&skip=${pageParam}`),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((sum, page) => sum + page.items.length, 0)
      return loaded < last.total && last.items.length > 0 ? loaded : undefined
    },
  })
  const testimonials = inbox.data?.pages.flatMap((page) => page.items) ?? []
  const total = inbox.data?.pages[0].total

  if (!space) return spaceError ? <FormError error={spaceError} /> : <Loading />
  return (
    <>
      <PageHeader title="Inbox" intro={space.title} actions={<CopyButton text={publicLink(space.slug)} label="Copy public link" />} />
      <nav aria-label="Filter" className="mb-6 flex flex-wrap gap-2">
        {inboxFilters.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={filter === name}
            className="min-h-11 rounded-md border border-line bg-surface px-4 font-medium aria-pressed:border-brand aria-pressed:bg-brand-soft aria-pressed:text-brand-strong"
            onClick={() => setParams(name === 'All' ? {} : { filter: name }, { replace: true })}
          >
            {filterLabels[name]}
          </button>
        ))}
      </nav>
      {inbox.error && <FormError error={inbox.error} />}
      {inbox.isPending && <Loading />}
      {total === 0 && (
        <Card className="py-12 text-center">
          <h2 className="text-lg font-semibold">{filter === 'All' ? 'No testimonials yet' : 'Nothing here'}</h2>
          <p className="mt-2 text-muted">{emptyMessages[filter]}</p>
        </Card>
      )}
      <ul className="space-y-4">
        {testimonials.map((testimonial) => <TestimonialCard key={testimonial.id} spaceId={id} testimonial={testimonial} />)}
      </ul>
      {inbox.hasNextPage && (
        <div className="mt-6 text-center">
          <p className="mb-3 text-muted">Showing {testimonials.length} of {total}</p>
          <Button look="secondary" busy={inbox.isFetchingNextPage} onClick={() => void inbox.fetchNextPage()}>Show more</Button>
        </div>
      )}
    </>
  )
}

function TestimonialCard({ spaceId, testimonial: t }: { spaceId: string; testimonial: Testimonial }) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState<'edit' | 'delete' | null>(null)
  const url = `/api/spaces/${spaceId}/testimonials/${t.id}`
  const refresh = () => queryClient.invalidateQueries({ predicate: ({ queryKey }) => queryKey[0] !== 'session' })
  const setFlags = useMutation({ mutationFn: (flags: Flags) => api(url, 'PATCH', flags), onSuccess: refresh })
  const remove = useMutation({ mutationFn: () => api(url, 'DELETE'), onSuccess: refresh })

  return (
    <li>
      <article aria-label={`Testimonial from ${t.customerName}`} className={`rounded-lg border border-line bg-surface p-5 ${t.isHidden ? 'border-dashed' : ''}`}>
        <header className="flex items-start gap-3">
          <Avatar name={t.customerName} photoUrl={t.photoUrl} />
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold wrap-break-word">{t.customerName}</h2>
            {(t.jobTitle || t.company) && <p className="text-sm wrap-break-word">{[t.jobTitle, t.company].filter(Boolean).join(', ')}</p>}
            <p className="text-sm text-muted">
              <a href={`mailto:${t.customerEmail}`} className="break-all hover:underline">{t.customerEmail}</a>
              {t.socialUrl && (
                <> · <a href={t.socialUrl} target="_blank" rel="noreferrer nofollow" className="break-all text-brand underline">Profile</a></>
              )}
            </p>
          </div>
          <Menu
            label={`More actions for ${t.customerName}`}
            items={[
              { label: 'Edit', onSelect: () => setOpen('edit') },
              { label: t.isHidden ? 'Show to public again' : 'Hide from public', onSelect: () => setFlags.mutate({ isHidden: !t.isHidden }) },
              { label: 'Delete', danger: true, onSelect: () => setOpen('delete') },
            ]}
          />
        </header>
        <div className={t.isHidden ? 'opacity-60' : ''}>
          {t.rating !== null && <p className="mt-3"><Stars rating={t.rating} /></p>}
          <p className="mt-2 wrap-break-word whitespace-pre-line">{t.text}</p>
        </div>
        <footer className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-2 text-sm text-muted">
          <Toggle label="Favorite" on={t.isFavorite} onStyle="text-star" busy={setFlags.isPending} onToggle={() => setFlags.mutate({ isFavorite: !t.isFavorite })}>
            <StarIcon filled={t.isFavorite} />
          </Toggle>
          <Toggle label="Wall of love" on={t.isOnWallOfLove} onStyle="text-heart" busy={setFlags.isPending} onToggle={() => setFlags.mutate({ isOnWallOfLove: !t.isOnWallOfLove })}>
            <HeartIcon filled={t.isOnWallOfLove} />
          </Toggle>
          {t.isHidden && <strong className="text-ink">Hidden from public</strong>}
          <span className="sm:ml-auto">{t.consentToShare ? 'May be shared on social media' : 'Not for social media'}</span>
          <time dateTime={t.createdAt} title={new Date(t.createdAt).toLocaleString()}>{new Date(t.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</time>
        </footer>
        <FormError error={setFlags.error} />
      </article>
      {open === 'edit' && <EditTestimonialDialog url={url} testimonial={t} onSaved={refresh} onClose={() => setOpen(null)} />}
      {open === 'delete' && (
        <ConfirmDialog title={`Delete the testimonial from ${t.customerName}?`} action="Delete" busy={remove.isPending} error={remove.error} onConfirm={() => remove.mutate()} onClose={() => setOpen(null)}>
          <p>It's gone for good, with its photo. To keep it but take it off your website, hide it instead.</p>
        </ConfirmDialog>
      )}
    </li>
  )
}

function Toggle(props: { label: string; on: boolean; onStyle: string; busy: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={props.on}
      disabled={props.busy}
      className={`-ml-2 inline-flex min-h-11 items-center gap-2 rounded-md px-2 font-medium hover:bg-canvas ${props.on ? props.onStyle : ''}`}
      onClick={props.onToggle}
    >
      {props.children}
      {props.label}
    </button>
  )
}
