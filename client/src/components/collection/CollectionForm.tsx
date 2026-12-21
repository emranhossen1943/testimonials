import { useId, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react'
import type { CollectionSettings, FieldSetting } from '../../api/spaces'
import { RatingInput } from './RatingInput'
import { themeStyle } from './themes'

const input =
  'mt-1 block w-full rounded-md border border-(--c-line) bg-(--c-card) px-3 py-2.5 text-(--c-text) aria-invalid:border-2 focus-visible:outline-(--c-accent)'

interface Props {
  space: CollectionSettings
  /** Shown to the owner while editing: nothing can be filled in or sent. */
  preview?: boolean
  busy?: boolean
  errors?: Record<string, string>
  /** A message for errors that belong to no field. */
  notice?: ReactNode
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void
}

/** The page customers see. The space form shows the same component as its preview. */
export function CollectionForm({ space, preview = false, busy = false, errors = {}, notice, onSubmit }: Props) {
  return (
    <div style={themeStyle(space.theme)} className="rounded-xl border border-(--c-line) bg-(--c-card) p-6 text-(--c-text) sm:p-8" inert={preview}>
      <CollectionHeader space={space} heading={preview ? 'h3' : 'h1'} />
      <form className="mt-6 space-y-5" onSubmit={onSubmit}>
        {space.collectRating && <RatingInput error={errors.rating} />}
        <div>
          <Label htmlFor="text">Your testimonial</Label>
          <textarea id="text" name="text" rows={5} required maxLength={2000} className={input} aria-invalid={!!errors.text} aria-describedby="text-error" />
          <ErrorText id="text-error">{errors.text}</ErrorText>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="customerName" label="Your name" autoComplete="name" maxLength={100} errors={errors} />
          <Field name="customerEmail" label="Your email" type="email" autoComplete="email" maxLength={256} errors={errors} hint="Never shown publicly." />
          <Field name="jobTitle" label="Job title" setting={space.jobTitleField} autoComplete="organization-title" maxLength={100} errors={errors} />
          <Field name="company" label="Company" setting={space.companyField} autoComplete="organization" maxLength={100} errors={errors} />
          <Field name="socialUrl" label="Social link" setting={space.socialLinkField} type="url" placeholder="https://" maxLength={300} errors={errors} />
          <Field name="photo" label="Your photo" setting={space.photoField} type="file" accept="image/jpeg,image/png,image/webp" errors={errors} hint="JPG, PNG or WebP, up to 2 MB." />
        </div>
        <label className="flex items-start gap-3">
          <input type="checkbox" name="consentToShare" value="true" className="mt-0.5 size-5 shrink-0 accent-(--c-accent)" />
          <span>You may share my testimonial on social media.</span>
        </label>
        {notice}
        <button
          type="submit"
          disabled={busy}
          aria-busy={busy}
          className="min-h-12 w-full rounded-md bg-(--c-accent) px-5 font-semibold text-(--c-on-accent) hover:brightness-110 focus-visible:outline-(--c-accent) disabled:opacity-60"
        >
          {busy ? 'Sending…' : 'Send testimonial'}
        </button>
      </form>
    </div>
  )
}

export function CollectionHeader({ space, heading: Heading }: { space: CollectionSettings; heading: 'h1' | 'h3' }) {
  return (
    <header className="wrap-break-word">
      <Heading className="text-2xl font-semibold">{space.title || 'Your title'}</Heading>
      {space.subtitle && <p className="mt-1 text-(--c-muted)">{space.subtitle}</p>}
      <p className="mt-5 border-l-4 border-(--c-accent) pl-4 text-lg whitespace-pre-line">{space.ask || 'What you want to ask your customers'}</p>
    </header>
  )
}

function Label({ htmlFor, optional = false, children }: { htmlFor: string; optional?: boolean; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="font-medium">
      {children}
      {optional && <span className="font-normal text-(--c-muted)"> (optional)</span>}
    </label>
  )
}

function ErrorText({ id, children }: { id: string; children?: string }) {
  return children ? <p id={id} className="mt-1 text-sm font-semibold">⚠ {children}</p> : null
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  name: string
  label: string
  setting?: FieldSetting
  hint?: string
  errors: Record<string, string>
}

function Field({ name, label, setting = 'Required', hint, errors, ...props }: FieldProps) {
  const id = useId()
  const error = errors[name.toLowerCase()]
  if (setting === 'Off') return null
  return (
    <div className="min-w-0">
      <Label htmlFor={id} optional={setting === 'Optional'}>{label}</Label>
      <input id={id} name={name} required={setting === 'Required'} className={input} aria-invalid={!!error} aria-describedby={`${id}-note`} {...props} />
      {hint && !error && <p id={`${id}-note`} className="mt-1 text-sm text-(--c-muted)">{hint}</p>}
      <ErrorText id={`${id}-note`}>{error}</ErrorText>
    </div>
  )
}
