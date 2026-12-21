import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api, ApiError } from '../../api/client'
import { planQuery, publicLink, spaceQuery, type Space, type SpaceInput } from '../../api/spaces'
import { CopyButton } from '../../components/CopyButton'
import { CancelledError, useConfirmedAction } from '../../components/passwordConfirmation'
import { buttonClass } from '../../components/styles'
import { Button, Card, ConfirmDialog, FormError, Loading, PageHeader } from '../../components/ui'
import { UpgradePrompt } from '../../components/UpgradePrompt'
import { usePageTitle } from '../../usePageTitle'
import { SpaceForm } from './SpaceForm'

const newSpace: SpaceInput = {
  title: '',
  subtitle: '',
  ask: 'What did you like most about working with us?',
  theme: 'Light',
  collectRating: true,
  jobTitleField: 'Off',
  companyField: 'Off',
  socialLinkField: 'Off',
  photoField: 'Off',
}

export function NewSpacePage() {
  usePageTitle('New space')
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: plan } = useQuery(planQuery)
  const create = useMutation({
    mutationFn: (space: SpaceInput) => api<Space>('/api/spaces', 'POST', space),
    onSuccess: async (space) => {
      await navigate(`/spaces/${space.id}/created`)
      await queryClient.invalidateQueries()
    },
  })
  const refused = create.error instanceof ApiError && create.error.code === 'space_limit_reached'
  const full = plan && plan.spacesUsed >= plan.spaceLimit

  return (
    <>
      <PageHeader title="New space" intro="A page where your customers can leave a testimonial." />
      {refused || (full && !create.isPending) ? (
        <UpgradePrompt>
          {plan?.name === 'Pro'
            ? `You're using all ${plan.spaceLimit} spaces in your plan. Delete one to make room.`
            : "You're using all 3 spaces of the Free plan. Pro gives you 25."}
        </UpgradePrompt>
      ) : (
        <SpaceForm initial={newSpace} submitLabel="Create space" busy={create.isPending} error={create.error} onSubmit={create.mutate} />
      )}
    </>
  )
}

export function SpaceCreatedPage() {
  usePageTitle('Space created')
  const { id = '' } = useParams()
  const { data: space, error } = useQuery(spaceQuery(id))
  if (!space) return error ? <FormError error={error} /> : <Loading />

  const link = publicLink(space.slug)
  return (
    <>
      <PageHeader title={`${space.title} is ready`} intro="Send this link to your customers. They don't need an account." />
      <Card>
        <p className="mb-4 rounded-md bg-canvas p-4 font-mono break-all select-all">{link}</p>
        <div className="flex flex-wrap gap-3">
          <CopyButton text={link} label="Copy link" />
          <a className={buttonClass('secondary')} href={link} target="_blank" rel="noreferrer">Open the page</a>
          <Link className={buttonClass('quiet')} to="/spaces">All spaces</Link>
        </div>
      </Card>
    </>
  )
}

export function EditSpacePage() {
  usePageTitle('Edit space')
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const confirmed = useConfirmedAction()
  const [deleting, setDeleting] = useState(false)
  const { data: space, error } = useQuery(spaceQuery(id))

  const update = useMutation({
    mutationFn: (changes: SpaceInput) => api<Space>(`/api/spaces/${id}`, 'PUT', changes),
    onSuccess: async () => {
      await navigate('/spaces')
      await queryClient.invalidateQueries()
    },
  })
  const remove = useMutation({
    mutationFn: () => confirmed(() => api(`/api/spaces/${id}`, 'DELETE')),
    onSuccess: async () => {
      await navigate('/spaces')
      await queryClient.invalidateQueries()
    },
  })

  if (!space) return error ? <FormError error={error} /> : <Loading />
  return (
    <>
      <PageHeader title={`Edit ${space.title}`} actions={<Button look="secondary" onClick={() => setDeleting(true)}>Delete space</Button>} />
      <SpaceForm key={space.id} initial={space} submitLabel="Save changes" busy={update.isPending} error={update.error} onSubmit={update.mutate} />
      {deleting && (
        <ConfirmDialog
          title={`Delete ${space.title}?`}
          action="Delete space"
          busy={remove.isPending}
          error={remove.error instanceof CancelledError ? null : remove.error}
          onConfirm={() => remove.mutate()}
          onClose={() => setDeleting(false)}
        >
          <p>This deletes the space with all its testimonials, photos and embeds. Its public link stops working. You can't undo this.</p>
        </ConfirmDialog>
      )}
    </>
  )
}
