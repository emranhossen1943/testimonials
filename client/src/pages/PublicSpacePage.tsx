import { useMutation, useQuery } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { useParams } from 'react-router'
import { api, ApiError, fieldErrors } from '../api/client'
import type { CollectionSettings, Theme } from '../api/spaces'
import { CollectionForm, CollectionHeader } from '../components/collection/CollectionForm'
import { themeStyle } from '../components/collection/themes'
import { usePageTitle } from '../usePageTitle'

type PublicSpace = CollectionSettings & { accepting: boolean }

const thanks = [
  'Our intern printed it, framed it and is now crying happy tears.',
  'You just made a rubber duck do a victory dance. Look at it go.',
  'Your words were so nice that the servers blushed.',
  'We read it out loud. The office plant grew two centimetres.',
  'That was smoother than a cat pretending it meant to fall off the sofa.',
  'Somewhere, a tiny trumpet is playing just for you.',
]

export function PublicSpacePage() {
  const { slug = '' } = useParams()
  const { data: space, error } = useQuery({
    queryKey: ['public-space', slug],
    queryFn: () => api<PublicSpace>(`/api/public/spaces/${encodeURIComponent(slug)}`),
    refetchOnWindowFocus: false, // Nothing may change while someone is writing.
  })
  usePageTitle(space?.title ?? 'Leave a testimonial')
  const [thankYou] = useState(() => thanks[Math.floor(Math.random() * thanks.length)])
  const [photoTooLarge, setPhotoTooLarge] = useState(false)
  const submit = useMutation({
    mutationFn: (form: FormData) => api(`/api/public/spaces/${encodeURIComponent(slug)}/testimonials`, 'POST', form),
  })

  if (error) {
    const missing = error instanceof ApiError && error.status === 404
    return (
      <Page theme="Light">
        <Message title={missing ? "We can't find this page" : "This page didn't load"}>
          {missing ? 'The link may have changed. Ask the person who sent it for the new one.' : 'Check your connection and reload the page.'}
        </Message>
      </Page>
    )
  }
  if (!space) return <Page theme="Light"><p role="status" className="text-center">Loading…</p></Page>

  if (submit.isSuccess) {
    return (
      <Page theme={space.theme}>
        <Message title="Thank you!">
          <picture>
            <source media="(prefers-reduced-motion: reduce)" srcSet="/thank-you.png" />
            <img src="/thank-you.gif" alt="A rubber duck in a party hat dancing under confetti" width="320" height="240" className="mx-auto mb-5 max-w-full rounded-lg" />
          </picture>
          {thankYou}
        </Message>
      </Page>
    )
  }

  const closed = !space.accepting || (submit.error instanceof ApiError && submit.error.code === 'not_accepting')
  if (closed) {
    return (
      <Page theme={space.theme}>
        <Card>
          <CollectionHeader space={space} heading="h1" />
          <p role="status" className="mt-6 font-medium">
            So many people had something nice to say that this page is full. It isn't accepting testimonials right now, but thank you for coming by!
          </p>
        </Card>
      </Page>
    )
  }

  const errors = photoTooLarge ? { photo: 'Choose a photo of 2 MB or less.' } : fieldErrors(submit.error)
  const tooFast = submit.error instanceof ApiError && submit.error.status === 429
  return (
    <Page theme={space.theme}>
      <CollectionForm
        space={space}
        busy={submit.isPending}
        errors={errors}
        notice={(submit.error || photoTooLarge) && (
          <p role="alert" className="rounded-md border-2 border-(--c-accent) px-4 py-3 font-medium">
            {tooFast
              ? 'That was a lot of testimonials at once. Wait a minute and send yours again.'
              : Object.keys(errors).length > 0
                ? "That wasn't sent yet. Check the marked fields."
                : submit.error?.message}
          </p>
        )}
        onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          // Browsers send an empty file when none was chosen.
          const photo = form.get('photo')
          if (photo instanceof File && photo.size === 0) form.delete('photo')
          // Checked here too, so nobody waits for a large upload that is then refused.
          const tooLarge = photo instanceof File && photo.size > 2 * 1024 * 1024
          setPhotoTooLarge(tooLarge)
          submit.reset()
          if (tooLarge) return
          submit.mutate(form)
        }}
      />
    </Page>
  )
}

function Page({ theme, children }: { theme: Theme; children: ReactNode }) {
  return (
    <main style={themeStyle(theme)} className="min-h-dvh bg-(--c-page) px-4 py-8 text-(--c-text) sm:py-14">
      <div className="mx-auto max-w-2xl">{children}</div>
    </main>
  )
}

function Card({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-(--c-line) bg-(--c-card) p-6 sm:p-8">{children}</div>
}

function Message({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <div className="text-center" role="status">
        <h1 className="mb-4 text-2xl font-semibold">{title}</h1>
        <div className="mx-auto max-w-md text-lg">{children}</div>
      </div>
    </Card>
  )
}
